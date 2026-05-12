const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");
const { execFile } = require("child_process");

const { loadConfig, setActiveProvider, updateProviderConfig } = require("./config");
const { loadRegistries } = require("./core/registries");
const {
  createSession,
  deleteSession,
  getSession,
  getSessionSnapshot,
  initSessionStore,
  listSessions,
  renameSession,
  updateSession
} = require("./core/session-store");
const { handleChatTurn, buildBlueprint, buildProjectFiles } = require("./core/orchestrator");
const { loadSchemaHints } = require("./core/schema-catalog");
const { writeBlueprint, writeGeneratedProject } = require("./core/project-writer");
const { testProviderConnection } = require("./llm/client");

const config = loadConfig();
const registries = loadRegistries(config.schemaRoot);
initSessionStore(config.generatedRoot);

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload, null, 2));
}

function sendFile(res, filePath, contentType) {
  if (!fs.existsSync(filePath)) {
    sendJson(res, 404, { error: "Not found" });
    return;
  }

  res.writeHead(200, { "Content-Type": contentType });
  fs.createReadStream(filePath).pipe(res);
}

function sendDownload(res, filePath, downloadName, contentType) {
  if (!fs.existsSync(filePath)) {
    sendJson(res, 404, { error: "Not found" });
    return;
  }

  res.writeHead(200, {
    "Content-Type": contentType,
    "Content-Disposition": `attachment; filename="${encodeURIComponent(downloadName)}"`
  });
  fs.createReadStream(filePath).pipe(res);
}

function readRequestJson(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function getActiveProvider() {
  return config.providers[config.activeProvider];
}

function pickNonEmptyString(...values) {
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return "";
}

function getProviderSummaries() {
  return Object.entries(config.providers).map(([name, provider]) => ({
    name,
    type: provider.type,
    model: provider.model,
    analysisModel: provider.analysisModel || provider.model,
    blueprintModel: provider.blueprintModel || provider.model,
    generationModel: provider.generationModel || provider.model,
    models: Array.isArray(provider.models) ? provider.models : [],
    baseUrl: provider.baseUrl,
    timeoutMs: provider.timeoutMs,
    apiKeyPreview: provider.apiKey ? `${provider.apiKey.slice(0, 4)}...` : "",
    configured: Boolean(provider.baseUrl && provider.apiKey && provider.model),
    active: name === config.activeProvider
  }));
}

function zipDirectory(sourceDir) {
  return new Promise((resolve, reject) => {
    const zipPath = path.join(os.tmpdir(), `chatserver-${crypto.randomUUID()}.zip`);
    const powershell = "powershell";
    const command = `Compress-Archive -Path '${sourceDir}\\*' -DestinationPath '${zipPath}' -Force`;

    execFile(powershell, ["-NoProfile", "-Command", command], (error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(zipPath);
    });
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const requestUrl = new URL(req.url, `http://127.0.0.1:${config.port}`);

    if (req.method === "GET" && requestUrl.pathname === "/") {
      sendFile(res, path.join(config.appRoot, "public", "index.html"), "text/html; charset=utf-8");
      return;
    }

    if (req.method === "GET" && requestUrl.pathname === "/app.js") {
      sendFile(res, path.join(config.appRoot, "public", "app.js"), "application/javascript; charset=utf-8");
      return;
    }

    if (req.method === "GET" && requestUrl.pathname === "/settings") {
      sendFile(res, path.join(config.appRoot, "public", "settings.html"), "text/html; charset=utf-8");
      return;
    }

    if (req.method === "GET" && requestUrl.pathname === "/settings.js") {
      sendFile(res, path.join(config.appRoot, "public", "settings.js"), "application/javascript; charset=utf-8");
      return;
    }

    if (req.method === "GET" && requestUrl.pathname === "/api/config") {
      sendJson(res, 200, {
        activeProvider: config.activeProvider,
        activeModel: getActiveProvider() ? getActiveProvider().model : "",
        providerConfigured: Boolean(
          getActiveProvider() &&
          getActiveProvider().baseUrl &&
          getActiveProvider().apiKey &&
          getActiveProvider().model
        ),
        availableProviders: Object.keys(config.providers)
      });
      return;
    }

    if (req.method === "GET" && requestUrl.pathname === "/api/providers") {
      sendJson(res, 200, {
        activeProvider: config.activeProvider,
        providers: getProviderSummaries()
      });
      return;
    }

    if (req.method === "GET" && requestUrl.pathname === "/api/sessions") {
      sendJson(res, 200, {
        sessions: listSessions()
      });
      return;
    }

    if (req.method === "POST" && requestUrl.pathname === "/api/sessions") {
      const session = createSession();
      sendJson(res, 200, {
        session: getSessionSnapshot(session.id),
        sessions: listSessions()
      });
      return;
    }

    if (req.method === "GET" && requestUrl.pathname.startsWith("/api/sessions/")) {
      const sessionId = decodeURIComponent(requestUrl.pathname.replace("/api/sessions/", ""));
      const snapshot = getSessionSnapshot(sessionId);

      if (!snapshot) {
        sendJson(res, 404, { error: "Session not found." });
        return;
      }

      sendJson(res, 200, {
        session: snapshot
      });
      return;
    }

    if (req.method === "DELETE" && requestUrl.pathname.startsWith("/api/sessions/")) {
      const sessionId = decodeURIComponent(requestUrl.pathname.replace("/api/sessions/", ""));
      const removed = deleteSession(sessionId);

      if (!removed) {
        sendJson(res, 404, { error: "Session not found." });
        return;
      }

      sendJson(res, 200, {
        ok: true,
        sessions: listSessions()
      });
      return;
    }

    if (req.method === "POST" && requestUrl.pathname === "/api/sessions/rename") {
      const body = await readRequestJson(req);
      const session = renameSession(body.sessionId, body.customTitle);

      if (!session) {
        sendJson(res, 404, { error: "Session not found." });
        return;
      }

      sendJson(res, 200, {
        session: getSessionSnapshot(session.id),
        sessions: listSessions()
      });
      return;
    }

    if (req.method === "POST" && requestUrl.pathname === "/api/providers/activate") {
      const body = await readRequestJson(req);
      const providerName = body.providerName;

      if (!providerName || !config.providers[providerName]) {
        sendJson(res, 400, { error: "Unknown provider." });
        return;
      }

      config.activeProvider = providerName;
      setActiveProvider(providerName);

      sendJson(res, 200, {
        activeProvider: config.activeProvider,
        providerConfigured: Boolean(
          getActiveProvider() &&
          getActiveProvider().baseUrl &&
          getActiveProvider().apiKey &&
          getActiveProvider().model
        ),
        providers: getProviderSummaries()
      });
      return;
    }

    if (req.method === "POST" && requestUrl.pathname === "/api/providers/save") {
      const body = await readRequestJson(req);
      const providerName = body.providerName;

      if (!providerName || !config.providers[providerName]) {
        sendJson(res, 400, { error: "Unknown provider." });
        return;
      }

      updateProviderConfig(providerName, {
        type: body.type || config.providers[providerName].type,
        baseUrl:
          typeof body.baseUrl === "string"
            ? body.baseUrl
            : config.providers[providerName].baseUrl,
        apiKey: body.apiKey,
        timeoutMs: body.timeoutMs || config.providers[providerName].timeoutMs,
        models: Array.isArray(body.models) ? body.models : config.providers[providerName].models,
        model:
          typeof body.model === "string"
            ? body.model
            : config.providers[providerName].model,
        analysisModel:
          typeof body.analysisModel === "string"
            ? body.analysisModel
            : config.providers[providerName].analysisModel,
        blueprintModel:
          typeof body.blueprintModel === "string"
            ? body.blueprintModel
            : config.providers[providerName].blueprintModel,
        generationModel:
          typeof body.generationModel === "string"
            ? body.generationModel
            : config.providers[providerName].generationModel
      });

      const nextModels =
        Array.isArray(body.models) && body.models.length > 0
          ? body.models
          : config.providers[providerName].models;
      const nextModel = pickNonEmptyString(body.model, config.providers[providerName].model, nextModels[0]);

      config.providers[providerName] = {
        type: body.type || config.providers[providerName].type,
        baseUrl:
          pickNonEmptyString(body.baseUrl, config.providers[providerName].baseUrl),
        apiKey:
          typeof body.apiKey === "string" && body.apiKey.length > 0
            ? body.apiKey
            : config.providers[providerName].apiKey,
        timeoutMs:
          Number(body.timeoutMs) ||
          Number(config.providers[providerName].timeoutMs) ||
          60000,
        models:
          nextModels,
        model: nextModel,
        analysisModel:
          pickNonEmptyString(body.analysisModel, config.providers[providerName].analysisModel, nextModel),
        blueprintModel:
          pickNonEmptyString(body.blueprintModel, config.providers[providerName].blueprintModel, nextModel),
        generationModel:
          pickNonEmptyString(body.generationModel, config.providers[providerName].generationModel, nextModel)
      };

      if (!config.providers[providerName].model && config.providers[providerName].models.length > 0) {
        config.providers[providerName].model = config.providers[providerName].models[0];
      }

      sendJson(res, 200, {
        activeProvider: config.activeProvider,
        providers: getProviderSummaries()
      });
      return;
    }

    if (req.method === "POST" && requestUrl.pathname === "/api/providers/test") {
      const body = await readRequestJson(req);
      const providerName = body.providerName;

      if (!providerName || !config.providers[providerName]) {
        sendJson(res, 400, { error: "Unknown provider." });
        return;
      }

      const provider = {
        ...config.providers[providerName],
        type: body.type || config.providers[providerName].type,
        baseUrl:
          typeof body.baseUrl === "string"
            ? body.baseUrl
            : config.providers[providerName].baseUrl,
        apiKey:
          typeof body.apiKey === "string" && body.apiKey.length > 0
            ? body.apiKey
            : config.providers[providerName].apiKey,
        timeoutMs:
          Number(body.timeoutMs) ||
          Number(config.providers[providerName].timeoutMs) ||
          60000,
        models:
          Array.isArray(body.models) && body.models.length > 0
            ? body.models
            : config.providers[providerName].models,
        model:
          typeof body.model === "string"
            ? body.model
            : config.providers[providerName].model
      };

      const result = await testProviderConnection(provider);
      sendJson(res, 200, {
        providerName,
        ok: result.ok,
        reply: result.reply
      });
      return;
    }

    if (req.method === "POST" && requestUrl.pathname === "/api/chat") {
      const body = await readRequestJson(req);
      const session = getSession(body.sessionId);

      const result = await handleChatTurn({
        provider: getActiveProvider(),
        registries,
        session,
        message: body.message || ""
      });

      updateSession(session);
      sendJson(res, 200, {
        sessionId: session.id,
        messages: session.messages,
        reply: result.reply,
        draft: result.draft,
        preBlueprintSummary: result.preBlueprintSummary,
        readyForBlueprint: result.readyForBlueprint,
        blueprint: session.blueprint,
        sessions: listSessions()
      });
      return;
    }

    if (req.method === "POST" && requestUrl.pathname === "/api/blueprint") {
      const body = await readRequestJson(req);
      const session = getSession(body.sessionId);
      const blueprint = await buildBlueprint({
        provider: getActiveProvider(),
        session
      });
      const output = writeBlueprint(config.generatedRoot, session, blueprint);
      session.blueprintPath = output.blueprintPath;
      updateSession(session);
      sendJson(res, 200, {
        sessionId: session.id,
        messages: session.messages,
        blueprint,
        blueprintPath: session.blueprintPath,
        sessions: listSessions()
      });
      return;
    }

    if (req.method === "POST" && requestUrl.pathname === "/api/generate") {
      const body = await readRequestJson(req);
      const session = getSession(body.sessionId);

      const maxAttempts = 4;
      const schemaHints = loadSchemaHints(config.schemaRoot);
      let generatedProject = null;
      let output = null;
      let lastError = null;
      let attempt = 0;

      for (attempt = 1; attempt <= maxAttempts; attempt += 1) {
        generatedProject = await buildProjectFiles({
          provider: getActiveProvider(),
          session,
          schemaHints,
          validationError: lastError ? lastError.message : "",
          previousAttempt: generatedProject
        });

        try {
          output = writeGeneratedProject(config.generatedRoot, generatedProject, {
            validFlowNodeIds: registries.flowNodes,
            flowNodeSchemas: registries.flowNodeSchemas
          });
          lastError = null;
          break;
        } catch (error) {
          lastError = error;
        }
      }

      if (lastError) {
        sendJson(res, 400, {
          error: `项目生成失败，已自动重试 ${maxAttempts} 次：${lastError.message}`,
          attempts: maxAttempts
        });
        return;
      }

      session.generatedProjectPath = output.projectRoot;
      updateSession(session);

      sendJson(res, 200, {
        sessionId: session.id,
        messages: session.messages,
        projectRoot: output.projectRoot,
        generatedProject,
        attempts: attempt,
        sessions: listSessions()
      });
      return;
    }

    if (req.method === "GET" && requestUrl.pathname === "/api/download/blueprint") {
      const sessionId = requestUrl.searchParams.get("sessionId");
      const session = getSessionSnapshot(sessionId);

      if (!session || !session.blueprintPath) {
        sendJson(res, 404, { error: "Blueprint not found for session." });
        return;
      }

      sendDownload(
        res,
        session.blueprintPath,
        path.basename(session.blueprintPath),
        "application/json; charset=utf-8"
      );
      return;
    }

    if (req.method === "GET" && requestUrl.pathname === "/api/download/project") {
      const sessionId = requestUrl.searchParams.get("sessionId");
      const session = getSessionSnapshot(sessionId);

      if (!session || !session.generatedProjectPath) {
        sendJson(res, 404, { error: "Project not found for session." });
        return;
      }

      const zipPath = await zipDirectory(session.generatedProjectPath);
      const zipName = `${path.basename(session.generatedProjectPath)}.zip`;
      res.on("finish", () => {
        if (fs.existsSync(zipPath)) {
          fs.unlinkSync(zipPath);
        }
      });
      sendDownload(res, zipPath, zipName, "application/zip");
      return;
    }

    sendJson(res, 404, { error: "Route not found" });
  } catch (error) {
    sendJson(res, 500, {
      error: error.message
    });
  }
});

server.listen(config.port, () => {
  console.log(`Server running at http://127.0.0.1:${config.port}`);
});
