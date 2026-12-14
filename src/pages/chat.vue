<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { useChatStore } from '@/stores/chat'

const chat = useChatStore()
const input = ref('')
const scrollIntoView = ref('')

const canSend = computed(() => input.value.trim().length > 0 && !chat.streaming)

function send() {
  if (!canSend.value)
    return
  chat.send(input.value)
  input.value = ''
  scrollToBottom()
}

function scrollToBottom() {
  nextTick(() => {
    scrollIntoView.value = `msg-${chat.messages.length - 1}`
  })
}
</script>

<template>
  <view class="h-100vh flex flex-col bg-white">
    <view class="flex items-center justify-between border-b border-gray-100 px-24rpx pb-16rpx pt-[var(--status-bar-height)]">
      <text class="text-32rpx font-bold">
        AI 对话
      </text>
      <text class="text-26rpx text-gray-500" @click="chat.reset()">
        清空
      </text>
    </view>

    <scroll-view
      scroll-y
      scroll-with-animation
      class="flex-1 px-24rpx"
      :scroll-into-view="scrollIntoView"
    >
      <view
        v-for="(item, index) in chat.messages"
        :id="`msg-${index}`"
        :key="index"
        class="my-16rpx flex"
        :class="item.role === 'user' ? 'justify-end' : 'justify-start'"
      >
        <view
          class="max-w-[80%] whitespace-pre-wrap rounded-24rpx px-24rpx py-16rpx text-28rpx leading-40rpx"
          :class="item.role === 'user' ? 'bg-[#ff6b00] text-white' : 'bg-gray-100 text-gray-800'"
        >
          {{ item.content || (chat.streaming && index === chat.messages.length - 1 ? '…' : '') }}
        </view>
      </view>

      <view v-if="chat.error" class="my-16rpx text-26rpx text-red-500">
        {{ chat.error }}
      </view>
    </scroll-view>

    <view class="flex items-center gap-16rpx border-t border-gray-100 p-24rpx">
      <input
        v-model="input"
        class="h-72rpx flex-1 rounded-36rpx bg-gray-100 px-24rpx text-28rpx"
        placeholder="说点什么…"
        confirm-type="send"
        @confirm="send"
      >
      <button
        v-if="chat.streaming"
        class="m-0 h-72rpx rounded-36rpx bg-gray-200 px-32rpx text-28rpx leading-72rpx after:border-none"
        @click="chat.stop()"
      >
        停止
      </button>
      <button
        v-else
        class="m-0 h-72rpx rounded-36rpx bg-[#ff6b00] px-32rpx text-28rpx leading-72rpx text-white after:border-none disabled:opacity-50"
        :disabled="!canSend"
        @click="send"
      >
        发送
      </button>
    </view>
  </view>
</template>

<style lang="scss" scoped></style>
