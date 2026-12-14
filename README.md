## 🚀 uniapp-unocss-starter

一个 AI Native 的 uni-app 精简起始模板：uni-app + Vue 3 + TypeScript + UnoCSS + Pinia，
自带流式 AI 对话客户端，并且对 AI 编程代理开箱友好。

## 特性

- **多端**：H5 / App / 微信、支付宝、抖音、百度、快手、京东、小红书、QQ、飞书、鸿蒙小程序
- **技术栈**：uni-app 3（Vue 3）+ Vite 5 + TypeScript + UnoCSS + Pinia + SCSS
- **AI 能力**：`src/ai` 是 OpenAI 兼容的流式对话客户端（H5 走 fetch + ReadableStream，小程序走 `uni.request` 分片接收），`src/pages/chat.vue` 是可以直接跑通的示例
- **AI Native**：`AGENTS.md` 项目约定、`.mcp.json` uni-app 文档 MCP、`.agents/skills/uniapp-page` 新增页面技能、Cursor / Copilot / Claude 规则入口、`pnpm verify` 一条命令自检

## 在本地运行

```bash
git clone git@github.com:DimplesY/uniapp-unocss-starter.git
# 或当作模版使用
npx degit git@github.com:DimplesY/uniapp-unocss-starter.git my-project

cd my-project
pnpm install
pnpm dev:mp-weixin   # 微信小程序；其他平台脚本见 package.json，H5 用 pnpm dev:h5
```

## 接入 AI

```bash
cp .env.example .env.local   # 填入 baseURL / model / apiKey
```

任何 OpenAI 兼容接口都能用（DeepSeek / Moonshot / 通义 / one-api / Ollama …）。

- 小程序端需要把接口域名加进后台的 request 合法域名。
- ⚠️ API Key 会随小程序包明文分发，只适合本地调试；生产环境把 `VITE_AI_BASE_URL` 指向自己的后端代理。

## 让 AI 帮你写代码

| 入口 | 作用 |
| --- | --- |
| `AGENTS.md` | 项目约定全文（Claude Code / Cursor / Copilot 的规则文件都指向它） |
| `.mcp.json` | `uni-doc` MCP：检索 uni-app 官方文档，写 API / 组件前先查 |
| `.agents/skills/uniapp-page` | 新增页面的完整流程（建文件 → 注册 `pages.json` → 画头部 → 自检） |
| `pnpm verify` | type-check + lint，改完跑它 |

> `uni-doc` 首次用 `npx` 会下载向量库和模型文件，比较慢；可以 `pnpm i -g @uni-helper/mcp` 后把 `.mcp.json` 里的 command 改成 `uni-mcp`。

## 目录

```
src/
  ai/         AI 客户端：config（环境变量）、stream（SSE + 增量 UTF-8 解码）、types
  pages/      页面，每个都要在 pages.json 注册
  stores/     Pinia setup store
  static/     静态资源
```

## 依赖版本说明

- `@dcloudio/*` 统一锁在同一个版本（当前 `3.0.0-5030920261208003`），升级时全部一起升。
- `vite` 固定 `5.2.8`：这是 `@dcloudio/vite-plugin-uni` 的 peer 约束。
- `typescript` 固定 `^6`：TypeScript 7 不再暴露编译器 JS API，`vue-tsc` 无法工作。
- `unocss` 固定 `66.14.0`：`@uni-helper/unocss-preset-uni` 的 peer 约束。
