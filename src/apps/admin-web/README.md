# Admin Web

## 文档入口

- 仓库文档入口：`docs/README.md`
- 工程实现文档：`docs/engineering/platform-implementation-guide.md`
- 文档治理规则：`docs/standards/documentation-policy.md`

## 适用范围

- `apps/admin-web` 控制台界面与运营后台面板
- 发布门禁、发布历史、批量生成与运营配置

## SoT 指向

- 以代码实现为准：`apps/admin-web/components/**`、`apps/admin-web/services/**`
- 跨系统约束以 `docs/standards/documentation-change-rules.md` 为准

## 启动

```bash
npm run dev
```

访问：`http://localhost:3000/?app=admin`

## 最后更新时间

- 2026-02-21
