const presets = [
  {
    id: "role-avatar",
    name: "角色头像",
    description: "3:4 竖版角色头像",
    config: {
      sampleCount: 1,
      aspectRatio: "3:4",
      personGeneration: "ALLOW_ALL",
      safetyFilterLevel: "BLOCK_LOW_AND_ABOVE",
      outputMimeType: "image/png"
    }
  },
  {
    id: "role-background",
    name: "角色背景",
    description: "9:16 场景背景图",
    config: {
      sampleCount: 1,
      aspectRatio: "9:16",
      personGeneration: "ALLOW_ALL",
      safetyFilterLevel: "BLOCK_LOW_AND_ABOVE",
      outputMimeType: "image/png"
    }
  },
  {
    id: "custom",
    name: "自定义",
    description: "自由调参生成",
    config: {
      sampleCount: 1,
      aspectRatio: "1:1",
      personGeneration: "ALLOW_ALL",
      safetyFilterLevel: "BLOCK_LOW_AND_ABOVE",
      outputMimeType: "image/png"
    }
  }
];

const ui = {
  presetList: document.getElementById("presetList"),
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

let activePreset = presets[0];

function renderPresets() {
  ui.presetList.innerHTML = "";
  presets.forEach((preset) => {
    const button = document.createElement("button");
    button.className = `preset-btn ${preset.id === activePreset.id ? "active" : ""}`;
    button.innerHTML = `<h4>${preset.name}</h4><p>${preset.description}</p>`;
    button.addEventListener("click", () => selectPreset(preset));
    ui.presetList.appendChild(button);
  });
}

function selectPreset(preset) {
  activePreset = preset;
  applyConfig(preset.config);
  renderPresets();
}

function applyConfig(config) {
  ui.count.value = config.sampleCount || config.numberOfImages || 1;
  ui.imageSize.value = config.imageSize || "1K";
  ui.thinkingLevel.value = config.thinkingLevel || "";
  ui.aspect.value = config.aspectRatio || "1:1";
  ui.mediaResolution.value = config.mediaResolution || "";
  ui.person.value = config.personGeneration || "ALLOW_ALL";
  ui.safety.value = config.safetyFilterLevel || "BLOCK_LOW_AND_ABOVE";
  ui.mime.value = config.outputMimeType || "image/png";
}

function gatherConfig() {
  return {
    sampleCount: Number(ui.count.value || 1),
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
      link.download = `image_${index + 1}.png`;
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
        <span class="history-tag">思考: ${config.thinkingLevel || "-"}</span>
        <span class="history-tag">媒体: ${config.mediaResolution || "-"}</span>
        <span class="history-tag">人物: ${config.personGeneration || "-"}</span>
        <span class="history-tag">安全: ${config.safetyFilterLevel || "-"}</span>
        <span class="history-tag">格式: ${config.outputMimeType || "-"}</span>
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

  const payload = {
    prompt,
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
    ui.requestMeta.textContent = `${meta.model || "-"} · ${meta.config?.aspectRatio || "-"}`;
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

ui.generateBtn.addEventListener("click", handleGenerate);
ui.historyRefreshBtn.addEventListener("click", loadHistory);

renderPresets();
applyConfig(activePreset.config);
loadHistory();
