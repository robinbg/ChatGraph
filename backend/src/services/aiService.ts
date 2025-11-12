import OpenAI from 'openai';
import { ChatMessage } from '../types';
import fs from 'fs';
import path from 'path';

// 模型配置接口
interface ModelConfig {
  id: string;
  displayName: string;
  provider: 'openai' | 'anthropic' | 'openai-compatible' | 'siliconflow';
  baseUrl: string;
  apiKey: string;
  enabled: boolean;
}

interface ModelsConfigFile {
  models: ModelConfig[];
}

// 加载模型配置
function loadModelsConfig(): ModelConfig[] {
  const configPath = path.join(__dirname, '../../models.config.json');

  try {
    if (fs.existsSync(configPath)) {
      const configFile = fs.readFileSync(configPath, 'utf-8');
      const config: ModelsConfigFile = JSON.parse(configFile);

      // 只返回启用的模型
      const enabledModels = config.models.filter(m => m.enabled);

      console.log(`✅ Loaded ${enabledModels.length} enabled models from config file`);
      enabledModels.forEach(m => {
        console.log(`   - ${m.displayName} (${m.id}) [${m.provider}]`);
      });

      return enabledModels;
    } else {
      console.warn('⚠️  models.config.json not found, using default models');
      return getDefaultModels();
    }
  } catch (error) {
    console.error('❌ Error loading models.config.json:', error);
    console.warn('⚠️  Falling back to default models');
    return getDefaultModels();
  }
}

// 默认模型配置（如果没有配置文件）
function getDefaultModels(): ModelConfig[] {
  return [
    {
      id: 'gpt-4o',
      displayName: 'GPT-4o',
      provider: 'openai',
      baseUrl: 'https://api.openai.com/v1',
      apiKey: process.env.OPENAI_API_KEY || '',
      enabled: true
    },
    {
      id: 'gpt-4o-mini',
      displayName: 'GPT-4o Mini',
      provider: 'openai',
      baseUrl: 'https://api.openai.com/v1',
      apiKey: process.env.OPENAI_API_KEY || '',
      enabled: true
    }
  ];
}

// 加载可用模型
export const AVAILABLE_MODELS = loadModelsConfig();

// 导出给前端使用的简化模型列表
export function getAvailableModelsForFrontend() {
  return AVAILABLE_MODELS.map(m => ({
    id: m.id,
    provider: m.provider,
    displayName: m.displayName
  }));
}

export class AIService {
  /**
   * 生成 AI 回复
   */
  static async generateCompletion(
    messages: ChatMessage[],
    modelId: string
  ): Promise<string> {
    try {
      const modelConfig = AVAILABLE_MODELS.find(m => m.id === modelId);

      if (!modelConfig) {
        throw new Error(`Model ${modelId} is not configured or enabled`);
      }

      if (!modelConfig.apiKey || modelConfig.apiKey.includes('your-') || modelConfig.apiKey.includes('sk-demo')) {
        throw new Error(`API key not configured for model ${modelId}. Please update models.config.json`);
      }

      // 根据提供商类型调用不同的实现
      switch (modelConfig.provider) {
        case 'openai':
        case 'openai-compatible':
        case 'siliconflow':
          return await this.generateOpenAICompatibleCompletion(messages, modelConfig);

        case 'anthropic':
          return await this.generateAnthropicCompletion(messages, modelConfig);

        default:
          throw new Error(`Provider ${modelConfig.provider} is not supported`);
      }
    } catch (error) {
      console.error('AI generation error:', error);
      throw error;
    }
  }

  /**
   * OpenAI 和兼容 OpenAI 的 API 调用
   */
  private static async generateOpenAICompatibleCompletion(
    messages: ChatMessage[],
    config: ModelConfig
  ): Promise<string> {
    const client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseUrl,
    });

    const response = await client.chat.completions.create({
      model: config.id,
      messages: messages as any,
      temperature: 0.7,
      max_tokens: 2000,
    });

    return response.choices[0]?.message?.content || '';
  }

  /**
   * Anthropic Claude API 调用
   */
  private static async generateAnthropicCompletion(
    messages: ChatMessage[],
    config: ModelConfig
  ): Promise<string> {
    // 将消息格式转换为 Anthropic 格式
    const systemMessage = messages.find(m => m.role === 'system')?.content || '';
    const conversationMessages = messages
      .filter(m => m.role !== 'system')
      .map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content
      }));

    const response = await fetch(`${config.baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: config.id,
        max_tokens: 2000,
        system: systemMessage,
        messages: conversationMessages
      })
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Anthropic API error: ${error}`);
    }

    const data: any = await response.json();
    return data.content[0]?.text || '';
  }

  /**
   * 构建合并上下文的提示
   */
  static buildMergedContext(branches: ChatMessage[][]): ChatMessage[] {
    if (branches.length === 0) {
      return [];
    }

    if (branches.length === 1) {
      return branches[0];
    }

    // 创建系统消息说明合并的上下文
    const systemMessage: ChatMessage = {
      role: 'system',
      content: `你将收到来自 ${branches.length} 个不同对话分支的上下文。
每个分支代表一个独立的讨论线。请在回答时综合考虑所有分支的内容。`
    };

    // 格式化每个分支
    const branchMessages: ChatMessage[] = branches.map((branch, index) => ({
      role: 'system',
      content: `--- 上下文分支 ${index + 1} ---\n${this.formatBranch(branch)}`
    }));

    return [systemMessage, ...branchMessages];
  }

  /**
   * 格式化单个分支为可读字符串
   */
  private static formatBranch(messages: ChatMessage[]): string {
    return messages
      .map(msg => `${msg.role.toUpperCase()}: ${msg.content}`)
      .join('\n\n');
  }

  /**
   * 截断消息以适应 token 限制
   */
  static truncateMessages(
    messages: ChatMessage[],
    maxTokens: number = 6000
  ): ChatMessage[] {
    // 粗略估算：1 token ≈ 4 字符
    const estimatedTokens = messages.reduce(
      (sum, msg) => sum + msg.content.length / 4,
      0
    );

    if (estimatedTokens <= maxTokens) {
      return messages;
    }

    // 保留系统消息并从中间截断
    const systemMessages = messages.filter(m => m.role === 'system');
    const otherMessages = messages.filter(m => m.role !== 'system');

    // 保留最近的消息以适应限制
    let currentTokens = systemMessages.reduce(
      (sum, msg) => sum + msg.content.length / 4,
      0
    );

    const truncated: ChatMessage[] = [...systemMessages];

    for (let i = otherMessages.length - 1; i >= 0; i--) {
      const msgTokens = otherMessages[i].content.length / 4;
      if (currentTokens + msgTokens <= maxTokens) {
        truncated.push(otherMessages[i]);
        currentTokens += msgTokens;
      } else {
        break;
      }
    }

    return truncated.reverse();
  }
}
