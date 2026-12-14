# AGENTS.md

uni-app（Vue 3 + TypeScript + Vite + UnoCSS）多端 starter，一套代码编译到 H5 / App / 各家小程序。
先读完本文件再动代码；`package.json` 里有全部平台脚本。

## 收工标准

每次改动后跑 `pnpm verify`（type-check + lint），全绿才算完成。

## 写代码时必须遵守（uni-app 与普通 Vue 项目的差异）

1. **页面先注册**：新建 `src/pages/<name>.vue` 后，加进 `src/pages.json` 的 `pages` 数组，否则路由不到。完整流程见 `.agents/skills/uniapp-page/SKILL.md`。
2. **只用 uni 组件和 `uni.*` API**：`view` / `text` / `image` / `scroll-view` / `input`，网络用 `uni.request`，跳转用 `uni.navigateTo`。运行环境里没有 DOM。
3. **样式用 UnoCSS 原子类 + rpx**（`w-200rpx`、`max-w-[80%]`）；需要写 CSS 时用 scss。全局是 `navigationStyle: custom`，页面自己画头部并留出状态栏：`pt-[var(--status-bar-height)]`。
4. **平台差异用条件编译注释**：`// #ifdef H5` … `// #endif`、`<!-- #ifdef MP-WEIXIN -->`、`/* #ifdef APP-PLUS */`。
5. **TypeScript strict + verbatimModuleSyntax**：只导入类型时写 `import type`。
6. **Pinia 用 setup 写法**：`defineStore('name', () => { ... })`。
7. **别名**：`@/` 指向 `src/`。

## AI 能力

`src/ai/` 是一个 OpenAI 兼容的流式对话客户端（H5 走 fetch + ReadableStream，其他端走 `uni.request` 分片接收），`src/stores/chat.ts` + `src/pages/chat.vue` 是可以直接跑通的示例。

- 配置来自 `VITE_AI_*` 环境变量，见 `.env.example`。
- API Key 会随小程序包明文分发，只适合本地调试；生产环境把 `baseURL` 指向自己的后端代理。
- 改动流式相关代码时，H5 与小程序两条传输路径都要验证。

## 查文档

`.mcp.json` 配置了 `uni-doc` MCP（uni-app 官方文档检索）。写组件 / API 用法前先查它——uni-app 的 API 随版本变化快，凭记忆写容易用到已废弃的接口。
