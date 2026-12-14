import type { ChatMessage, StreamHandle } from '@/ai'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { streamChat } from '@/ai'

export const useChatStore = defineStore('chat', () => {
  const messages = ref<ChatMessage[]>([])
  const streaming = ref(false)
  const error = ref('')
  let handle: StreamHandle | null = null

  function appendToLast(delta: string) {
    const last = messages.value[messages.value.length - 1]
    if (last?.role === 'assistant')
      last.content += delta
  }

  function send(content: string) {
    const text = content.trim()
    if (!text || streaming.value)
      return

    error.value = ''
    messages.value.push({ role: 'user', content: text })
    messages.value.push({ role: 'assistant', content: '' })
    streaming.value = true

    // 末尾那条空回复不参与请求
    const history = messages.value.slice(0, -1)
    const stream = streamChat({ messages: history }, {
      onToken: appendToLast,
      onDone: end,
      onError(err) {
        error.value = err.message
        end()
      },
    })
    // 配置缺失时 streamChat 会同步报错并结束，此时不必保留 handle
    handle = streaming.value ? stream : null
  }

  function end() {
    streaming.value = false
    handle = null
  }

  function stop() {
    handle?.abort()
    end()
  }

  function reset() {
    stop()
    messages.value = []
    error.value = ''
  }

  return {
    messages,
    streaming,
    error,
    send,
    stop,
    reset,
  }
})
