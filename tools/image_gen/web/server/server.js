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

const configPath = path.join(__dirname, "config.json");
const config = fs.existsSync(configPath)
  ? JSON.parse(fs.readFileSync(configPath, "utf-8"))
  : {};

const toCamelImageConfig = (rawConfig = {}) => {
  const mapped = { ...rawConfig };
  const aliases = {
    number_of_images: "numberOfImages",
    aspect_ratio: "aspectRatio",
    image_size: "imageSize",
    person_generation: "personGeneration",
    safety_filter_level: "safetyFilterLevel",
    output_mime_type: "outputMimeType",
    output_compression_quality: "outputCompressionQuality",
    negative_prompt: "negativePrompt",
    thinking_level: "thinkingLevel",
    media_resolution: "mediaResolution"
  };
  Object.entries(aliases).forEach(([fromKey, toKey]) => {
    if (mapped[fromKey] !== undefined && mapped[toKey] === undefined) {
      mapped[toKey] = mapped[fromKey];
    }
    delete mapped[fromKey];
  });
  return mapped;
};

const apiKey = process.env.GEMINI_API_KEY || config.api_key;
const defaultModel = config.model || "imagen-4.0-generate-001";
const defaultImageConfig = toCamelImageConfig(config.default_image_config || {});
const outputDir = path.resolve(rootDir, config.output_dir || "outputs");
const defaultStudioProfiles = [
  {
    id: "role-avatar",
    name: "角色头像",
    description: "3:4 头像，强调角色识别和风格一致。",
    defaultVersionId: "v1-imagen",
    versions: [
      {
        id: "v1-imagen",
        name: "V1 · Imagen 稳定版",
        notes: "推荐基线。固定 3:4 与安全等级，可调整数量/尺寸。",
        model: "imagen-4.0-generate-001",
        config: {
          numberOfImages: 1,
          aspectRatio: "3:4",
          personGeneration: "ALLOW_ALL",
          safetyFilterLevel: "BLOCK_LOW_AND_ABOVE",
          outputMimeType: "image/png"
        },
        lockedFields: ["model", "aspectRatio", "personGeneration", "safetyFilterLevel"],
        editableFields: ["numberOfImages", "imageSize", "outputMimeType"]
      },
      {
        id: "v2-gemini-pro",
        name: "V2 · Gemini Pro 语义版",
        notes: "适合复杂构图与文本渲染，固定 3:4。",
        model: "gemini-3-pro-image-preview",
        config: {
          numberOfImages: 1,
          aspectRatio: "3:4",
          imageSize: "1K",
          thinkingLevel: "HIGH",
          mediaResolution: "MEDIA_RESOLUTION_HIGH",
          personGeneration: "ALLOW_ALL",
          safetyFilterLevel: "BLOCK_LOW_AND_ABOVE",
          outputMimeType: "image/png"
        },
        lockedFields: ["model", "aspectRatio", "personGeneration", "safetyFilterLevel"],
        editableFields: ["numberOfImages", "imageSize", "thinkingLevel", "mediaResolution"]
      }
    ]
  },
  {
    id: "role-background",
    name: "角色背景",
    description: "9:16 竖屏背景，优先无人物场景。",
    defaultVersionId: "v1-imagen",
    versions: [
      {
        id: "v1-imagen",
        name: "V1 · Imagen 背景版",
        notes: "固定 9:16，无人物，适合主背景。",
        model: "imagen-4.0-generate-001",
        config: {
          numberOfImages: 1,
          aspectRatio: "9:16",
          personGeneration: "DONT_ALLOW",
          safetyFilterLevel: "BLOCK_LOW_AND_ABOVE",
          outputMimeType: "image/png"
        },
        lockedFields: ["model", "aspectRatio", "personGeneration", "safetyFilterLevel"],
        editableFields: ["numberOfImages", "imageSize", "outputMimeType"]
      },
      {
        id: "v2-gemini-pro",
        name: "V2 · Gemini Pro 背景版",
        notes: "复杂场景优先，固定 9:16 + 高思考。",
        model: "gemini-3-pro-image-preview",
        config: {
          numberOfImages: 1,
          aspectRatio: "9:16",
          imageSize: "1K",
          thinkingLevel: "HIGH",
          mediaResolution: "MEDIA_RESOLUTION_HIGH",
          personGeneration: "DONT_ALLOW",
          safetyFilterLevel: "BLOCK_LOW_AND_ABOVE",
          outputMimeType: "image/png"
        },
        lockedFields: ["model", "aspectRatio", "personGeneration", "safetyFilterLevel"],
        editableFields: ["numberOfImages", "imageSize", "thinkingLevel", "mediaResolution"]
      }
    ]
  },
  {
    id: "custom",
    name: "自定义",
    description: "自由调参，适合实验与临时需求。",
    defaultVersionId: "v1-free",
    versions: [
      {
        id: "v1-free",
        name: "V1 · Free",
        notes: "全部参数可编辑。",
        model: defaultModel,
        config: {
          numberOfImages: 1,
          aspectRatio: "1:1",
          personGeneration: "ALLOW_ALL",
          safetyFilterLevel: "BLOCK_LOW_AND_ABOVE",
          outputMimeType: "image/png"
        },
        lockedFields: [],
        editableFields: [
          "numberOfImages",
          "aspectRatio",
          "imageSize",
          "thinkingLevel",
          "mediaResolution",
          "personGeneration",
          "safetyFilterLevel",
          "outputMimeType"
        ]
      }
    ]
  }
];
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
const toStringArray = (input) => {
  if (!Array.isArray(input)) {
    return [];
  }
  return input.map((item) => String(item).trim()).filter(Boolean);
};

const normalizeStudioProfiles = (rawProfiles) => {
  const source = Array.isArray(rawProfiles) && rawProfiles.length ? rawProfiles : defaultStudioProfiles;
  return source
    .map((profile) => {
      const versions = Array.isArray(profile?.versions) ? profile.versions : [];
      const normalizedVersions = versions
        .map((version) => ({
          id: String(version?.id || "").trim(),
          name: String(version?.name || "").trim() || "Unnamed",
          notes: String(version?.notes || "").trim(),
          model: String(version?.model || defaultModel).trim() || defaultModel,
          config: toCamelImageConfig(version?.config || {}),
          lockedFields: toStringArray(version?.lockedFields),
          editableFields: toStringArray(version?.editableFields)
        }))
        .filter((version) => version.id);

      if (!normalizedVersions.length) {
        return null;
      }

      const defaultVersionId = String(profile?.defaultVersionId || normalizedVersions[0].id).trim();
      const hasDefault = normalizedVersions.some((version) => version.id === defaultVersionId);

      return {
        id: String(profile?.id || "").trim(),
        name: String(profile?.name || "").trim() || "Unnamed profile",
        description: String(profile?.description || "").trim(),
        defaultVersionId: hasDefault ? defaultVersionId : normalizedVersions[0].id,
        versions: normalizedVersions
      };
    })
    .filter((profile) => profile && profile.id);
};

const studioProfiles = normalizeStudioProfiles(config.studio_profiles);

const findStudioProfile = (presetId) => {
  if (!presetId) {
    return null;
  }
  return studioProfiles.find((profile) => profile.id === presetId) || null;
};

const findProfileVersion = (profile, versionId) => {
  if (!profile) {
    return null;
  }
  const preferredId = versionId || profile.defaultVersionId;
  const chosen = profile.versions.find((version) => version.id === preferredId);
  return chosen || profile.versions[0] || null;
};

const applyPresetConfig = ({ defaultConfig, userConfig, presetVersion }) => {
  const baseConfig = {
    ...defaultConfig,
    ...(presetVersion?.config || {})
  };
  const mergedConfig = {
    ...baseConfig,
    ...userConfig
  };

  const lockedFields = new Set(presetVersion?.lockedFields || []);
  lockedFields.forEach((field) => {
    if (presetVersion?.config?.[field] !== undefined) {
      mergedConfig[field] = presetVersion.config[field];
    }
  });

  const editableFields = new Set(presetVersion?.editableFields || []);
  if (editableFields.size > 0) {
    Object.keys(mergedConfig).forEach((key) => {
      const isDefaultKey = defaultConfig[key] !== undefined;
      const isPresetKey = presetVersion?.config?.[key] !== undefined;
      const isLocked = lockedFields.has(key);
      const isEditable = editableFields.has(key);
      if (!isLocked && !isEditable && !isDefaultKey && !isPresetKey) {
        delete mergedConfig[key];
      }
    });
  }

  return mergedConfig;
};

const resolveModelName = ({ requestModel, presetVersion }) => {
  const lockedModel = (presetVersion?.lockedFields || []).includes("model");
  if (lockedModel) {
    return presetVersion?.model || defaultModel;
  }
  return requestModel || presetVersion?.model || defaultModel;
};

app.get("/api/studio/profiles", (_req, res) => {
  return res.json({
    defaultModel,
    defaultImageConfig,
    profiles: studioProfiles
  });
});

app.post("/api/generate", async (req, res) => {
  if (!apiKey) {
    return res.status(400).json({ error: "Missing GEMINI_API_KEY in config.json or env." });
  }

  const { prompt, model, config: userConfig, presetId, presetVersionId } = req.body || {};
  if (!prompt || typeof prompt !== "string") {
    return res.status(400).json({ error: "prompt is required." });
  }

  const normalizedUserConfig = toCamelImageConfig(userConfig || {});
  const selectedProfile = findStudioProfile(presetId);
  const selectedVersion = findProfileVersion(selectedProfile, presetVersionId);

  const merged = selectedVersion
    ? applyPresetConfig({
        defaultConfig: defaultImageConfig,
        userConfig: normalizedUserConfig,
        presetVersion: selectedVersion
      })
    : { ...defaultImageConfig, ...normalizedUserConfig };

  if ("negativePrompt" in merged) {
    delete merged.negativePrompt;
  }
  const numberOfImages = clamp(Number(merged.numberOfImages || merged.sampleCount || 1), 1, 4);

  try {
    const ai = new GoogleGenAI({ apiKey });
    const modelName = resolveModelName({
      requestModel: model,
      presetVersion: selectedVersion
    });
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
        model: modelName,
        config: genConfig,
        preset: selectedVersion
          ? {
              id: selectedProfile.id,
              name: selectedProfile.name,
              versionId: selectedVersion.id,
              versionName: selectedVersion.name
            }
          : null
      }
    });
  } catch (error) {
    const message = error?.message || String(error);
    const detail = error?.stack || null;
    const cause = error?.cause ? String(error.cause) : null;
    const code = error?.code || null;
    console.error("[ImageGen] Generate request snapshot:", {
      model: resolveModelName({
        requestModel: model,
        presetVersion: selectedVersion
      }),
      promptPreview: prompt?.slice(0, 120),
      presetId,
      presetVersionId,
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
