let providersState = null;

const providerHintEl = document.getElementById("providerHint");
const providerSelectEl = document.getElementById("providerSelect");
const providerBaseUrlEl = document.getElementById("providerBaseUrl");
const providerModelEl = document.getElementById("providerModel");
const providerAnalysisModelEl = document.getElementById("providerAnalysisModel");
const providerBlueprintModelEl = document.getElementById("providerBlueprintModel");
const providerGenerationModelEl = document.getElementById("providerGenerationModel");
const providerModelSelectEl = document.getElementById("providerModelSelect");
const providerModelsEl = document.getElementById("providerModels");
const providerTypeEl = document.getElementById("providerType");
const providerTimeoutMsEl = document.getElementById("providerTimeoutMs");
const providerApiKeyEl = document.getElementById("providerApiKey");

function parseModelList(text) {
  return text
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function getSelectedProvider() {
  if (!providersState) {
    return null;
  }
  return providersState.providers.find((item) => item.name === providerSelectEl.value) || null;
}

function renderModelOptions(provider) {
  providerModelSelectEl.innerHTML = "";
  const models = Array.isArray(provider.models) ? provider.models : [];

  for (const model of models) {
    const option = document.createElement("option");
    option.value = model;
    option.textContent = model;
    option.selected = model === provider.model;
    providerModelSelectEl.appendChild(option);
  }

  const customOption = document.createElement("option");
  customOption.value = "__custom__";
  customOption.textContent = "自定义输入";
  customOption.selected = models.length === 0 || !models.includes(provider.model);
  providerModelSelectEl.appendChild(customOption);
}

function fillProviderForm(provider) {
  providerBaseUrlEl.value = provider.baseUrl || "";
  providerModelEl.value = provider.model || "";
  providerAnalysisModelEl.value = provider.analysisModel || provider.model || "";
  providerBlueprintModelEl.value = provider.blueprintModel || provider.model || "";
  providerGenerationModelEl.value = provider.generationModel || provider.model || "";
  providerTypeEl.value = provider.type || "openai-compatible";
  providerTimeoutMsEl.value = provider.timeoutMs || 60000;
  providerModelsEl.value = Array.isArray(provider.models) ? provider.models.join("\n") : "";
  providerApiKeyEl.value = "";
  renderModelOptions(provider);
}

function renderProviders(data) {
  providersState = data;
  providerSelectEl.innerHTML = "";

  for (const provider of data.providers) {
    const option = document.createElement("option");
    option.value = provider.name;
    option.textContent = `${provider.name} | ${provider.model || "未配置 model"}${provider.configured ? "" : " | 未完整配置"}`;
    option.selected = provider.active;
    providerSelectEl.appendChild(option);
  }

  const activeProvider = data.providers.find((item) => item.active);
  if (activeProvider) {
    providerHintEl.textContent =
      `当前 Provider: ${activeProvider.name}\n` +
      `当前模型: ${activeProvider.model || "未配置"}\n` +
      `分析模型: ${activeProvider.analysisModel || activeProvider.model || "未配置"}\n` +
      `蓝图模型: ${activeProvider.blueprintModel || activeProvider.model || "未配置"}\n` +
      `项目生成模型: ${activeProvider.generationModel || activeProvider.model || "未配置"}\n` +
      `可选模型数: ${(activeProvider.models || []).length}\n` +
      `超时: ${activeProvider.timeoutMs || 60000}ms\n` +
      `接口: ${activeProvider.baseUrl || "未配置"}\n` +
      `Key: ${activeProvider.apiKeyPreview || "未保存或不展示"}`;
    fillProviderForm(activeProvider);
  }
}

function getProviderFormPayload() {
  const models = parseModelList(providerModelsEl.value);
  const model = providerModelEl.value.trim() || models[0] || "";

  return {
    providerName: providerSelectEl.value,
    type: providerTypeEl.value.trim(),
    baseUrl: providerBaseUrlEl.value.trim(),
    timeoutMs: Number(providerTimeoutMsEl.value) || 60000,
    models,
    model,
    analysisModel: providerAnalysisModelEl.value.trim(),
    blueprintModel: providerBlueprintModelEl.value.trim(),
    generationModel: providerGenerationModelEl.value.trim(),
    apiKey: providerApiKeyEl.value.trim()
  };
}

async function postJson(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });
  return response.json();
}

async function loadProviders() {
  const response = await fetch("/api/providers");
  const data = await response.json();

  if (data.error) {
    providerHintEl.textContent = `读取 provider 失败: ${data.error}`;
    return;
  }

  renderProviders(data);
}

async function switchProvider() {
  const providerName = providerSelectEl.value;
  const data = await postJson("/api/providers/activate", { providerName });

  if (data.error) {
    providerHintEl.textContent = `切换 provider 失败: ${data.error}`;
    return;
  }

  renderProviders(data);
  providerHintEl.textContent = `已切换到 ${data.activeProvider}\n\n${providerHintEl.textContent}`;
}

async function saveProvider() {
  const payload = getProviderFormPayload();
  const data = await postJson("/api/providers/save", payload);

  if (data.error) {
    providerHintEl.textContent = `保存 provider 配置失败: ${data.error}`;
    return;
  }

  renderProviders(data);
  providerHintEl.textContent = `Provider 配置已保存: ${payload.providerName} / ${payload.model}\n\n${providerHintEl.textContent}`;
}

async function testProvider() {
  const payload = getProviderFormPayload();
  const data = await postJson("/api/providers/test", payload);

  if (data.error) {
    providerHintEl.textContent = `连通测试失败: ${data.error}`;
    return;
  }

  providerHintEl.textContent = `连通测试成功: ${payload.providerName} / ${payload.model}\n模型回复: ${data.reply}`;
}

providerSelectEl.addEventListener("change", () => {
  const provider = getSelectedProvider();
  if (provider) {
    fillProviderForm(provider);
    providerHintEl.textContent =
      `当前 Provider: ${provider.name}\n` +
      `当前模型: ${provider.model || "未配置"}\n` +
      `分析模型: ${provider.analysisModel || provider.model || "未配置"}\n` +
      `蓝图模型: ${provider.blueprintModel || provider.model || "未配置"}\n` +
      `项目生成模型: ${provider.generationModel || provider.model || "未配置"}\n` +
      `可选模型数: ${(provider.models || []).length}\n` +
      `超时: ${provider.timeoutMs || 60000}ms\n` +
      `接口: ${provider.baseUrl || "未配置"}\n` +
      `Key: ${provider.apiKeyPreview || "未保存或不展示"}`;
  }
});

providerModelSelectEl.addEventListener("change", () => {
  if (providerModelSelectEl.value !== "__custom__") {
    providerModelEl.value = providerModelSelectEl.value;
  }
});

providerModelsEl.addEventListener("input", () => {
  const provider = getSelectedProvider() || {};
  provider.models = parseModelList(providerModelsEl.value);
  provider.model = providerModelEl.value.trim() || provider.models[0] || "";
  renderModelOptions(provider);
});

document.getElementById("providerSwitchButton").addEventListener("click", switchProvider);
document.getElementById("providerSaveButton").addEventListener("click", saveProvider);
document.getElementById("providerTestButton").addEventListener("click", testProvider);
document.getElementById("backButton").addEventListener("click", () => {
  window.location.href = "/";
});

loadProviders();
