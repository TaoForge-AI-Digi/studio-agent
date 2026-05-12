const fs = require("fs");
const path = require("path");

const WORKSPACE_ROOT = path.resolve(__dirname, "..", "..");
const APP_ROOT = path.join(WORKSPACE_ROOT, "app");
const INPUTS_ROOT = path.join(WORKSPACE_ROOT, "inputs");
const LOCAL_SCHEMA_ROOT = path.join(INPUTS_ROOT, "schema");
const GENERATED_ROOT = path.join(WORKSPACE_ROOT, "generated");
const CONFIG_PATH = path.join(APP_ROOT, "config", "llm.json");
const DEFAULT_TIMEOUT_MS = Number(process.env.LLM_TIMEOUT_MS || 60000);

function readConfigFile() {
  if (!fs.existsSync(CONFIG_PATH)) {
    return null;
  }

  const raw = fs.readFileSync(CONFIG_PATH, "utf8").replace(/^\uFEFF/, "");
  return JSON.parse(raw);
}

function writeConfigFile(fileConfig) {
  fs.writeFileSync(CONFIG_PATH, `${JSON.stringify(fileConfig, null, 2)}\n`, "utf8");
}

function pickNonEmptyString(...values) {
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return "";
}

function loadConfig() {
  const fileConfig = readConfigFile();
  const configuredSchemaRoot =
    process.env.SCHEMA_ROOT ||
    (fileConfig && fileConfig.schemaRoot) ||
    LOCAL_SCHEMA_ROOT;

  const activeProvider =
    process.env.LLM_ACTIVE_PROVIDER ||
    (fileConfig && fileConfig.activeProvider) ||
    "deepseek";

  const fileProviders = (fileConfig && fileConfig.providers) || {};
  const providers = {};

  for (const [name, provider] of Object.entries(fileProviders)) {
    const envModel = process.env[`LLM_${name.toUpperCase()}_MODEL`] || "";
    const envAnalysisModel = process.env[`LLM_${name.toUpperCase()}_ANALYSIS_MODEL`] || "";
    const envBlueprintModel = process.env[`LLM_${name.toUpperCase()}_BLUEPRINT_MODEL`] || "";
    const envGenerationModel = process.env[`LLM_${name.toUpperCase()}_GENERATION_MODEL`] || "";
    const providerModels = Array.isArray(provider.models)
      ? provider.models.filter((item) => typeof item === "string" && item.trim().length > 0)
      : [];
    const activeModel = envModel || provider.model || providerModels[0] || "";
    const analysisModel = envAnalysisModel || provider.analysisModel || activeModel;
    const blueprintModel = envBlueprintModel || provider.blueprintModel || activeModel;
    const generationModel = envGenerationModel || provider.generationModel || activeModel;

    providers[name] = {
      type: provider.type || "openai-compatible",
      baseUrl:
        process.env[`LLM_${name.toUpperCase()}_BASE_URL`] || provider.baseUrl || "",
      apiKey:
        process.env[`LLM_${name.toUpperCase()}_API_KEY`] || provider.apiKey || "",
      timeoutMs:
        Number(process.env[`LLM_${name.toUpperCase()}_TIMEOUT_MS`]) ||
        Number(provider.timeoutMs) ||
        DEFAULT_TIMEOUT_MS,
      models: providerModels.length > 0
        ? providerModels
        : (activeModel ? [activeModel] : []),
      model: activeModel,
      analysisModel,
      blueprintModel,
      generationModel
    };
  }

  return {
    workspaceRoot: WORKSPACE_ROOT,
    appRoot: APP_ROOT,
    inputsRoot: INPUTS_ROOT,
    schemaRoot: configuredSchemaRoot,
    generatedRoot: GENERATED_ROOT,
    activeProvider,
    providers,
    port: Number(process.env.PORT || 3000)
  };
}

function setActiveProvider(providerName) {
  const fileConfig = readConfigFile() || {
    activeProvider: providerName,
    providers: {}
  };

  fileConfig.activeProvider = providerName;
  writeConfigFile(fileConfig);
}

function updateProviderConfig(providerName, nextProviderConfig) {
  const fileConfig = readConfigFile() || {
    activeProvider: providerName,
    providers: {}
  };

  const previous = fileConfig.providers[providerName] || {};
  const nextModels =
    Array.isArray(nextProviderConfig.models) && nextProviderConfig.models.length > 0
      ? nextProviderConfig.models
      : (Array.isArray(previous.models) ? previous.models : []);
  const nextModel = pickNonEmptyString(
    nextProviderConfig.model,
    nextModels[0],
    previous.model
  );

  fileConfig.providers[providerName] = {
    type: nextProviderConfig.type || previous.type || "openai-compatible",
    baseUrl: pickNonEmptyString(nextProviderConfig.baseUrl, previous.baseUrl),
    apiKey:
      typeof nextProviderConfig.apiKey === "string" && nextProviderConfig.apiKey.length > 0
        ? nextProviderConfig.apiKey
        : (previous.apiKey || ""),
    timeoutMs:
      Number(nextProviderConfig.timeoutMs) ||
      Number(previous.timeoutMs) ||
      DEFAULT_TIMEOUT_MS,
    models:
      nextModels,
    model: nextModel,
    analysisModel:
      pickNonEmptyString(nextProviderConfig.analysisModel, previous.analysisModel, nextModel),
    blueprintModel:
      pickNonEmptyString(nextProviderConfig.blueprintModel, previous.blueprintModel, nextModel),
    generationModel:
      pickNonEmptyString(nextProviderConfig.generationModel, previous.generationModel, nextModel)
  };

  writeConfigFile(fileConfig);
}

module.exports = {
  loadConfig,
  setActiveProvider,
  updateProviderConfig
};
