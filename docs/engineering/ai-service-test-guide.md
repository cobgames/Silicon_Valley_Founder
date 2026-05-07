---
title: 'AI 服务测试指南'
status: active
owner: 'docs-team'
last_updated: '2026-02-21'
source_of_truth: yes
---

# AI 服务测试指南

## 概述

本测试工具用于验证 AI 服务的完整功能，包括：

- ✅ 配置验证
- ✅ 两阶段图片生成（提示词生成 → 图片生成）
- ✅ 角色图片生成
- ✅ 背景图片生成
- ✅ 生成历史查询
- ✅ 简单图片生成

## 快速开始

### 1. 配置 API Key

复制环境变量示例文件：

```bash
cp .env.local.example .env.local
```

编辑 `.env.local` 文件，填入你的 API Key：

```bash
# 最简单的配置：只需要 Gemini API Key
GEMINI_API_KEY=your_actual_api_key_here
```

**获取 Gemini API Key：**

1. 访问 https://makersuite.google.com/app/apikey
2. 登录 Google 账号
3. 点击 "Create API Key"
4. 复制生成的 API Key

### 2. 运行测试

```bash
npm run test:ai
```

## 测试内容详解

### 测试 1: 配置验证

- 验证 AI 服务模块是否正确加载
- 检查配置是否初始化成功
- 验证 API Key 是否配置正确

### 测试 2: 角色图片生成（两阶段流程）

**测试场景：** 生成"中年重启"主题的角色图片

**流程：**

1. **阶段 1 - 提示词生成**
   - 输入：游戏风格、角色描述、主题
   - 使用：大语言模型（Gemini/GPT-4/Claude）
   - 输出：优化后的图片生成提示词

2. **阶段 2 - 图片生成**
   - 输入：优化后的提示词
   - 使用：图片生成模型（Gemini Imagen/Stable Diffusion）
   - 输出：原始图片

3. **阶段 3 - 后处理**
   - 格式转换（WebP）
   - 质量优化
   - 元数据保存

**预期结果：**

- ✅ 生成一张 3:4 比例的角色图片
- ✅ 图片符合"温暖现实主义风格"
- ✅ 保存完整的生成记录

### 测试 3: 背景图片生成

**测试场景：** 生成"家庭客厅"背景图片

**流程：** 同测试 2

**预期结果：**

- ✅ 生成一张 16:9 比例的背景图片
- ✅ 图片符合"温馨家庭"主题

### 测试 4: 生成历史查询

- 根据 ID 查询生成记录
- 查询项目的所有生成记录
- 验证元数据完整性

### 测试 5: 简单图片生成

**测试场景：** 直接使用提示词生成图片（跳过提示词优化）

**用途：** 验证单阶段生成流程

## 测试输出示例

```
🚀 AI 服务测试工具
============================================================

🧪 开始 AI 服务完整测试

============================================================
📋 测试 1: 配置验证
============================================================

▶️  导入 AI 服务模块
   ✅ 模块导入成功

▶️  初始化配置
   ✅ 配置初始化成功

▶️  获取当前配置
   📊 文案提供商: gemini
   📊 图片提供商: gemini
   📊 缓存状态: 启用
   📊 速率限制: 启用

▶️  验证配置
   ✅ 配置验证通过

============================================================
📋 测试 2: 角色图片生成（两阶段流程）
============================================================

▶️  准备生成请求
   📊 项目 ID: midlife-reboot
   📊 资源类型: role
   📊 资源 ID: role_protagonist

▶️  开始生成（这可能需要 10-30 秒）
   ℹ️  进度: prompt-generation - 正在生成优化提示词...
   ℹ️  进度: image-generation - 正在生成图片...
   ℹ️  进度: post-processing - 正在处理图片...
   ✅ 生成完成！耗时: 15.32 秒

▶️  生成结果
   📊 生成 ID: gen_1234567890
   📊 最终图片路径: /assets/midlife-reboot/role_protagonist.webp
   📊 阶段 1 - 提示词: A warm, realistic portrait of a 40-year-old person...
   📊 阶段 1 - 使用模型: gemini-1.5-flash
   📊 阶段 2 - 原始图片: /temp/raw_1234567890.png
   📊 阶段 2 - 使用模型: imagen-3.0-generate-001
   📊 阶段 3 - 处理后图片: /assets/midlife-reboot/role_protagonist.webp

   ✅ 角色图片生成测试通过

...

============================================================
📋 测试总结
============================================================

✅ 配置验证: 通过
✅ 角色图片生成: 通过
✅ 背景图片生成: 通过
✅ 历史查询: 通过
✅ 简单图片生成: 通过

============================================================
📊 测试结果: 5/5 通过
============================================================

🎉 所有测试通过！AI 服务可以投入生产使用。
```

## 常见问题

### Q: 测试失败：Missing API key for provider: gemini

**A:** 请确保已创建 `.env.local` 文件并配置了 `GEMINI_API_KEY`

### Q: 测试超时

**A:** 图片生成可能需要 10-30 秒，请耐心等待。如果持续超时，检查网络连接。

### Q: 想使用其他提供商（如 OpenAI）

**A:** 在 `.env.local` 中配置：

```bash
AI_TEXT_PROVIDER=openai
AI_IMAGE_PROVIDER=gemini
OPENAI_API_KEY=your_openai_key
GEMINI_API_KEY=your_gemini_key
```

### Q: 生成的图片保存在哪里？

**A:** 默认保存在内存中。要保存到文件系统，需要配置 `storage.basePath`。

## 下一步

测试通过后，你可以：

1. **集成到生产流程**

   ```typescript
   import { generateCardImageWithPipeline } from '@/services/ai';

   const result = await generateCardImageWithPipeline({
     projectId: 'your-project',
     assetType: 'role',
     assetId: 'character-001',
     promptGeneration: { ... },
     imageGeneration: { ... },
   });
   ```

2. **批量生成**

   ```typescript
   import { generateCardImagesBatch } from '@/services/ai';

   await generateCardImagesBatch(requests, {
     concurrency: 3,
     onProgress: (completed, total) => {
       console.log(`${completed}/${total}`);
     },
   });
   ```

3. **查看 UI 组件**
   - 访问 http://localhost:3000/
   - 使用可视化界面进行生成

## 技术支持

如有问题，请查看：

- `services/ai/docs/guides/troubleshooting.md` - 故障排查指南
- `services/ai/docs/api/` - API 文档
