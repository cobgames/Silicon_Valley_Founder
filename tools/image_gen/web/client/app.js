const fallbackProfiles = [
  {
    id: "role-avatar",
    name: "角色头像",
    description: "3:4 竖版角色头像",
    defaultVersionId: "v1-imagen",
    versions: [
      {
        id: "v1-imagen",
        name: "V1 · Imagen 稳定版",
        notes: "固定核心参数，优先稳定出图。",
        model: "imagen-4.0-generate-001",
        config: {
          numberOfImages: 1,
          aspectRatio: "3:4",
          personGeneration: "ALLOW_ALL",
          safetyFilterLevel: "BLOCK_LOW_AND_ABOVE",
          outputMimeType: "image/png"
        },
        lockedFields: ["model", "aspectRatio", "personGeneration", "safetyFilterLevel"]
      }
    ]
  },
  {
    id: "role-background",
    name: "角色背景",
    description: "9:16 竖屏背景图",
    defaultVersionId: "v1-imagen",
    versions: [
      {
        id: "v1-imagen",
        name: "V1 · Imagen 背景版",
        notes: "固定 9:16，无人物。",
        model: "imagen-4.0-generate-001",
        config: {
          numberOfImages: 1,
          aspectRatio: "9:16",
          personGeneration: "DONT_ALLOW",
          safetyFilterLevel: "BLOCK_LOW_AND_ABOVE",
          outputMimeType: "image/png"
        },
        lockedFields: ["model", "aspectRatio", "personGeneration", "safetyFilterLevel"]
      }
    ]
  },
  {
    id: "custom",
    name: "自定义",
    description: "自由调参",
    defaultVersionId: "v1-free",
    versions: [
      {
        id: "v1-free",
        name: "V1 · Free",
        notes: "全部参数可编辑。",
        model: "imagen-4.0-generate-001",
        config: {
          numberOfImages: 1,
          aspectRatio: "1:1",
          personGeneration: "ALLOW_ALL",
          safetyFilterLevel: "BLOCK_LOW_AND_ABOVE",
          outputMimeType: "image/png"
        },
        lockedFields: []
      }
    ]
  }
];

const ui = {
  presetList: document.getElementById("presetList"),
  presetVersion: document.getElementById("presetVersionInput"),
  presetNotes: document.getElementById("presetNotes"),
  lockedFields: document.getElementById("lockedFields"),
  prompt: document.getElementById("promptInput"),
  model: document.getElementById("modelInput"),
  count: document.getElementById("countInput"),
  imageSize: document.getElementById("imageSizeInput"),
  thinkingLevel: document.getElementById("thinkingLevelInput"),
  aspect: document.getElementById("aspectInput"),
  mediaResolution: document.getElementById("mediaResolutionInput"),
  person: document.getElementById("personInput"),
  safety: document.getElementById("safetyInput"),
  mime: document.getElementById("mimeInput"),
  generateBtn: document.getElementById("generateBtn"),
  statusText: document.getElementById("statusText"),
  errorBox: document.getElementById("errorBox"),
  previewGrid: document.getElementById("previewGrid"),
  requestMeta: document.getElementById("requestMeta"),
  historyGrid: document.getElementById("historyGrid"),
  historyMeta: document.getElementById("historyMeta"),
  historyRefreshBtn: document.getElementById("historyRefreshBtn")
};

const fieldMap = {
  model: ui.model,
  numberOfImages: ui.count,
  imageSize: ui.imageSize,
  thinkingLevel: ui.thinkingLevel,
  aspectRatio: ui.aspect,
  mediaResolution: ui.mediaResolution,
  personGeneration: ui.person,
  safetyFilterLevel: ui.safety,
  outputMimeType: ui.mime
};

const lockLabel = {
  model: "模型",
  numberOfImages: "输出数量",
  imageSize: "输出分辨率",
  thinkingLevel: "思考等级",
  aspectRatio: "画幅比例",
  mediaResolution: "媒体分辨率",
  personGeneration: "人物生成",
  safetyFilterLevel: "安全过滤",
  outputMimeType: "输出格式"
};

const state = {
  profiles: fallbackProfiles,
  activeProfileId: fallbackProfiles[0].id,
  activeVersionId: fallbackProfiles[0].defaultVersionId
};

function normalizeProfiles(profiles) {
  if (!Array.isArray(profiles) || !profiles.length) {
    return fallbackProfiles;
  }
  const normalized = profiles
    .map((profile) => {
      const versions = Array.isArray(profile.versions)
        ? profile.versions
            .map((version) => ({
              id: String(version.id || "").trim(),
              name: String(version.name || "").trim() || "Unnamed",
              notes: String(version.notes || "").trim(),
              model: String(version.model || "imagen-4.0-generate-001").trim() || "imagen-4.0-generate-001",
              config: version.config || {},
              lockedFields: Array.isArray(version.lockedFields) ? version.lockedFields.map(String) : []
            }))
            .filter((version) => version.id)
        : [];

      if (!versions.length) {
        return null;
      }

      const fallbackVersionId = versions[0].id;
      const requestedDefaultId = String(profile.defaultVersionId || fallbackVersionId);
      const defaultVersionId = versions.some((version) => version.id === requestedDefaultId)
        ? requestedDefaultId
        : fallbackVersionId;

      return {
        id: String(profile.id || "").trim(),
        name: String(profile.name || "").trim() || "Unnamed profile",
        description: String(profile.description || "").trim(),
        defaultVersionId,
        versions
      };
    })
    .filter((profile) => profile && profile.id);

  return normalized.length ? normalized : fallbackProfiles;
}

function getActiveProfile() {
  return state.profiles.find((profile) => profile.id === state.activeProfileId) || state.profiles[0];
}

function getActiveVersion(profile = getActiveProfile()) {
  const preferredId = state.activeVersionId || profile.defaultVersionId;
  return profile.versions.find((version) => version.id === preferredId) || profile.versions[0];
}

function renderPresets() {
  ui.presetList.innerHTML = "";
  state.profiles.forEach((profile) => {
    const button = document.createElement("button");
    button.className = `preset-btn ${profile.id === state.activeProfileId ? "active" : ""}`;
    button.innerHTML = `<h4>${profile.name}</h4><p>${profile.description || ""}</p>`;
    button.addEventListener("click", () => selectProfile(profile.id));
    ui.presetList.appendChild(button);
  });
}

function renderVersionOptions(profile) {
  ui.presetVersion.innerHTML = "";
  profile.versions.forEach((version) => {
    const option = document.createElement("option");
    option.value = version.id;
    option.textContent = version.name;
    ui.presetVersion.appendChild(option);
  });
  ui.presetVersion.value = state.activeVersionId;
}

function applyConfig(config) {
  ui.count.value = config.numberOfImages || config.sampleCount || 1;
  ui.imageSize.value = config.imageSize || "1K";
  ui.thinkingLevel.value = config.thinkingLevel || "";
  ui.aspect.value = config.aspectRatio || "1:1";
  ui.mediaResolution.value = config.mediaResolution || "";
  ui.person.value = config.personGeneration || "ALLOW_ALL";
  ui.safety.value = config.safetyFilterLevel || "BLOCK_LOW_AND_ABOVE";
  ui.mime.value = config.outputMimeType || "image/png";
}

function setLockedState(version) {
  const locked = new Set(Array.isArray(version.lockedFields) ? version.lockedFields : []);
  Object.entries(fieldMap).forEach(([key, element]) => {
    if (!element) {
      return;
    }
    element.disabled = locked.has(key);
  });

  ui.lockedFields.innerHTML = "";
  if (!locked.size) {
    ui.lockedFields.innerHTML = `<span class="lock-empty">当前版本无锁定字段</span>`;
    return;
  }

  [...locked].forEach((key) => {
    const chip = document.createElement("span");
    chip.className = "lock-chip";
    chip.textContent = `锁定: ${lockLabel[key] || key}`;
    ui.lockedFields.appendChild(chip);
  });
}

function applyActiveTemplate() {
  const profile = getActiveProfile();
  const version = getActiveVersion(profile);
  state.activeVersionId = version.id;

  renderVersionOptions(profile);
  ui.presetNotes.textContent = version.notes || "—";
  ui.model.value = version.model || "imagen-4.0-generate-001";
  applyConfig(version.config || {});
  setLockedState(version);
}

function selectProfile(profileId) {
  const profile = state.profiles.find((item) => item.id === profileId);
  if (!profile) {
    return;
  }
  state.activeProfileId = profile.id;
  state.activeVersionId = profile.defaultVersionId;
  renderPresets();
  applyActiveTemplate();
}

function selectVersion(versionId) {
  const profile = getActiveProfile();
  const version = profile.versions.find((item) => item.id === versionId);
  if (!version) {
    return;
  }
  state.activeVersionId = version.id;
  applyActiveTemplate();
}

function gatherConfig() {
  return {
    numberOfImages: Number(ui.count.value || 1),
    imageSize: ui.imageSize.value,
    thinkingLevel: ui.thinkingLevel.value || undefined,
    aspectRatio: ui.aspect.value,
    mediaResolution: ui.mediaResolution.value || undefined,
    personGeneration: ui.person.value,
    safetyFilterLevel: ui.safety.value,
    outputMimeType: ui.mime.value
  };
}

function setStatus(message, isError = false) {
  ui.statusText.textContent = message;
  ui.statusText.style.color = isError ? "#b91c1c" : "";
}

function setError(details) {
  if (!details) {
    ui.errorBox.style.display = "none";
    ui.errorBox.textContent = "";
    return;
  }
  ui.errorBox.style.display = "block";
  ui.errorBox.textContent = details;
}

function renderPreview(images) {
  ui.previewGrid.innerHTML = "";
  if (!images.length) {
    ui.previewGrid.innerHTML = `<div class="preview-empty"><p>没有生成结果</p><span>请调整参数后重试</span></div>`;
    return;
  }
  images.forEach((img, index) => {
    const card = document.createElement("div");
    card.className = "preview-card";
    const dataUrl = `data:${img.mime};base64,${img.data}`;
    card.innerHTML = `
      <img src="${dataUrl}" alt="Generated ${index + 1}" />
      <div class="card-footer">
        <span>#${index + 1}</span>
        <button class="download-btn">下载</button>
      </div>
    `;
    card.querySelector(".download-btn").addEventListener("click", () => {
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = img.filename || `image_${index + 1}.png`;
      link.click();
    });
    ui.previewGrid.appendChild(card);
  });
}

function formatTimeStamp(value) {
  if (!value) {
    return "-";
  }
  try {
    return new Date(value).toLocaleString("zh-CN", { hour12: false });
  } catch {
    return String(value);
  }
}

function renderHistory(data) {
  ui.historyGrid.innerHTML = "";
  const generations = data?.generations || [];
  if (!generations.length) {
    ui.historyGrid.innerHTML = `<div class="history-empty"><p>暂无历史记录</p><span>生成过的图片会自动保存到历史</span></div>`;
    ui.historyMeta.textContent = "0 次 / 0 张";
    return;
  }

  ui.historyMeta.textContent = `${data.totalGenerations} 次 / ${data.totalImages} 张`;

  generations.forEach((group, index) => {
    const wrapper = document.createElement("div");
    wrapper.className = "history-group";
    const header = document.createElement("div");
    header.className = "history-group-header";
    header.innerHTML = `<span>批次 #${generations.length - index}</span><span>${formatTimeStamp(
      group.timestamp
    )}</span>`;
    const meta = group.meta || {};
    const config = meta.config || {};
    const metaBlock = document.createElement("div");
    metaBlock.className = "history-meta-block";
    metaBlock.innerHTML = `
      <div class="history-prompt">
        <span class="history-prompt-label">提示词</span>
        <span>${meta.prompt || "—"}</span>
      </div>
      <div class="history-tags">
        <span class="history-tag">模型: ${meta.model || "-"}</span>
        <span class="history-tag">模式: ${meta.mode || "-"}</span>
        <span class="history-tag">比例: ${config.aspectRatio || "-"}</span>
        <span class="history-tag">数量: ${config.numberOfImages || config.sampleCount || "-"}</span>
        <span class="history-tag">尺寸: ${config.imageSize || "-"}</span>
      </div>
    `;

    const grid = document.createElement("div");
    grid.className = "history-group-grid";

    (group.images || []).forEach((item, idx) => {
      const card = document.createElement("div");
      card.className = "history-card";
      card.innerHTML = `
        <img src="${item.url}" alt="History ${idx + 1}" />
        <div class="card-footer">
          <span>${item.filename}</span>
          <a class="download-link" href="${item.url}" download="${item.filename}">下载</a>
        </div>
      `;
      grid.appendChild(card);
    });

    wrapper.appendChild(header);
    wrapper.appendChild(metaBlock);
    wrapper.appendChild(grid);
    ui.historyGrid.appendChild(wrapper);
  });
}

async function loadHistory() {
  ui.historyMeta.textContent = "加载中...";
  try {
    const res = await fetch("/api/history");
    const data = await res.json();
    if (!res.ok) {
      const detail = data.detail ? `\n${data.detail}` : "";
      throw new Error(`${data.error || "加载历史失败"}${detail}`);
    }
    renderHistory(data);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    ui.historyGrid.innerHTML = `<div class="history-empty"><p>历史加载失败</p><span>${message}</span></div>`;
    ui.historyMeta.textContent = "—";
  }
}

async function loadStudioProfiles() {
  try {
    const res = await fetch("/api/studio/profiles");
    const data = await res.json();
    if (!res.ok) {
      const detail = data.detail ? `\n${data.detail}` : "";
      throw new Error(`${data.error || "加载模板失败"}${detail}`);
    }
    state.profiles = normalizeProfiles(data.profiles);
    const first = state.profiles[0];
    state.activeProfileId = first.id;
    state.activeVersionId = first.defaultVersionId;
  } catch (error) {
    console.warn("[ImageGen] load profiles failed, fallback to local presets", error);
    state.profiles = fallbackProfiles;
    state.activeProfileId = fallbackProfiles[0].id;
    state.activeVersionId = fallbackProfiles[0].defaultVersionId;
    setStatus("模板加载失败，已切换到内置模板", true);
  }

  renderPresets();
  applyActiveTemplate();
}

async function handleGenerate() {
  const prompt = ui.prompt.value.trim();
  if (!prompt) {
    setStatus("请先输入提示词", true);
    setError("prompt 不能为空。");
    return;
  }

  ui.generateBtn.disabled = true;
  setStatus("生成中，请稍候...");
  setError("");
  ui.requestMeta.textContent = "—";

  const profile = getActiveProfile();
  const version = getActiveVersion(profile);
  const payload = {
    prompt,
    presetId: profile.id,
    presetVersionId: version.id,
    model: ui.model.value.trim() || undefined,
    config: gatherConfig()
  };

  try {
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      const detail = data.detail ? `\n${data.detail}` : "";
      throw new Error(`${data.error || "生成失败"}${detail}`);
    }
    renderPreview(data.images || []);
    const meta = data.request || {};
    const preset = meta.preset;
    ui.requestMeta.textContent = preset
      ? `${preset.name} / ${preset.versionName}`
      : `${meta.model || "-"} · ${meta.config?.aspectRatio || "-"}`;
    setStatus("完成");
    loadHistory();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    setStatus("生成失败", true);
    setError(message);
  } finally {
    ui.generateBtn.disabled = false;
  }
}

ui.presetVersion.addEventListener("change", (event) => {
  selectVersion(event.target.value);
});
ui.generateBtn.addEventListener("click", handleGenerate);
ui.historyRefreshBtn.addEventListener("click", loadHistory);

loadStudioProfiles();
loadHistory();
