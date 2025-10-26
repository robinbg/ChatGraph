/**
 * LLM Service
 *
 * Handles integration with multiple LLM providers:
 * - OpenAI (GPT-4, GPT-3.5, etc.)
 * - Anthropic (Claude 3)
 * - Future: Together AI, Cohere, etc.
 */

import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import {
  LLMRequest,
  LLMResponse,
  GenerationParameters,
  ConversationGraphError,
} from '../types';

// Initialize clients
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

const anthropic = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null;

// Model configuration
export const AVAILABLE_MODELS = [
  // OpenAI models
  {
    provider: 'openai' as const,
    modelId: 'gpt-4o',
    displayName: 'GPT-4o',
    contextWindow: 128000,
  },
  {
    provider: 'openai' as const,
    modelId: 'gpt-4-turbo-preview',
    displayName: 'GPT-4 Turbo',
    contextWindow: 128000,
  },
  {
    provider: 'openai' as const,
    modelId: 'gpt-3.5-turbo',
    displayName: 'GPT-3.5 Turbo',
    contextWindow: 16385,
  },
  // Anthropic models
  {
    provider: 'anthropic' as const,
    modelId: 'claude-3-5-sonnet-20241022',
    displayName: 'Claude 3.5 Sonnet',
    contextWindow: 200000,
  },
  {
    provider: 'anthropic' as const,
    modelId: 'claude-3-opus-20240229',
    displayName: 'Claude 3 Opus',
    contextWindow: 200000,
  },
  {
    provider: 'anthropic' as const,
    modelId: 'claude-3-sonnet-20240229',
    displayName: 'Claude 3 Sonnet',
    contextWindow: 200000,
  },
  {
    provider: 'anthropic' as const,
    modelId: 'claude-3-haiku-20240307',
    displayName: 'Claude 3 Haiku',
    contextWindow: 200000,
  },
];

/**
 * Determine which provider to use for a given model
 */
function getProviderForModel(modelId: string): 'openai' | 'anthropic' {
  const model = AVAILABLE_MODELS.find((m) => m.modelId === modelId);
  if (!model) {
    // Default heuristic
    if (modelId.startsWith('gpt-')) return 'openai';
    if (modelId.startsWith('claude-')) return 'anthropic';
    throw new ConversationGraphError(
      `Unknown model: ${modelId}`,
      'UNKNOWN_MODEL',
      400
    );
  }
  return model.provider;
}

/**
 * Generate response using OpenAI
 */
async function generateWithOpenAI(
  request: LLMRequest
): Promise<LLMResponse> {
  if (!openai) {
    throw new ConversationGraphError(
      'OpenAI API key not configured',
      'OPENAI_NOT_CONFIGURED',
      500
    );
  }

  const startTime = Date.now();

  try {
    const completion = await openai.chat.completions.create({
      model: request.model,
      messages: request.messages as any,
      temperature: request.parameters?.temperature,
      max_tokens: request.parameters?.maxTokens,
      top_p: request.parameters?.topP,
      frequency_penalty: request.parameters?.frequencyPenalty,
      presence_penalty: request.parameters?.presencePenalty,
      stop: request.parameters?.stopSequences,
    });

    const generationTimeMs = Date.now() - startTime;

    return {
      content: completion.choices[0]?.message?.content || '',
      model: completion.model,
      tokenCount: completion.usage?.total_tokens || 0,
      generationTimeMs,
    };
  } catch (error: any) {
    console.error('OpenAI API error:', error);
    throw new ConversationGraphError(
      `OpenAI API error: ${error.message}`,
      'OPENAI_API_ERROR',
      500
    );
  }
}

/**
 * Generate response using Anthropic
 */
async function generateWithAnthropic(
  request: LLMRequest
): Promise<LLMResponse> {
  if (!anthropic) {
    throw new ConversationGraphError(
      'Anthropic API key not configured',
      'ANTHROPIC_NOT_CONFIGURED',
      500
    );
  }

  const startTime = Date.now();

  try {
    // Anthropic requires separation of system messages
    const systemMessages = request.messages.filter((m) => m.role === 'system');
    const nonSystemMessages = request.messages.filter((m) => m.role !== 'system');

    const systemPrompt = systemMessages.map((m) => m.content).join('\n\n');

    const message = await anthropic.messages.create({
      model: request.model,
      max_tokens: request.parameters?.maxTokens || 4096,
      temperature: request.parameters?.temperature,
      top_p: request.parameters?.topP,
      top_k: request.parameters?.topK,
      stop_sequences: request.parameters?.stopSequences,
      system: systemPrompt || undefined,
      messages: nonSystemMessages as any,
    });

    const generationTimeMs = Date.now() - startTime;

    const content =
      message.content[0]?.type === 'text'
        ? message.content[0].text
        : '';

    return {
      content,
      model: message.model,
      tokenCount: message.usage.input_tokens + message.usage.output_tokens,
      generationTimeMs,
    };
  } catch (error: any) {
    console.error('Anthropic API error:', error);
    throw new ConversationGraphError(
      `Anthropic API error: ${error.message}`,
      'ANTHROPIC_API_ERROR',
      500
    );
  }
}

/**
 * Main generation function - routes to appropriate provider
 */
export async function generateResponse(
  request: LLMRequest
): Promise<LLMResponse> {
  const provider = getProviderForModel(request.model);

  console.log(`Generating with ${provider} (${request.model})`);

  switch (provider) {
    case 'openai':
      return generateWithOpenAI(request);
    case 'anthropic':
      return generateWithAnthropic(request);
    default:
      throw new ConversationGraphError(
        `Unsupported provider: ${provider}`,
        'UNSUPPORTED_PROVIDER',
        400
      );
  }
}

/**
 * Get available models (for frontend display)
 */
export function getAvailableModels() {
  return AVAILABLE_MODELS.filter((model) => {
    if (model.provider === 'openai') return !!openai;
    if (model.provider === 'anthropic') return !!anthropic;
    return false;
  });
}
