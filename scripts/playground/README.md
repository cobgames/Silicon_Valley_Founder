# scripts/playground

零散的开发用 HTML / 探针页，**不是测试套件**——正式测试见 Vitest（单测）和 Playwright（E2E）。

放在这里的页面：

- 通过 `vite scripts/playground/<file>.html` 启动
- 不参与 build
- 不参与 CI
- 内容会过时，仅作为开发期辅助

## 现存页面

| 文件                  | 用途                                                         | 启动命令                 |
| --------------------- | ------------------------------------------------------------ | ------------------------ |
| `test-platform.html`  | Supabase 平台抽象层手工冒烟                                  | `npm run play:platform`  |
| `test-game-save.html` | UserInfo / GameSave 组件集成状态展示（已过时，保留以备查阅） | `npm run play:game-save` |
