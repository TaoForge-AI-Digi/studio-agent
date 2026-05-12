const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const sessions = new Map();
let sessionsRoot = null;
let sessionsIndexPath = null;

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function writeJson(filePath, value) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function emptyDraft() {
  return {
    projectName: "",
    summary: "",
    devices: [],
    pages: [],
    variables: [],
    flows: [],
    assumptions: [],
    openQuestions: []
  };
}

function emptyPreBlueprintSummary() {
  return {
    pageCount: 0,
    pages: [],
    flowCount: 0,
    flows: [],
    variableCount: 0,
    variables: [],
    deviceCount: 0,
    devices: []
  };
}

function sessionTitleFromMessages(messages, createdAt) {
  const firstUserMessage = messages.find((item) => item.role === "user");
  if (firstUserMessage && firstUserMessage.content) {
    return firstUserMessage.content.slice(0, 24);
  }
  return `新对话 ${new Date(createdAt).toLocaleString("zh-CN", { hour12: false })}`;
}

function resolvedSessionTitle(session) {
  return session.customTitle || sessionTitleFromMessages(session.messages, session.createdAt);
}

function sessionFilePath(sessionId) {
  return path.join(sessionsRoot, `${sessionId}.json`);
}

function sessionSummary(session) {
  return {
    id: session.id,
    title: resolvedSessionTitle(session),
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
    messageCount: session.messages.length,
    file: `${session.id}.json`
  };
}

function persistSessionsIndex() {
  if (!sessionsIndexPath) {
    return;
  }

  const indexData = {
    sessions: Array.from(sessions.values())
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .map(sessionSummary)
  };

  writeJson(sessionsIndexPath, indexData);
}

function persistSession(session) {
  if (!sessionsRoot) {
    return;
  }

  writeJson(sessionFilePath(session.id), session);
  persistSessionsIndex();
}

function initSessionStore(generatedRoot) {
  sessionsRoot = path.join(generatedRoot, "sessions");
  sessionsIndexPath = path.join(sessionsRoot, "sessions_index.json");
  ensureDir(sessionsRoot);
  sessions.clear();

  if (!fs.existsSync(sessionsIndexPath)) {
    persistSessionsIndex();
    return;
  }

  const indexData = readJson(sessionsIndexPath);
  const sessionItems = Array.isArray(indexData.sessions) ? indexData.sessions : [];

  for (const item of sessionItems) {
    const filePath = path.join(sessionsRoot, item.file || `${item.id}.json`);
    if (!fs.existsSync(filePath)) {
      continue;
    }

    const session = readJson(filePath);
    session.customTitle = session.customTitle || "";
    session.preBlueprintSummary = session.preBlueprintSummary || emptyPreBlueprintSummary();
    session.readyForBlueprint = Boolean(session.readyForBlueprint);
    sessions.set(session.id, session);
  }

  persistSessionsIndex();
}

function createSession() {
  const sessionId = crypto.randomUUID();
  const session = {
    id: sessionId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    customTitle: "",
    messages: [],
    draft: emptyDraft(),
    preBlueprintSummary: emptyPreBlueprintSummary(),
    readyForBlueprint: false,
    blueprint: null,
    blueprintPath: null,
    generatedProjectPath: null
  };
  sessions.set(sessionId, session);
  persistSession(session);
  return session;
}

function getSession(sessionId) {
  if (!sessionId || !sessions.has(sessionId)) {
    return createSession();
  }
  return sessions.get(sessionId);
}

function updateSession(session) {
  session.updatedAt = new Date().toISOString();
  sessions.set(session.id, session);
  persistSession(session);
  return session;
}

function listSessions() {
  return Array.from(sessions.values())
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .map((session) => ({
      id: session.id,
      title: resolvedSessionTitle(session),
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      messageCount: session.messages.length
    }));
}

function deleteSession(sessionId) {
  const removed = sessions.delete(sessionId);
  if (removed && sessionsRoot) {
    const filePath = sessionFilePath(sessionId);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    persistSessionsIndex();
  }
  return removed;
}

function renameSession(sessionId, customTitle) {
  const session = sessions.get(sessionId);
  if (!session) {
    return null;
  }

  session.customTitle = String(customTitle || "").trim();
  updateSession(session);
  return session;
}

function getSessionSnapshot(sessionId) {
  const session = sessions.get(sessionId);
  if (!session) {
    return null;
  }

  return {
    id: session.id,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
    customTitle: session.customTitle || "",
    messages: session.messages,
    draft: session.draft,
    preBlueprintSummary: session.preBlueprintSummary || emptyPreBlueprintSummary(),
    readyForBlueprint: Boolean(session.readyForBlueprint),
    blueprint: session.blueprint,
    blueprintPath: session.blueprintPath,
    generatedProjectPath: session.generatedProjectPath
  };
}

module.exports = {
  createSession,
  deleteSession,
  getSession,
  getSessionSnapshot,
  initSessionStore,
  listSessions,
  renameSession,
  updateSession
};
