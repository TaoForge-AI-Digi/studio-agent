let sessionId = "";
let sessionsState = [];
let currentSessionSnapshot = null;

const messagesEl = document.getElementById("messages");
const outputEl = document.getElementById("output");
const inputEl = document.getElementById("messageInput");
const providerInfoEl = document.getElementById("providerInfo");
const sessionInfoEl = document.getElementById("sessionInfo");
const sessionListEl = document.getElementById("sessionList");
const sessionTitleInputEl = document.getElementById("sessionTitleInput");
const jobStatusEl = document.getElementById("jobStatus");
const blueprintButtonEl = document.getElementById("blueprintButton");
const generateButtonEl = document.getElementById("generateButton");
const sendButtonEl = document.getElementById("sendButton");
const downloadBlueprintButtonEl = document.getElementById("downloadBlueprintButton");
const downloadProjectButtonEl = document.getElementById("downloadProjectButton");
const openSettingsButtonEl = document.getElementById("openSettingsButton");

function setJobStatus(kind, text) {
  jobStatusEl.className = `job-status${kind ? ` ${kind}` : ""}`;
  jobStatusEl.textContent = text;
}

function setGenerationBusy(busy) {
  blueprintButtonEl.disabled = busy;
  generateButtonEl.disabled = busy;
  sendButtonEl.disabled = busy;
}

function updateDownloadButtons(snapshot) {
  currentSessionSnapshot = snapshot || null;
  downloadBlueprintButtonEl.disabled = !(snapshot && snapshot.blueprintPath);
  downloadProjectButtonEl.disabled = !(snapshot && snapshot.generatedProjectPath);
}

function addMessage(role, text) {
  const div = document.createElement("div");
  div.className = `message ${role}`;
  div.textContent = text;
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function renderMessages(messages) {
  messagesEl.innerHTML = "";
  for (const message of messages || []) {
    addMessage(message.role, message.content);
  }
}

function setOutput(data) {
  outputEl.textContent = JSON.stringify(data, null, 2);
}

function renderSessions(sessions) {
  sessionsState = sessions || [];
  sessionListEl.innerHTML = "";

  for (const session of sessionsState) {
    const item = document.createElement("div");
    item.className = `session-item${session.id === sessionId ? " active" : ""}`;
    item.dataset.sessionId = session.id;

    const title = document.createElement("div");
    title.className = "session-title";
    title.textContent = session.title;

    const meta = document.createElement("div");
    meta.className = "session-meta";
    meta.textContent = `${session.messageCount} 条消息`;

    item.appendChild(title);
    item.appendChild(meta);
    item.addEventListener("click", () => loadSession(session.id));
    sessionListEl.appendChild(item);
  }
}

async function refreshSessions() {
  const response = await fetch("/api/sessions");
  const data = await response.json();
  if (!data.error) {
    renderSessions(data.sessions);
  }
}

async function loadConfigSummary() {
  const response = await fetch("/api/config");
  const data = await response.json();
  if (data.error) {
    providerInfoEl.textContent = `读取配置失败: ${data.error}`;
    return;
  }

  providerInfoEl.textContent =
    `Provider: ${data.activeProvider} | 模型: ${data.activeModel || "未配置"} | 已配置: ${data.providerConfigured ? "是" : "否"}`;
}

async function createSession() {
  const data = await postJson("/api/sessions", {});
  if (data.error) {
    addMessage("assistant", `创建对话失败：${data.error}`);
    return;
  }

  sessionId = data.session.id;
  sessionInfoEl.textContent = `Session: ${sessionId}`;
  renderSessions(data.sessions);
  renderMessages(data.session.messages);
  sessionTitleInputEl.value = data.session.customTitle || "";
  updateDownloadButtons(data.session);
  setOutput({
    draft: data.session.draft,
    blueprint: data.session.blueprint,
    blueprintPath: data.session.blueprintPath,
    generatedProjectPath: data.session.generatedProjectPath
  });
}

async function loadSession(targetSessionId) {
  const response = await fetch(`/api/sessions/${encodeURIComponent(targetSessionId)}`);
  const data = await response.json();

  if (data.error) {
    addMessage("assistant", `读取对话失败：${data.error}`);
    return;
  }

  sessionId = data.session.id;
  sessionInfoEl.textContent = `Session: ${sessionId}`;
  renderSessions(sessionsState);
  renderMessages(data.session.messages);
  sessionTitleInputEl.value = data.session.customTitle || "";
  updateDownloadButtons(data.session);
  setOutput({
    draft: data.session.draft,
    blueprint: data.session.blueprint,
    blueprintPath: data.session.blueprintPath,
    generatedProjectPath: data.session.generatedProjectPath
  });
}

async function deleteCurrentSession() {
  if (!sessionId) {
    return;
  }

  const response = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}`, {
    method: "DELETE"
  });
  const data = await response.json();

  if (data.error) {
    addMessage("assistant", `删除对话失败：${data.error}`);
    return;
  }

  sessionId = "";
  sessionTitleInputEl.value = "";
  updateDownloadButtons(null);
  renderMessages([]);
  setOutput({});
  renderSessions(data.sessions);

  if (data.sessions.length > 0) {
    await loadSession(data.sessions[0].id);
  } else {
    await createSession();
  }
}

async function renameCurrentSession() {
  if (!sessionId) {
    return;
  }

  const data = await postJson("/api/sessions/rename", {
    sessionId,
    customTitle: sessionTitleInputEl.value.trim()
  });

  if (data.error) {
    addMessage("assistant", `重命名对话失败：${data.error}`);
    return;
  }

  renderSessions(data.sessions);
  sessionTitleInputEl.value = data.session.customTitle || "";
  updateDownloadButtons(data.session);
}

function downloadBlueprint() {
  if (!sessionId || !currentSessionSnapshot || !currentSessionSnapshot.blueprintPath) {
    return;
  }
  window.open(`/api/download/blueprint?sessionId=${encodeURIComponent(sessionId)}`, "_blank");
}

function downloadProject() {
  if (!sessionId || !currentSessionSnapshot || !currentSessionSnapshot.generatedProjectPath) {
    return;
  }
  window.open(`/api/download/project?sessionId=${encodeURIComponent(sessionId)}`, "_blank");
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

async function sendMessage() {
  const message = inputEl.value.trim();
  if (!message) {
    return;
  }

  addMessage("user", message);
  inputEl.value = "";

  const data = await postJson("/api/chat", {
    sessionId,
    message
  });

  if (data.error) {
    addMessage("assistant", `请求失败：${data.error}`);
    return;
  }

  sessionId = data.sessionId;
  sessionInfoEl.textContent = `Session: ${sessionId}`;
  renderSessions(data.sessions);
  renderMessages(data.messages);
  setOutput({
    draft: data.draft,
    blueprint: data.blueprint,
    blueprintPath: data.blueprintPath
  });
  updateDownloadButtons({
    ...currentSessionSnapshot,
    id: sessionId,
    blueprint: data.blueprint,
    blueprintPath: data.blueprintPath
  });
}

async function generateBlueprint() {
  setGenerationBusy(true);
  setJobStatus("running", "生成 Blueprint 中...");

  const data = await postJson("/api/blueprint", { sessionId });
  if (data.error) {
    setGenerationBusy(false);
    setJobStatus("error", `Blueprint 生成失败: ${data.error}`);
    addMessage("assistant", `Blueprint 生成失败：${data.error}`);
    return;
  }

  sessionId = data.sessionId;
  sessionInfoEl.textContent = `Session: ${sessionId}`;
  renderSessions(data.sessions);
  addMessage("assistant", `Blueprint 已生成。\n文件: ${data.blueprintPath}`);
  setOutput({
    blueprint: data.blueprint,
    blueprintPath: data.blueprintPath
  });
  updateDownloadButtons({
    ...currentSessionSnapshot,
    id: sessionId,
    blueprint: data.blueprint,
    blueprintPath: data.blueprintPath
  });
  setGenerationBusy(false);
  setJobStatus("success", "Blueprint 生成完成");
}

async function generateProject() {
  setGenerationBusy(true);
  setJobStatus("running", "生成项目中...");

  const data = await postJson("/api/generate", { sessionId });
  if (data.error) {
    setGenerationBusy(false);
    setJobStatus("error", `项目生成失败: ${data.error}`);
    addMessage("assistant", `项目生成失败：${data.error}`);
    return;
  }

  sessionId = data.sessionId;
  sessionInfoEl.textContent = `Session: ${sessionId}`;
  renderSessions(data.sessions);
  addMessage("assistant", `项目已生成到：${data.projectRoot}`);
  setOutput({
    projectRoot: data.projectRoot,
    generatedProject: data.generatedProject
  });
  updateDownloadButtons({
    ...currentSessionSnapshot,
    id: sessionId,
    generatedProjectPath: data.projectRoot
  });
  setGenerationBusy(false);
  setJobStatus("success", "项目生成完成");
}

sendButtonEl.addEventListener("click", sendMessage);
blueprintButtonEl.addEventListener("click", generateBlueprint);
generateButtonEl.addEventListener("click", generateProject);
document.getElementById("newSessionButton").addEventListener("click", createSession);
document.getElementById("deleteSessionButton").addEventListener("click", deleteCurrentSession);
document.getElementById("renameSessionButton").addEventListener("click", renameCurrentSession);
openSettingsButtonEl.addEventListener("click", () => {
  window.location.href = "/settings";
});
downloadBlueprintButtonEl.addEventListener("click", downloadBlueprint);
downloadProjectButtonEl.addEventListener("click", downloadProject);

inputEl.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    sendMessage();
  }
});

async function bootstrap() {
  setJobStatus("", "空闲");
  updateDownloadButtons(null);
  await loadConfigSummary();
  await refreshSessions();

  if (sessionsState.length > 0) {
    await loadSession(sessionsState[0].id);
  } else {
    await createSession();
  }
}

bootstrap();
