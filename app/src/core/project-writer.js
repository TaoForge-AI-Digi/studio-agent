const fs = require("fs");
const path = require("path");
const { PROJECT_ENTITY_DIRS, PROJECT_INDEX_FILES } = require("./project-layout");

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

function formatDateTimeLocal(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hour = String(date.getHours()).padStart(2, "0");
  const minute = String(date.getMinutes()).padStart(2, "0");
  const second = String(date.getSeconds()).padStart(2, "0");
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
}

function nowDateTime() {
  return formatDateTimeLocal(new Date());
}

function nowTs() {
  return Date.now();
}

function normalizeVersion(value) {
  return typeof value === "string" && /^\d+\.\d+\.\d+$/.test(value) ? value : "1.0.0";
}

function sanitizeName(value, fallback) {
  const text = String(value || "").trim();
  return text || fallback;
}

function inferProtocol(device) {
  return device.protocol || device.type || "modbus_tcp";
}

function mapVariableDataType(value) {
  switch (String(value || "").toLowerCase()) {
    case "boolean":
      return "boolean";
    case "integer":
    case "int":
      return "integer";
    case "float":
      return "float";
    case "number":
      return "float";
    case "object":
      return "object";
    case "array":
      return "array";
    default:
      return "string";
  }
}

function mapModbusRegisterDataType(value) {
  switch (String(value || "").toLowerCase()) {
    case "boolean":
      return "coil";
    case "integer":
    case "int":
      return "INT16";
    case "number":
    case "float":
      return "FLOAT";
    default:
      return "STRING";
  }
}

function toProjectsIndexEntry(projectMeta) {
  return {
    id: projectMeta.id,
    name: projectMeta.name,
    version: normalizeVersion(projectMeta.version),
    description: projectMeta.description || ""
  };
}

function upsertProjectsIndex(projectsRoot, projectMeta) {
  const indexPath = path.join(projectsRoot, "projects_index.json");
  let indexData = { projects: [] };

  if (fs.existsSync(indexPath)) {
    indexData = readJson(indexPath);
    if (!Array.isArray(indexData.projects)) {
      indexData.projects = [];
    }
  }

  const nextItem = toProjectsIndexEntry(projectMeta);
  const existingIndex = indexData.projects.findIndex((item) => item.id === projectMeta.id);

  if (existingIndex >= 0) {
    indexData.projects[existingIndex] = nextItem;
  } else {
    indexData.projects.push(nextItem);
  }

  writeJson(indexPath, indexData);
}

function normalizeProjectMeta(projectMeta, flowCount) {
  return {
    id: projectMeta.id,
    name: projectMeta.name,
    description: projectMeta.description || "",
    version: normalizeVersion(projectMeta.version),
    flowCount: Number(flowCount) || 0,
    created: projectMeta.created || nowDateTime(),
    updated: nowDateTime()
  };
}

function normalizeDevicesIndex(items, deviceFiles) {
  const result = { devices: {} };
  const normalizedItems = Array.isArray(items)
    ? items
    : Object.entries(deviceFiles || {}).map(([file, deviceFile]) => ({
      id: deviceFile.id,
      name: deviceFile.name,
      description: deviceFile.description || "",
      file
    }));

  for (const item of normalizedItems) {
    const deviceFile = deviceFiles[item.file] || {};
    result.devices[item.id] = {
      id: item.id,
      name: item.name || deviceFile.name || item.id,
      desc: item.description || deviceFile.description || "",
      device: inferProtocol(deviceFile)
    };
  }

  return result;
}

function normalizeFlowsIndex(items, flowFiles) {
  const result = { flows: {} };
  const normalizedItems = Array.isArray(items)
    ? items
    : Object.entries(flowFiles || {}).map(([file, flowFile]) => ({
      id: flowFile.id || path.basename(file, ".json"),
      name: flowFile.name,
      description: flowFile.description || "",
      type: flowFile.loop ? "loop" : "trigger",
      file
    }));

  for (const item of normalizedItems) {
    const flowFile = flowFiles[item.file] || {};
    result.flows[item.id] = {
      id: item.id,
      name: item.name || flowFile.name || item.id,
      desc: item.description || flowFile.description || "",
      loop: Boolean(flowFile.loop || item.type === "loop"),
      enabled: flowFile.enabled !== false,
      createTime: Number(flowFile.createTime) || nowTs(),
      updateTime: Number(flowFile.updateTime) || nowTs(),
      version: flowFile.version || "1.0"
    };
  }

  return result;
}

function normalizeFrontendsIndex(items, frontendFiles) {
  const normalizedItems = Array.isArray(items)
    ? items
    : Object.entries(frontendFiles || {}).map(([file, frontendFile]) => ({
      id: frontendFile.id || path.basename(file, ".json"),
      name: frontendFile.name,
      description: frontendFile.description || "",
      file
    }));

  return {
    frontend: normalizedItems.map((item) => {
      const frontendFile = frontendFiles[item.file] || {};
      return {
        id: item.id,
        name: item.name || frontendFile.name || item.id,
        description: item.description || frontendFile.description || ""
      };
    })
  };
}

function normalizeVariablesIndex(items, variableFiles) {
  const normalizedItems = Array.isArray(items)
    ? items
    : Object.entries(variableFiles || {}).map(([file, variableFile]) => ({
      id: variableFile.id || path.basename(file, ".json"),
      name: variableFile.name,
      description: variableFile.description || "",
      file
    }));

  return {
    values: normalizedItems.map((item) => {
      const variableFile = variableFiles[item.file] || {};
      return {
        name: variableFile.name || item.name || item.id,
        description: variableFile.description || item.description || ""
      };
    })
  };
}

function normalizeDeviceFile(device) {
  if (device.protocol && device.connection) {
    return {
      ...device,
      updateTime: device.updateTime || nowDateTime(),
      createTime: device.createTime || nowDateTime()
    };
  }

  const protocol = inferProtocol(device);
  const config = device.config || {};
  const points = Array.isArray(device.points) ? device.points : [];

  return {
    id: device.id,
    name: device.name || device.id,
    protocol,
    description: device.description || "",
    enabled: device.enabled !== false,
    online: Boolean(device.online),
    createTime: device.createTime || nowDateTime(),
    updateTime: device.updateTime || nowDateTime(),
    connection: {
      ip: config.ip || config.host || "127.0.0.1",
      port: Number(config.port) || 502,
      timeoutMs: Number(config.timeoutMs) || 5000,
      unitId: Number(config.unitId) || 1,
      byteOrder: config.byteOrder || "BIG_ENDIAN",
      retry: Number(config.retry) || Number(config.retryCount) || 3,
      pollingInterval: Number(config.pollingInterval) || Number(device.loopIntervalMs) || undefined
    },
    variables: points.map((point, index) => ({
      id: point.id || null,
      name: point.key || point.name || `point_${index + 1}`,
      address: String(point.address || point.key || index + 1),
      dataType: mapModbusRegisterDataType(point.valueType),
      registerCount: Number(point.registerCount) || 1,
      scale: Number(point.scale) || 1.0,
      offset: Number(point.offset) || 0,
      description: point.name || point.description || ""
    }))
  };
}

function mapUiType(type) {
  switch (type) {
    case "text":
      return "label";
    case "valueCard":
      return "label";
    default:
      return type || "label";
  }
}

function normalizeFrontendFile(frontend) {
  const components = Array.isArray(frontend.components) ? frontend.components : [];

  return {
    id: frontend.id,
    name: frontend.name || frontend.id,
    description: frontend.description || "",
    width: Number(frontend.width) || 1920,
    height: Number(frontend.height) || 1080,
    backgroundColor: frontend.backgroundColor || "#f5f7fb",
    components: components.map((component, index) => {
      const event = Array.isArray(component.events) ? component.events[0] : null;
      const bindVar =
        (component.bindings && (component.bindings.valueVarKey || component.bindings.checkedVarKey)) ||
        component.bindVar ||
        "";

      let bindType = "none";
      if (bindVar) {
        bindType = "variable";
      }

      let actionType = component.actionType || "none";
      let actions = component.actions;

      if (!actions && event) {
        if (event.action === "triggerFlow") {
          actionType = "flow";
          actions = {
            actionType: "flow",
            flowId: event.targetFlowId
          };
        } else if (event.action === "setGlobalVar") {
          actionType = "variable";
          actions = {
            actionType: "variable",
            variableId: event.varKey,
            value: event.value
          };
        }
      }

      return {
        id: component.id,
        type: mapUiType(component.type),
        name: component.name || component.id,
        x: component.x || String(24 + (index % 2) * 320),
        y: component.y || String(24 + Math.floor(index / 2) * 120),
        width: component.width || "280",
        height: component.height || "72",
        style: component.style || {},
        visible: component.visible !== false,
        condition: component.condition || "",
        bindType,
        bindVar,
        props: {
          ...component.props,
          text:
            (component.props && component.props.text) ||
            (component.props && component.props.label) ||
            (component.props && component.props.title) ||
            ""
        },
        actionType,
        actions
      };
    })
  };
}

function buildConditionExpression(compareNode) {
  const config = compareNode.config || {};
  const left = config.left || {};
  const right = config.right || {};
  const operator = config.operator || "==";

  function mapOperand(operand) {
    if (operand.sourceType === "globalVar") {
      return `\${global:${operand.varKey}}`;
    }
    if (operand.sourceType === "constant") {
      return String(operand.value);
    }
    if (operand.sourceType === "lastDeviceValue") {
      return operand.value ? String(operand.value) : "0";
    }
    return "0";
  }

  return `${mapOperand(left)} ${operator} ${mapOperand(right)}`;
}

function buildNodeConnection(edges, seqByOldId, sourceOldId) {
  const outgoing = edges.filter((edge) => edge.source === sourceOldId);
  if (outgoing.length === 0) {
    return undefined;
  }

  const connection = {};
  for (const edge of outgoing) {
    const nextSeq = seqByOldId.get(edge.target);
    if (!nextSeq) {
      continue;
    }

    if (edge.branch === "true") {
      if (connection.true === undefined) {
        connection.true = nextSeq;
      } else if (Array.isArray(connection.true)) {
        connection.true.push(nextSeq);
      } else {
        connection.true = [connection.true, nextSeq];
      }
    } else if (edge.branch === "false") {
      connection.false = nextSeq;
    } else {
      connection.normal = nextSeq;
    }
  }

  return Object.keys(connection).length > 0 ? connection : undefined;
}

function normalizeNodeOutputs(outputs) {
  if (!outputs || typeof outputs !== "object" || Array.isArray(outputs)) {
    return {};
  }

  return outputs;
}

function normalizeExistingFlowNode(node, fallbackSeq) {
  const seq = Number(node.seq) || fallbackSeq;
  const connection =
    node.connection && typeof node.connection === "object" && !Array.isArray(node.connection)
      ? node.connection
      : {};

  return {
    seq,
    nodeId: node.nodeId || node.type || "",
    name: node.name || node.label || node.nodeId || node.type || `node_${seq}`,
    description: node.description || "",
    x: typeof node.x === "number" ? node.x : Number(node.x) || seq * 180,
    y: typeof node.y === "number" ? node.y : Number(node.y) || 120,
    config: node.config && typeof node.config === "object" && !Array.isArray(node.config) ? node.config : {},
    connection,
    outputs: normalizeNodeOutputs(node.outputs)
  };
}

function normalizeFlowNodes(flow) {
  const originalNodes = Array.isArray(flow.nodes) ? flow.nodes : [];
  const edges = Array.isArray(flow.edges) ? flow.edges : [];
  const alreadyNormalized = originalNodes.some((node) => node && (node.nodeId || node.seq));

  if (alreadyNormalized) {
    const normalized = originalNodes.map((node, index) => normalizeExistingFlowNode(node, index + 1));
    return normalized;
  }

  const seqByOldId = new Map();
  const normalizedNodes = [];

  let seq = 1;
  for (const node of originalNodes) {
    seqByOldId.set(node.id, seq);
    seq += 1;
  }

  for (const node of originalNodes) {
    const currentSeq = seqByOldId.get(node.id);
    const normalizedNode = {
      seq: currentSeq,
      nodeId: node.nodeId || node.type || "",
      name: node.label || node.name || node.type,
      description: node.description || "",
      x: typeof node.x === "number" ? node.x : currentSeq * 180,
      y: typeof node.y === "number" ? node.y : 120,
      config: node.config && typeof node.config === "object" && !Array.isArray(node.config) ? node.config : {},
      connection: {},
      outputs: {}
    };

    if (node.type === "readDevice") {
      normalizedNode.nodeId = inferProtocol({ type: node.config && node.config.deviceType }) === "modbus_tcp"
        ? "modbus_tcp_read"
        : "modbus_tcp_read";
      normalizedNode.config = {
        deviceId: node.config && node.config.deviceId,
        variableName: node.config && (node.config.variableName || node.config.point),
        functionCode: 3
      };
      const outputName = (node.config && (node.config.variableName || node.config.point)) || "value";
      normalizedNode.outputs = {
        [outputName]: {
          description: "",
          type: "float"
        }
      };
    } else if (node.type === "setGlobalVar") {
      const incomingEdge = edges.find((edge) => edge.target === node.id);
      const previousSeq = incomingEdge ? seqByOldId.get(incomingEdge.source) : (currentSeq - 1);
      normalizedNode.nodeId = "value_bind";
      normalizedNode.config = {
        variableId: node.config && (node.config.variableId || node.config.varKey),
        value: {
          type: "node",
          var: `\${${flow.id}:${previousSeq}:out1}`
        }
      };
    } else if (node.type === "compare") {
      normalizedNode.nodeId = "condition";
      normalizedNode.config = {
        condition: buildConditionExpression(node)
      };
    } else if (node.type === "triggerFlow") {
      normalizedNode.nodeId = "trigger_flow";
      normalizedNode.config = {
        targetFlowId: node.config && node.config.targetFlowId
      };
    } else if (node.type === "start" || node.type === "buttonTrigger") {
      normalizedNode.nodeId = "start";
    } else if (node.type === "log") {
      normalizedNode.nodeId = "compute";
      normalizedNode.config = {
        condition: "0",
        precision: "-1"
      };
      normalizedNode.outputs = {
        result: {}
      };
    } else if (node.type === "condition") {
      normalizedNode.nodeId = "condition";
      normalizedNode.config = node.config || { condition: "true" };
    } else {
      normalizedNode.config = node.config || {};
    }

    const connection = buildNodeConnection(edges, seqByOldId, node.id);
    normalizedNode.connection = connection || {};

    normalizedNodes.push(normalizedNode);
  }

  return normalizedNodes;
}

function normalizeFlowFile(flow, flowId) {
  return {
    id: flow.id || flowId,
    name: flow.name || flowId,
    description: flow.description || "",
    enabled: flow.enabled !== false,
    loop: flow.type === "loop" || Boolean(flow.loop),
    version: flow.version || "1.0",
    createTime: Number(flow.createTime) || nowTs(),
    updateTime: Number(flow.updateTime) || nowTs(),
    nodes: normalizeFlowNodes({ ...flow, id: flowId })
  };
}

function ensureObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function autoFixModbusReadNode(node) {
  node.config = ensureObject(node.config);
  node.outputs = normalizeNodeOutputs(node.outputs);

  if (!node.config.variableName) {
    if (typeof node.config.variable === "string" && node.config.variable.trim()) {
      node.config.variableName = node.config.variable.trim();
    } else if (Array.isArray(node.config.variables) && node.config.variables.length > 0) {
      node.config.variableName = String(node.config.variables[0] || "").trim();
    } else if (Object.keys(node.outputs).length === 1) {
      node.config.variableName = Object.keys(node.outputs)[0];
    }
  }

  if (node.config.functionCode === undefined) {
    node.config.functionCode = 3;
  }

  if (
    node.config.variableName &&
    Object.keys(node.outputs).length === 0
  ) {
    node.outputs.out1 = {
      description: "",
      type: "float"
    };
  }
}

function autoFixDelayNode(node) {
  node.config = ensureObject(node.config);
  if (node.config.duration === undefined) {
    node.config.duration = 1;
  }
  if (!node.config.unit) {
    node.config.unit = "s";
  }
}

function autoFixConditionNode(node) {
  node.config = ensureObject(node.config);
  node.outputs = normalizeNodeOutputs(node.outputs);
  if (!node.outputs.true) {
    node.outputs.true = {};
  }
  if (!node.outputs.false) {
    node.outputs.false = {};
  }
}

function autoFixValueBindNode(node) {
  node.config = ensureObject(node.config);
  if (
    node.config.value &&
    typeof node.config.value === "object" &&
    !Array.isArray(node.config.value) &&
    node.config.value.type === "node" &&
    typeof node.config.value.var === "string"
  ) {
    node.config.value.var = node.config.value.var.replace(/^\$\{/, "").replace(/\}$/, "");
  }
}

function autoFixTriggerFlowNode(node) {
  node.config = ensureObject(node.config);
  if (node.config.timeout === undefined) {
    node.config.timeout = 30;
  }
  if (node.config.retryCount === undefined) {
    node.config.retryCount = 0;
  }
  if (node.config.retryInterval === undefined) {
    node.config.retryInterval = 5;
  }
  if (node.config.waitForCompletion === undefined) {
    node.config.waitForCompletion = false;
  }
  if (node.config.enableErrorNotification === undefined) {
    node.config.enableErrorNotification = false;
  }
  if (!node.config.inputs || typeof node.config.inputs !== "object" || Array.isArray(node.config.inputs)) {
    node.config.inputs = {};
  }
}

function autoFixComputeNode(node) {
  node.config = ensureObject(node.config);
  node.outputs = normalizeNodeOutputs(node.outputs);
}

function autoFixFlowFiles(flowFiles) {
  for (const flowFile of Object.values(flowFiles || {})) {
    const nodes = Array.isArray(flowFile.nodes) ? flowFile.nodes : [];
    for (const node of nodes) {
      node.config = ensureObject(node.config);
      node.connection = ensureObject(node.connection);
      node.outputs = normalizeNodeOutputs(node.outputs);

      switch (node.nodeId) {
        case "modbus_tcp_read":
          autoFixModbusReadNode(node);
          break;
        case "delay":
          autoFixDelayNode(node);
          break;
        case "condition":
          autoFixConditionNode(node);
          break;
        case "value_bind":
          autoFixValueBindNode(node);
          break;
        case "trigger_flow":
          autoFixTriggerFlowNode(node);
          break;
        case "compute":
          autoFixComputeNode(node);
          break;
        default:
          break;
      }
    }
  }
}

function matchesSchemaType(value, expectedType) {
  switch (expectedType) {
    case "string":
      return typeof value === "string";
    case "integer":
      return Number.isInteger(value);
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "boolean":
      return typeof value === "boolean";
    case "object":
      return value !== null && typeof value === "object" && !Array.isArray(value);
    case "array":
      return Array.isArray(value);
    case "null":
      return value === null;
    default:
      return true;
  }
}

function validateValueBySchema(value, schema, fieldPath) {
  if (!schema || typeof schema !== "object") {
    return;
  }

  if (value === undefined) {
    return;
  }

  if (Array.isArray(schema.type)) {
    const ok = schema.type.some((item) => matchesSchemaType(value, item));
    if (!ok) {
      throw new Error(`${fieldPath} has invalid type.`);
    }
  } else if (typeof schema.type === "string") {
    if (!matchesSchemaType(value, schema.type)) {
      throw new Error(`${fieldPath} has invalid type, expected ${schema.type}.`);
    }
  }

  if (schema.const !== undefined && value !== schema.const) {
    throw new Error(`${fieldPath} must equal "${schema.const}".`);
  }

  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) {
    throw new Error(`${fieldPath} must be one of: ${schema.enum.join(", ")}.`);
  }

  if (schema.type === "object" || (Array.isArray(schema.type) && schema.type.includes("object"))) {
    const properties = schema.properties || {};
    const required = Array.isArray(schema.required) ? schema.required : [];

    for (const key of required) {
      if (value[key] === undefined) {
        throw new Error(`${fieldPath}.${key} is required.`);
      }
    }

    for (const [key, propertySchema] of Object.entries(properties)) {
      if (value[key] !== undefined) {
        validateValueBySchema(value[key], propertySchema, `${fieldPath}.${key}`);
      }
    }
  }

  if (schema.type === "array" || (Array.isArray(schema.type) && schema.type.includes("array"))) {
    if (schema.items && Array.isArray(value)) {
      value.forEach((item, index) => {
        validateValueBySchema(item, schema.items, `${fieldPath}[${index}]`);
      });
    }
  }
}

function validateNodeByImplementationSchema(node, nodeSchema, relativePath) {
  const properties = nodeSchema.properties || {};
  const required = Array.isArray(nodeSchema.required) ? nodeSchema.required : [];
  const nodeLabel = `flow node seq=${node.seq || "unknown"} in ${relativePath}`;

  for (const key of required) {
    if (node[key] === undefined) {
      throw new Error(`${nodeLabel}: ${key} is required.`);
    }
  }

  for (const [key, propertySchema] of Object.entries(properties)) {
    if (node[key] !== undefined) {
      validateValueBySchema(node[key], propertySchema, `${nodeLabel}.${key}`);
    }
  }
}

function validateFlowFiles(flowFiles, validFlowNodeIds, flowNodeSchemas) {
  const validSet = new Set(
    Array.isArray(validFlowNodeIds)
      ? validFlowNodeIds.filter((item) => typeof item === "string" && item.trim().length > 0)
      : []
  );

  if (validSet.size === 0) {
    return;
  }

  for (const [relativePath, flowFile] of Object.entries(flowFiles || {})) {
    const nodes = Array.isArray(flowFile.nodes) ? flowFile.nodes : [];
    for (const node of nodes) {
      if (!node.nodeId || typeof node.nodeId !== "string" || node.nodeId.trim().length === 0) {
        throw new Error(
          `Invalid flow node in ${relativePath}: seq=${node.seq || "unknown"} is missing nodeId.`
        );
      }

      if (!validSet.has(node.nodeId)) {
        throw new Error(
          `Invalid flow node in ${relativePath}: nodeId "${node.nodeId}" is not defined in inputs/schema/nodes.`
        );
      }

      const nodeSchema =
        flowNodeSchemas &&
        typeof flowNodeSchemas === "object"
          ? flowNodeSchemas[node.nodeId]
          : null;

      if (!nodeSchema) {
        throw new Error(
          `Invalid flow node in ${relativePath}: nodeId "${node.nodeId}" has no implementation schema.`
        );
      }

      validateNodeByImplementationSchema(node, nodeSchema, relativePath);
    }
  }
}

function normalizeVariableFile(variable) {
  return {
    name: variable.name || variable.key || variable.id,
    description: variable.description || "",
    dataType: mapVariableDataType(variable.dataType || variable.type),
    defaultValue:
      variable.defaultValue !== undefined
        ? variable.defaultValue
        : (variable.default !== undefined ? variable.default : ""),
    currentValue:
      variable.currentValue !== undefined
        ? variable.currentValue
        : (variable.defaultValue !== undefined
          ? variable.defaultValue
          : (variable.default !== undefined ? variable.default : "")),
    editable: variable.editable !== false,
    enabled: variable.enabled !== false,
    updateTime: Number(variable.updateTime) || nowTs()
  };
}

function groupFilesByType(fileMap, normalizer) {
  const output = {};
  for (const [relativePath, fileJson] of Object.entries(fileMap || {})) {
    output[relativePath] = normalizer(fileJson, relativePath);
  }
  return output;
}

function writeGeneratedProject(rootDir, generatedProject, options = {}) {
  const projectsRoot = path.join(rootDir, "projects");
  const projectFolder = generatedProject.projectFolder || generatedProject.projectMeta.id;
  const projectRoot = path.join(projectsRoot, projectFolder);

  ensureDir(projectRoot);
  for (const dirName of PROJECT_ENTITY_DIRS) {
    ensureDir(path.join(projectRoot, dirName));
  }

  const normalizedDevices = groupFilesByType(
    generatedProject.devices,
    (fileJson) => normalizeDeviceFile(fileJson)
  );
  const normalizedFlows = groupFilesByType(
    generatedProject.flows,
    (fileJson) => normalizeFlowFile(fileJson, fileJson.id || fileJson.name || "flow")
  );
  const normalizedFrontends = groupFilesByType(
    generatedProject.frontends,
    (fileJson) => normalizeFrontendFile(fileJson)
  );
  const normalizedVariables = groupFilesByType(
    generatedProject.variables,
    (fileJson) => normalizeVariableFile(fileJson)
  );

  autoFixFlowFiles(normalizedFlows);
  validateFlowFiles(normalizedFlows, options.validFlowNodeIds, options.flowNodeSchemas);

  const projectMeta = normalizeProjectMeta(
    generatedProject.projectMeta,
    Object.keys(normalizedFlows).length
  );
  const devicesIndex = normalizeDevicesIndex(
    generatedProject.devicesIndex && generatedProject.devicesIndex.items,
    normalizedDevices
  );
  const flowsIndex = normalizeFlowsIndex(
    generatedProject.flowsIndex && generatedProject.flowsIndex.items,
    normalizedFlows
  );
  const frontendsIndex = normalizeFrontendsIndex(
    generatedProject.frontendsIndex && generatedProject.frontendsIndex.items,
    normalizedFrontends
  );
  const variablesIndex = normalizeVariablesIndex(
    generatedProject.variablesIndex && generatedProject.variablesIndex.items,
    normalizedVariables
  );

  writeJson(path.join(projectRoot, PROJECT_INDEX_FILES.projectMeta), projectMeta);
  writeJson(path.join(projectRoot, PROJECT_INDEX_FILES.devicesIndex), devicesIndex);
  writeJson(path.join(projectRoot, PROJECT_INDEX_FILES.flowsIndex), flowsIndex);
  writeJson(path.join(projectRoot, PROJECT_INDEX_FILES.frontendsIndex), frontendsIndex);
  writeJson(path.join(projectRoot, PROJECT_INDEX_FILES.variablesIndex), variablesIndex);

  for (const [relativePath, fileJson] of Object.entries(normalizedDevices)) {
    writeJson(path.join(projectRoot, relativePath), fileJson);
  }

  for (const [relativePath, fileJson] of Object.entries(normalizedFlows)) {
    writeJson(path.join(projectRoot, relativePath), fileJson);
  }

  for (const [relativePath, fileJson] of Object.entries(normalizedFrontends)) {
    writeJson(path.join(projectRoot, relativePath), fileJson);
  }

  for (const [relativePath, fileJson] of Object.entries(normalizedVariables)) {
    writeJson(path.join(projectRoot, relativePath), fileJson);
  }

  upsertProjectsIndex(projectsRoot, projectMeta);

  return {
    projectRoot,
    projectsRoot
  };
}

function sanitizeFileName(value, fallback) {
  const normalized = String(value || "")
    .trim()
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, "-");

  return normalized || fallback;
}

function writeBlueprint(rootDir, session, blueprint) {
  const blueprintsRoot = path.join(rootDir, "blueprints");
  const projectName = blueprint &&
    blueprint.project &&
    blueprint.project.name;
  const fileName = `${sanitizeFileName(projectName, session.id)}-${session.id}.json`;
  const filePath = path.join(blueprintsRoot, fileName);

  writeJson(filePath, blueprint);

  return {
    blueprintsRoot,
    blueprintPath: filePath
  };
}

module.exports = {
  writeBlueprint,
  writeGeneratedProject
};
