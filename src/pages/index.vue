<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useCounterStore } from '@/stores/counter'

const counterStore = useCounterStore()
const { count } = storeToRefs(counterStore)

function openChat() {
  uni.navigateTo({ url: '/pages/chat' })
}
</script>

<template>
  <view class="flex flex-col gap-10rpx min-h-100vh justify-center items-center">
    <image class="h-200rpx w-200rpx" src="/static/logo.png" />
    <div class="text-50rpx" @click="counterStore.increment">
      {{ count }}
    </div>
    <view
      class="mt-40rpx rounded-40rpx bg-[#ff6b00] px-40rpx py-20rpx text-28rpx text-white"
      @click="openChat"
    >
      打开 AI 对话
    </view>
  </view>
</template>

<style lang="scss" scoped></style>
