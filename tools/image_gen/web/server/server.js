import express from "express";
import { GoogleGenAI } from "@google/genai";
import { ProxyAgent, setGlobalDispatcher } from "undici";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const clientDir = path.join(rootDir, "client");
const outputDir = path.join(rootDir, "outputs");

const configPath = path.join(__dirname, "config.json");
const config = fs.existsSync(configPath)
  ? JSON.parse(fs.readFileSync(configPath, "utf-8"))
  : {};

const apiKey = process.env.GEMINI_API_KEY || config.api_key;
const defaultModel = config.model || "imagen-4.0-generate-001";
const defaultImageConfig = config.default_image_config || {};
const proxyUrl =
  config.proxy_url ||
  process.env.HTTPS_PROXY ||
  process.env.HTTP_PROXY ||
  process.env.https_proxy ||
  process.env.http_proxy;
if (proxyUrl) {
  setGlobalDispatcher(new ProxyAgent(proxyUrl));
  console.log(`[ImageGen] Proxy enabled: ${proxyUrl}`);
}

fs.mkdirSync(outputDir, { recursive: true });

const app = express();
app.use(express.json({ limit: "2mb" }));
app.use(express.static(clientDir));
app.use("/outputs", express.static(outputDir));

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const mimeToExt = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp"
};
const geminiImageModels = new Set(["gemini-2.5-flash-image", "gemini-3-pro-image-preview"]);
const geminiAspectRatios = new Set(["1:1", "2:3", "3:2", "3:4", "4:3", "9:16", "16:9", "21:9"]);
const geminiImageSizes = new Set(["1K", "2K", "4K"]);
const geminiThinkingLevels = new Set(["MINIMAL", "LOW", "MEDIUM", "HIGH"]);
const geminiMediaResolutions = new Set([
  "MEDIA_RESOLUTION_LOW",
  "MEDIA_RESOLUTION_MEDIUM",
  "MEDIA_RESOLUTION_HIGH"
]);

const isGeminiImageModel = (modelName) => geminiImageModels.has(modelName);

const normalizeEnum = (value) => (value ? String(value).trim().toUpperCase() : "");

app.post("/api/generate", async (req, res) => {
  if (!apiKey) {
    return res.status(400).json({ error: "Missing GEMINI_API_KEY in config.json or env." });
  }

  const { prompt, model, config: userConfig } = req.body || {};
  if (!prompt || typeof prompt !== "string") {
    return res.status(400).json({ error: "prompt is required." });
  }

  const merged = { ...defaultImageConfig, ...(userConfig || {}) };
  if ("negativePrompt" in merged) {
    delete merged.negativePrompt;
  }
  const numberOfImages = clamp(Number(merged.numberOfImages || merged.sampleCount || 1), 1, 4);

  try {
    const ai = new GoogleGenAI({ apiKey });
    const modelName = model || defaultModel;
    const { sampleCount: _sampleCount, numberOfImages: _number, ...restParams } = merged;
    const genConfig = {
      numberOfImages,
      ...restParams
    };
    const stamp = Date.now();

    let images = [];
    if (isGeminiImageModel(modelName)) {
      const thinkingLevel = normalizeEnum(restParams.thinkingLevel);
      const mediaResolution = normalizeEnum(restParams.mediaResolution);
      const geminiImageConfig = {};
      if (restParams.aspectRatio && geminiAspectRatios.has(restParams.aspectRatio)) {
        geminiImageConfig.aspectRatio = restParams.aspectRatio;
      }
      if (restParams.imageSize && geminiImageSizes.has(restParams.imageSize)) {
        geminiImageConfig.imageSize = restParams.imageSize;
      }
      const contentConfig = {
        responseModalities: ["IMAGE"]
      };
      if (thinkingLevel && geminiThinkingLevels.has(thinkingLevel)) {
        contentConfig.thinkingConfig = {
          thinkingLevel
        };
      }
      if (mediaResolution && geminiMediaResolutions.has(mediaResolution)) {
        contentConfig.mediaResolution = mediaResolution;
      }
      if (Object.keys(geminiImageConfig).length) {
        contentConfig.imageConfig = geminiImageConfig;
      }
      let effectivePrompt = prompt;
      if (restParams.personGeneration === "DONT_ALLOW" || restParams.personGeneration === "ALLOW_NONE") {
        effectivePrompt = `${prompt}\n\nNo people or characters.`;
      }
      const response = await ai.models.generateContent({
        model: modelName,
        contents: [{ role: "user", parts: [{ text: effectivePrompt }] }],
        config: contentConfig
      });
      const parts = response?.candidates?.[0]?.content?.parts || [];
      images = parts
        .map((part, index) => {
          const dataField = part?.inlineData?.data || null;
          if (!dataField) {
            return null;
          }
          const outputMimeType = part.inlineData?.mimeType || "image/png";
          const ext = mimeToExt[outputMimeType] || "png";
          const filename = `gen_${stamp}_${index + 1}.${ext}`;
          const filePath = path.join(outputDir, filename);
          fs.writeFileSync(filePath, Buffer.from(dataField, "base64"));
          return {
            mime: outputMimeType,
            data: dataField,
            filename,
            savedTo: path.relative(rootDir, filePath)
          };
        })
        .filter(Boolean);
      genConfig.aspectRatio = geminiImageConfig.aspectRatio || genConfig.aspectRatio;
      genConfig.imageSize = geminiImageConfig.imageSize || genConfig.imageSize;
      genConfig.thinkingLevel = thinkingLevel || genConfig.thinkingLevel;
      genConfig.mediaResolution = mediaResolution || genConfig.mediaResolution;
    } else {
      const imagenConfig = { ...genConfig };
      delete imagenConfig.thinkingLevel;
      delete imagenConfig.mediaResolution;
      delete imagenConfig.imageSize;
      const response = await ai.models.generateImages({
        model: modelName,
        prompt,
        config: imagenConfig
      });

      const outputMimeType = restParams.outputMimeType || "image/png";
      const ext = mimeToExt[outputMimeType] || "png";

      images = (response?.generatedImages || [])
        .map((item, index) => {
          const dataField = item?.image?.imageBytes || item?.imageBytes || null;
          if (!dataField) {
            return null;
          }
          const filename = `gen_${stamp}_${index + 1}.${ext}`;
          const filePath = path.join(outputDir, filename);
          fs.writeFileSync(filePath, Buffer.from(dataField, "base64"));
          return {
            mime: outputMimeType,
            data: dataField,
            filename,
            savedTo: path.relative(rootDir, filePath)
          };
        })
        .filter(Boolean);
    }

    const meta = {
      timestamp: stamp,
      createdAt: new Date(stamp).toISOString(),
      prompt,
      model: modelName,
      mode: isGeminiImageModel(modelName) ? "gemini-native" : "imagen",
      config: genConfig,
      images: images.map((item) => ({
        filename: item.filename,
        url: `/outputs/${item.filename}`
      }))
    };
    const metaPath = path.join(outputDir, `gen_${stamp}_meta.json`);
    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2));

    return res.json({
      images,
      request: {
        model: model || defaultModel,
        config: genConfig
      }
    });
  } catch (error) {
    const message = error?.message || String(error);
    const detail = error?.stack || null;
    const cause = error?.cause ? String(error.cause) : null;
    const code = error?.code || null;
    console.error("[ImageGen] Generate request snapshot:", {
      model: model || defaultModel,
      promptPreview: prompt?.slice(0, 120),
      config: { ...defaultImageConfig, ...(userConfig || {}) }
    });
    console.error("[ImageGen] Generate error:", {
      message,
      code,
      cause,
      stack: detail
    });
    return res.status(500).json({ error: message, detail, cause, code });
  }
});

app.get("/api/history", (_req, res) => {
  try {
    const entries = fs.readdirSync(outputDir);
    const groups = new Map();
    const metas = new Map();
    const filePattern = /^gen_(\d+)_(\d+)\.(png|jpg|jpeg|webp)$/i;
    const metaPattern = /^gen_(\d+)_meta\.json$/i;

    entries.forEach((file) => {
      const metaMatch = file.match(metaPattern);
      if (metaMatch) {
        const stamp = Number(metaMatch[1]);
        try {
          const metaPath = path.join(outputDir, file);
          const meta = JSON.parse(fs.readFileSync(metaPath, "utf-8"));
          metas.set(stamp, meta);
        } catch (readError) {
          console.warn("[ImageGen] Failed to read meta:", file, readError?.message || readError);
        }
        return;
      }
      const match = file.match(filePattern);
      if (!match) {
        return;
      }
      const stamp = Number(match[1]);
      if (!groups.has(stamp)) {
        groups.set(stamp, {
          timestamp: stamp,
          iso: new Date(stamp).toISOString(),
          images: []
        });
      }
      groups.get(stamp).images.push({
        filename: file,
        url: `/outputs/${file}`
      });
    });

    const generations = Array.from(groups.values())
      .map((group) => ({
        ...group,
        meta: metas.get(group.timestamp) || null
      }))
      .sort((a, b) => b.timestamp - a.timestamp);
    const totalImages = generations.reduce((sum, group) => sum + group.images.length, 0);

    return res.json({
      totalGenerations: generations.length,
      totalImages,
      generations
    });
  } catch (error) {
    const message = error?.message || String(error);
    const detail = error?.stack || null;
    console.error("[ImageGen] History error:", { message, detail });
    return res.status(500).json({ error: message, detail });
  }
});

app.get(/.*/, (_req, res) => {
  res.sendFile(path.join(clientDir, "index.html"));
});

const port = process.env.PORT || 5178;
const host = process.env.HOST || config.host || "0.0.0.0";
app.listen(port, host, () => {
  console.log(`ImageGen Web Studio running at http://localhost:${port}`);
  if (host === "0.0.0.0") {
    console.log(`ImageGen Web Studio bound on 0.0.0.0:${port} (LAN accessible).`);
  }
});
