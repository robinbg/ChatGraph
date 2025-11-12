# 模型配置指南

## 📋 配置文件位置

配置文件位于：`/mnt/h/ChatGraph/backend/models.config.json`

## 🚀 快速开始

### 1. 编辑配置文件

```bash
cd /mnt/h/ChatGraph/backend
nano models.config.json
```

### 2. 配置你的模型

在 `models` 数组中添加或修改模型配置：

```json
{
  "models": [
    {
      "id": "你的模型ID",
      "displayName": "显示名称",
      "provider": "openai-compatible",
      "baseUrl": "https://your-api-endpoint.com/v1",
      "apiKey": "your-api-key-here",
      "enabled": true
    }
  ]
}
```

### 3. 重启后端服务器

按 `Ctrl+C` 停止后端，然后重新运行：

```bash
cd /mnt/h/ChatGraph/backend
npm run dev
```

---

## 📖 字段说明

### `id` (必填)
- **说明**：模型的唯一标识符
- **示例**：`"gpt-4o"`, `"claude-3-sonnet"`, `"qwen-plus"`
- **注意**：这个 ID 会在 API 调用时使用

### `displayName` (必填)
- **说明**：在前端界面显示的友好名称
- **示例**：`"GPT-4o"`, `"Claude 3 Sonnet"`, `"通义千问 Plus"`

### `provider` (必填)
- **说明**：模型提供商类型
- **可选值**：
  - `"openai"` - OpenAI 官方 API
  - `"anthropic"` - Anthropic Claude API
  - `"openai-compatible"` - OpenAI 兼容的 API（推荐用于国产模型）

### `baseUrl` (必填)
- **说明**：API 的基础 URL
- **示例**：
  - OpenAI: `"https://api.openai.com/v1"`
  - Anthropic: `"https://api.anthropic.com/v1"`
  - DeepSeek: `"https://api.deepseek.com/v1"`
  - 通义千问: `"https://dashscope.aliyuncs.com/compatible-mode/v1"`

### `apiKey` (必填)
- **说明**：你的 API 访问密钥
- **示例**：`"sk-xxx..."`
- **安全提示**：
  - ⚠️ 不要将配置文件提交到公开仓库
  - ✅ 配置文件已添加到 `.gitignore`

### `enabled` (必填)
- **说明**：是否启用此模型
- **可选值**：`true` 或 `false`
- **用途**：
  - `true` - 模型会出现在前端选择列表中
  - `false` - 模型配置保留，但不显示在界面中

---

## 🌟 常见模型配置示例

### OpenAI 官方模型

```json
{
  "id": "gpt-4o",
  "displayName": "GPT-4o",
  "provider": "openai",
  "baseUrl": "https://api.openai.com/v1",
  "apiKey": "sk-your-openai-key",
  "enabled": true
}
```

### Anthropic Claude

```json
{
  "id": "claude-3-5-sonnet-20241022",
  "displayName": "Claude 3.5 Sonnet",
  "provider": "anthropic",
  "baseUrl": "https://api.anthropic.com/v1",
  "apiKey": "sk-ant-your-key",
  "enabled": true
}
```

### DeepSeek

```json
{
  "id": "deepseek-chat",
  "displayName": "DeepSeek Chat",
  "provider": "openai-compatible",
  "baseUrl": "https://api.deepseek.com/v1",
  "apiKey": "your-deepseek-key",
  "enabled": true
}
```

### 通义千问 (阿里云)

```json
{
  "id": "qwen-plus",
  "displayName": "通义千问 Plus",
  "provider": "openai-compatible",
  "baseUrl": "https://dashscope.aliyuncs.com/compatible-mode/v1",
  "apiKey": "sk-your-qwen-key",
  "enabled": true
}
```

### 智谱 AI (ChatGLM)

```json
{
  "id": "glm-4",
  "displayName": "智谱 GLM-4",
  "provider": "openai-compatible",
  "baseUrl": "https://open.bigmodel.cn/api/paas/v4",
  "apiKey": "your-zhipu-key",
  "enabled": true
}
```

### Moonshot AI (Kimi)

```json
{
  "id": "moonshot-v1-8k",
  "displayName": "Moonshot AI",
  "provider": "openai-compatible",
  "baseUrl": "https://api.moonshot.cn/v1",
  "apiKey": "your-moonshot-key",
  "enabled": true
}
```

### 百川智能

```json
{
  "id": "Baichuan2-Turbo",
  "displayName": "百川2-Turbo",
  "provider": "openai-compatible",
  "baseUrl": "https://api.baichuan-ai.com/v1",
  "apiKey": "your-baichuan-key",
  "enabled": true
}
```

---

## 🔧 完整配置示例

```json
{
  "models": [
    {
      "id": "gpt-4o",
      "displayName": "GPT-4o",
      "provider": "openai",
      "baseUrl": "https://api.openai.com/v1",
      "apiKey": "sk-your-openai-key",
      "enabled": true
    },
    {
      "id": "claude-3-5-sonnet-20241022",
      "displayName": "Claude 3.5 Sonnet",
      "provider": "anthropic",
      "baseUrl": "https://api.anthropic.com/v1",
      "apiKey": "sk-ant-your-key",
      "enabled": true
    },
    {
      "id": "deepseek-chat",
      "displayName": "DeepSeek Chat",
      "provider": "openai-compatible",
      "baseUrl": "https://api.deepseek.com/v1",
      "apiKey": "your-deepseek-key",
      "enabled": true
    },
    {
      "id": "qwen-plus",
      "displayName": "通义千问 Plus",
      "provider": "openai-compatible",
      "baseUrl": "https://dashscope.aliyuncs.com/compatible-mode/v1",
      "apiKey": "your-qwen-key",
      "enabled": true
    }
  ]
}
```

---

## ⚠️ 重要提示

### 安全性
1. **不要分享你的 API 密钥**
2. **不要将配置文件提交到 Git**（已添加到 `.gitignore`）
3. **定期更换 API 密钥**

### 配置生效
- 修改配置文件后，**必须重启后端服务器**才能生效
- 重启步骤：
  1. 按 `Ctrl+C` 停止后端
  2. 运行 `npm run dev` 重启

### 验证配置
重启后端后，查看控制台输出，会显示加载的模型：

```
✅ Loaded 4 enabled models from config file
   - GPT-4o (gpt-4o) [openai]
   - Claude 3.5 Sonnet (claude-3-5-sonnet-20241022) [anthropic]
   - DeepSeek Chat (deepseek-chat) [openai-compatible]
   - 通义千问 Plus (qwen-plus) [openai-compatible]
```

### 测试模型
访问 API 端点查看可用模型：

```bash
curl http://localhost:3001/api/models | python3 -m json.tool
```

---

## 🐛 故障排除

### 问题：配置文件不生效
**解决方案**：
1. 确认文件名正确：`models.config.json`
2. 确认 JSON 格式正确（使用 JSON 验证器）
3. 确认已重启后端服务器

### 问题：API 调用失败
**解决方案**：
1. 检查 `apiKey` 是否正确
2. 检查 `baseUrl` 是否正确
3. 查看后端日志了解详细错误信息

### 问题：模型不显示在前端
**解决方案**：
1. 确认 `enabled: true`
2. 确认后端已重启
3. 刷新前端页面（`Ctrl+Shift+R` 强制刷新）

---

## 📞 获取 API 密钥

### OpenAI
- 网站：https://platform.openai.com/api-keys
- 需要国际信用卡

### Anthropic Claude
- 网站：https://console.anthropic.com/
- 需要国际信用卡

### DeepSeek
- 网站：https://platform.deepseek.com/
- 支持国内支付

### 通义千问
- 网站：https://dashscope.aliyun.com/
- 阿里云账号，支持国内支付

### 智谱 AI
- 网站：https://open.bigmodel.cn/
- 支持国内支付

### Moonshot AI
- 网站：https://platform.moonshot.cn/
- 支持国内支付

---

## 🎯 下一步

配置完成后：
1. 重启后端服务器
2. 打开浏览器访问 http://localhost:3003
3. 创建新对话，在模型选择器中就能看到你配置的所有模型了！

享受使用 ChatGraph 与多个 AI 模型对话的乐趣！🚀
