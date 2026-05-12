const fs = require("fs");
const path = require("path");

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function listJsonFiles(dirPath) {
  if (!fs.existsSync(dirPath)) {
    return [];
  }

  return fs.readdirSync(dirPath)
    .filter((name) => name.toLowerCase().endsWith(".json"))
    .map((name) => path.join(dirPath, name));
}

function extractConstString(value) {
  return value && typeof value.const === "string" ? value.const : "";
}

function loadDeviceTypes(schemaRoot) {
  const devicesDir = path.join(schemaRoot, "devices");
  const skipNames = new Set(["devices_index.json", "device_base.json"]);
  const deviceTypes = [];

  for (const filePath of listJsonFiles(devicesDir)) {
    const baseName = path.basename(filePath).toLowerCase();
    if (skipNames.has(baseName)) {
      continue;
    }

    const json = readJson(filePath);
    const protocol = extractConstString(
      json &&
      json.properties &&
      json.properties.protocol
    );

    if (protocol) {
      deviceTypes.push(protocol);
      continue;
    }

    deviceTypes.push(path.basename(filePath, ".json"));
  }

  return [...new Set(deviceTypes)];
}

function loadUiComponents(schemaRoot) {
  const frontendPath = path.join(schemaRoot, "frontends", "frontend.json");
  if (!fs.existsSync(frontendPath)) {
    return [];
  }

  const json = readJson(frontendPath);
  const componentEnum =
    json &&
    json.definitions &&
    json.definitions.Component &&
    json.definitions.Component.properties &&
    json.definitions.Component.properties.type &&
    json.definitions.Component.properties.type.enum;

  return Array.isArray(componentEnum) ? componentEnum : [];
}

function walkNodeFiles(dirPath, collector = []) {
  if (!fs.existsSync(dirPath)) {
    return collector;
  }

  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      walkNodeFiles(fullPath, collector);
      continue;
    }

    if (entry.isFile() && entry.name.toLowerCase().endsWith(".json")) {
      collector.push(fullPath);
    }
  }

  return collector;
}

function loadFlowNodes(schemaRoot) {
  const nodesDir = path.join(schemaRoot, "nodes");
  const nodeTypes = [];

  for (const filePath of walkNodeFiles(nodesDir)) {
    const json = readJson(filePath);
    const nodeId = extractConstString(
      json &&
      json.properties &&
      json.properties.nodeId
    );

    if (nodeId) {
      nodeTypes.push(nodeId);
      continue;
    }

    nodeTypes.push(path.basename(filePath, ".json"));
  }

  return [...new Set(nodeTypes)];
}

function loadFlowNodeSchemas(schemaRoot) {
  const nodesDir = path.join(schemaRoot, "nodes");
  const schemas = {};

  for (const filePath of walkNodeFiles(nodesDir)) {
    const json = readJson(filePath);
    const nodeId = extractConstString(
      json &&
      json.properties &&
      json.properties.nodeId
    ) || path.basename(filePath, ".json");

    schemas[nodeId] = json;
  }

  return schemas;
}

function loadRegistries(schemaRoot) {
  return {
    flowNodes: loadFlowNodes(schemaRoot),
    flowNodeSchemas: loadFlowNodeSchemas(schemaRoot),
    uiComponents: loadUiComponents(schemaRoot),
    deviceTypes: loadDeviceTypes(schemaRoot)
  };
}

module.exports = {
  loadRegistries
};
