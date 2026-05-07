# AI 服务层

## 文档入口

- 仓库文档入口：`docs/README.md`
- AI 子域文档：`services/ai/docs/INDEX.md`
- 文档治理规则：`docs/standards/documentation-policy.md`

## 适用范围

- `services/ai` 提供商适配、生成流水线、业务编排与配置管理
- AI 生成服务的测试、调试、运维支持

## SoT 指向

- 代码真源：`services/ai/index.ts`、`services/ai/services/**`、`services/ai/pipelines/**`
- 文档真源：`services/ai/docs/INDEX.md`

## 常用命令

```bash
npm run verify:ai
npm run test:ai
npm run test:ollama
```

## 最后更新时间

- 2026-02-21
