import type { ChatMessage } from './types'
import { aiConfig } from './config'

export interface StreamOptions {
  /** 会话消息，不含 system 时会自动补上 aiConfig.systemPrompt */
  messages: ChatMessage[]
  model?: string
  temperature?: number
}

export interface StreamHandlers {
  /** 收到一小段增量文本 */
  onToken: (delta: string) => void
  /** 流正常结束或被主动中止 */
  onDone?: () => void
  onError?: (error: Error) => void
}

export interface StreamHandle {
  abort: () => void
}

/**
 * 增量 UTF-8 解码。
 * 小程序分片可能把一个多字节字符（中文、emoji）切成两半，直接解码会乱码，
 * 所以这里把不完整的尾部字节留到下一次再拼。
 */
export function createUtf8Decoder() {
  let pending: number[] = []

  return (chunk: ArrayBuffer | Uint8Array): string => {
    const bytes = pending.concat(toBytes(chunk))
    const end = completeLength(bytes)
    pending = bytes.slice(end)
    return bytesToString(bytes.slice(0, end))
  }
}

function toBytes(chunk: ArrayBuffer | Uint8Array): number[] {
  const view = chunk instanceof Uint8Array
    ? chunk
    : new Uint8Array(chunk)
  const bytes: number[] = []
  for (let i = 0; i < view.length; i++) bytes.push(view[i])
  return bytes
}

/** 返回尾部「不完整的多字节序列」的起始下标 */
function completeLength(bytes: number[]): number {
  for (let back = 1; back <= 3; back++) {
    const index = bytes.length - back
    if (index < 0)
      return bytes.length
    const byte = bytes[index]
    if ((byte & 0xC0) === 0x80)
      continue // 续字节，继续往前找起始字节
    const need = byte < 0x80
      ? 1
      : byte >= 0xF0
        ? 4
        : byte >= 0xE0
          ? 3
          : 2
    return need > back
      ? index
      : bytes.length
  }
  return bytes.length
}

function bytesToString(bytes: number[]): string {
  let out = ''
  for (let i = 0; i < bytes.length;) {
    const byte = bytes[i]
    if (byte < 0x80) {
      out += String.fromCharCode(byte)
      i += 1
    }
    else if (byte < 0xE0) {
      out += String.fromCharCode(((byte & 0x1F) << 6) | (bytes[i + 1] & 0x3F))
      i += 2
    }
    else if (byte < 0xF0) {
      out += String.fromCharCode(((byte & 0x0F) << 12) | ((bytes[i + 1] & 0x3F) << 6) | (bytes[i + 2] & 0x3F))
      i += 3
    }
    else {
      const codePoint = ((byte & 0x07) << 18) | ((bytes[i + 1] & 0x3F) << 12) | ((bytes[i + 2] & 0x3F) << 6) | (bytes[i + 3] & 0x3F)
      const offset = codePoint - 0x10000
      out += String.fromCharCode(0xD800 + (offset >> 10), 0xDC00 + (offset & 0x3FF))
      i += 4
    }
  }
  return out
}

/** SSE 解析：按空行切事件，只取 data: 行 */
export function createSseParser(onData: (data: string) => void) {
  let buffer = ''

  const emit = (raw: string) => {
    const data = raw
      .split('\n')
      .filter(line => line.startsWith('data:'))
      .map(line => line.slice(5).trimStart())
      .join('\n')
    if (data)
      onData(data)
  }

  const push = (text: string) => {
    buffer += text.replace(/\r\n/g, '\n')
    let index = buffer.indexOf('\n\n')
    while (index !== -1) {
      emit(buffer.slice(0, index))
      buffer = buffer.slice(index + 2)
      index = buffer.indexOf('\n\n')
    }
  }

  /** 收尾：处理末尾没有空行的事件 */
  const flush = () => {
    if (buffer.trim())
      emit(buffer)
    buffer = ''
  }

  return { push, flush }
}

/** 解析一条 OpenAI 兼容的 data 负载，返回 true 表示流结束 */
function handleEvent(data: string, handlers: StreamHandlers): boolean {
  if (data === '[DONE]')
    return true
  let payload: any
  try {
    payload = JSON.parse(data)
  }
  catch {
    return false // 注释/心跳等非 JSON 行，忽略
  }
  if (payload?.error)
    throw new Error(payload.error.message || 'AI 接口返回错误')
  const delta = payload?.choices?.[0]?.delta?.content
  if (typeof delta === 'string' && delta)
    handlers.onToken(delta)
  return false
}

function toError(error: unknown): Error {
  return error instanceof Error
    ? error
    : new Error(String(error))
}

/** SSE 解析 + 事件分发，解析出错时走 finish(error) 而不是把异常抛给运行时 */
function createEventParser(handlers: StreamHandlers, finish: (error?: Error) => void) {
  return createSseParser((data) => {
    try {
      if (handleEvent(data, handlers))
        finish()
    }
    catch (error) {
      finish(toError(error))
    }
  })
}

function buildBody(options: StreamOptions): string {
  const { messages, model = aiConfig.model, temperature = 0.7 } = options
  const withSystem = messages.some(message => message.role === 'system')
    ? messages
    : [
        { role: 'system' as const, content: aiConfig.systemPrompt },
        ...messages,
      ]
  return JSON.stringify({
    model,
    temperature,
    stream: true,
    messages: withSystem,
  })
}

/**
 * 发起一次流式对话（OpenAI 兼容的 /chat/completions）。
 * H5 走 fetch + ReadableStream，其他端走 uni.request 分片接收。
 */
export function streamChat(options: StreamOptions, handlers: StreamHandlers): StreamHandle {
  if (!aiConfig.apiKey) {
    handlers.onError?.(new Error('未配置 VITE_AI_API_KEY，复制 .env.example 为 .env.local 并填写后重试'))
    return {
      abort: () => {},
    }
  }

  const url = `${aiConfig.baseURL.replace(/\/+$/, '')}/chat/completions`
  const header = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${aiConfig.apiKey}`,
  }
  const body = buildBody(options)

  // #ifdef H5
  return streamWithFetch(url, header, body, handlers)
  // #endif

  // #ifndef H5
  return streamWithUniRequest(url, header, body, handlers)
  // #endif
}

// #ifdef H5
function streamWithFetch(url: string, header: Record<string, string>, body: string, handlers: StreamHandlers): StreamHandle {
  const controller = new AbortController()
  let settled = false
  const finish = (error?: Error) => {
    if (settled)
      return
    settled = true
    if (error)
      handlers.onError?.(error)
    else handlers.onDone?.()
  }

  const decode = createUtf8Decoder()
  const parse = createEventParser(handlers, finish)

  void (async () => {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: header,
        body,
        signal: controller.signal,
      })
      if (!response.ok || !response.body)
        throw new Error(`AI 接口请求失败：${response.status}`)
      const reader = response.body.getReader()
      for (;;) {
        const { done, value } = await reader.read()
        if (done || settled)
          break
        parse.push(decode(value))
      }
      parse.flush()
      finish()
    }
    catch (error) {
      if (controller.signal.aborted)
        finish()
      else finish(toError(error))
    }
  })()

  return {
    abort: () => controller.abort(),
  }
}
// #endif

// #ifndef H5
function streamWithUniRequest(url: string, header: Record<string, string>, body: string, handlers: StreamHandlers): StreamHandle {
  let settled = false
  let aborted = false
  let chunked = false

  const finish = (error?: Error) => {
    if (settled)
      return
    settled = true
    if (error && !aborted)
      handlers.onError?.(error)
    else handlers.onDone?.()
  }

  const decode = createUtf8Decoder()
  const parse = createEventParser(handlers, finish)

  const task = uni.request({
    url,
    method: 'POST',
    header,
    data: body,
    // 小程序必须显式开启分片接收，否则 onChunkReceived 不会触发
    enableChunked: true,
    success(res) {
      if (res.statusCode && (res.statusCode < 200 || res.statusCode >= 300)) {
        finish(new Error(`AI 接口请求失败：${res.statusCode}`))
        return
      }
      // 不支持分片的端（部分 App 运行时）会一次性返回完整响应
      if (chunked)
        return
      const data: unknown = res.data
      if (typeof data === 'string') {
        parse.push(data)
      }
      else if (data && typeof data === 'object') {
        const content = (data as any)?.choices?.[0]?.message?.content
        if (typeof content === 'string')
          handlers.onToken(content)
      }
    },
    fail(res) {
      finish(new Error(res.errMsg || 'AI 接口请求失败'))
    },
    complete() {
      parse.flush()
      finish()
    },
  })

  const chunkTask = task as unknown as {
    onChunkReceived?: (callback: (res: { data: ArrayBuffer }) => void) => void
  }
  if (typeof chunkTask.onChunkReceived === 'function') {
    chunked = true
    chunkTask.onChunkReceived(({ data }) => parse.push(decode(data)))
  }

  return {
    abort: () => {
      aborted = true
      task.abort()
      finish()
    },
  }
}
// #endif
