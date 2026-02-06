# ImageGen Web Studio

可视化图像生成工具（Gemini Imagen），用于业务侧快速生成头像/背景等资产。

## 目录结构

```
tools/image_gen/web/
  client/        # 前端页面 (HTML/CSS/JS)
  server/        # Node 服务端 (调用 @google/genai)
```

## 启动方式

1) 安装依赖

```bash
cd tools/image_gen/web/server
npm install
```

2) 配置密钥

```bash
cp config.example.json config.json
```

在 `config.json` 中填入 `api_key`（该文件已被 git 忽略）。
若需要代理访问（常见于国内网络），填写 `proxy_url`，例如 `http://127.0.0.1:7897`。
`default_image_config` 支持 snake_case/camelCase（服务端自动归一化）。
`output_dir` 默认为 `outputs`（相对 `tools/image_gen/web/`）。


3) 启动服务

```bash
npm run start
```

打开浏览器访问：`http://localhost:5178`

## 输出目录

生成的图片会写入 `tools/image_gen/web/outputs/`，文件名格式为 `gen_<timestamp>_<index>.<ext>`。
每次生成的提示词与参数会同步保存为 `gen_<timestamp>_meta.json`。

## 模型支持

- Imagen 系列：使用 `generateImages`（支持图片参数配置）
- Gemini 图片模型：`gemini-2.5-flash-image`、`gemini-3-pro-image-preview`（使用 `generateContent`，支持 `aspectRatio`/`imageSize`/`thinkingLevel`/`mediaResolution`）

说明：
- Gemini API 不支持 `personGeneration` 与 `outputMimeType`，当人物限制为 `DONT_ALLOW` 时，会自动追加提示词约束“不要人物”。

## 模板管理（新）

后端新增模板配置接口：`GET /api/studio/profiles`

用途：
- 模板列表（如角色头像、角色背景、自定义）
- 模板版本切换（如 `v1-imagen` / `v2-gemini-pro`）
- 锁定字段（locked fields）与可编辑字段（editable fields）

生成请求可传：
- `presetId`
- `presetVersionId`
- `config`

服务端会对锁定字段做强制覆盖，避免前端误改。

## 可选配置：studio_profiles

可在 `tools/image_gen/web/server/config.json` 里配置 `studio_profiles` 覆盖默认模板。

示例结构：

```json
{
  "studio_profiles": [
    {
      "id": "role-avatar",
      "name": "角色头像",
      "description": "头像模板",
      "defaultVersionId": "v1",
      "versions": [
        {
          "id": "v1",
          "name": "V1",
          "notes": "稳定版",
          "model": "imagen-4.0-generate-001",
          "config": {
            "number_of_images": 1,
            "aspect_ratio": "3:4",
            "person_generation": "ALLOW_ALL"
          },
          "lockedFields": ["model", "aspectRatio", "personGeneration"]
        }
      ]
    }
  ]
}
```
