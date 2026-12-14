---
name: uniapp-page
description: 在本项目里新增一个 uni-app 页面（建 .vue、注册 pages.json、画头部、自检）。当用户要求"加一个页面 / 新页面 / 新路由 / 页面跳转"时使用。
---

# 新增页面

1. 建 `src/pages/<name>.vue`：`<script setup lang="ts">` + `<template>`，需要 CSS 时用 `<style lang="scss" scoped>`。只用 uni 组件（`view` / `text` / `image` / `scroll-view` / `input`），样式用 UnoCSS 原子类 + rpx。
2. 注册到 `src/pages.json` 的 `pages` 数组，排在首页之后；只有分包页面才放进 `subPackages`。
3. 画头部：全局是 `navigationStyle: custom`，页面自己出标题栏，顶部留状态栏 —— `<view class="pt-[var(--status-bar-height)]">`。
4. 页面根节点给高度（`h-100vh`），需要滚动就用 `scroll-view` 撑开剩余空间（`flex-1`）。
5. 入口跳转：`uni.navigateTo({ url: '/pages/<name>' })`。
6. 跑 `pnpm verify`，type-check 与 lint 全绿即完成。
