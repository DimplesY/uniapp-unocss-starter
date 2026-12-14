export interface AiConfig {
  /** OpenAI 兼容接口根地址，例如 https://api.deepseek.com/v1 */
  baseURL: string
  apiKey: string
  model: string
  systemPrompt: string
}

/**
 * 全部来自构建时注入的 VITE_AI_* 环境变量（见 .env.example）。
 * 注意：小程序包可被反编译，apiKey 会明文暴露，生产环境请换成自己的后端代理。
 */
export const aiConfig: AiConfig = {
  baseURL: import.meta.env.VITE_AI_BASE_URL || 'https://api.openai.com/v1',
  apiKey: import.meta.env.VITE_AI_API_KEY || '',
  model: import.meta.env.VITE_AI_MODEL || 'gpt-4o-mini',
  systemPrompt: import.meta.env.VITE_AI_SYSTEM_PROMPT || '你是一个乐于助人的中文 AI 助手。',
}

export function isAiConfigured(): boolean {
  return Boolean(aiConfig.apiKey)
}
