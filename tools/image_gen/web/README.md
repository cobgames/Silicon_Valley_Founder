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
`default_image_config` 支持 `numberOfImages`（前端也可用 `sampleCount`，服务端会自动映射）。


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
