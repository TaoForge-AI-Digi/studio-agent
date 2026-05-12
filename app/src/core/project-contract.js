function createEmptyDraft() {
  return {
    project: {
      id: "",
      name: "",
      description: "",
      version: "1.0.0"
    },
    devices: [],
    pages: [],
    variables: [],
    flows: [],
    assumptions: [],
    openQuestions: []
  };
}

function createEmptyPreBlueprintSummary() {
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

function normalizeDraft(previous, nextDraft) {
  const base = previous || createEmptyDraft();
  const incoming = nextDraft || {};
  const nextProject = incoming.project || {};
  const baseProject = base.project || {};

  return {
    project: {
      id: nextProject.id || baseProject.id || "",
      name: nextProject.name || baseProject.name || "",
      description: nextProject.description || baseProject.description || "",
      version: nextProject.version || baseProject.version || "1.0.0"
    },
    devices: Array.isArray(incoming.devices) ? incoming.devices : base.devices,
    pages: Array.isArray(incoming.pages) ? incoming.pages : base.pages,
    variables: Array.isArray(incoming.variables) ? incoming.variables : base.variables,
    flows: Array.isArray(incoming.flows) ? incoming.flows : base.flows,
    assumptions: Array.isArray(incoming.assumptions) ? incoming.assumptions : base.assumptions,
    openQuestions: Array.isArray(incoming.openQuestions) ? incoming.openQuestions : base.openQuestions
  };
}

function normalizePreBlueprintSummary(summary) {
  const incoming = summary || {};

  return {
    pageCount: Number(incoming.pageCount) || 0,
    pages: Array.isArray(incoming.pages) ? incoming.pages : [],
    flowCount: Number(incoming.flowCount) || 0,
    flows: Array.isArray(incoming.flows) ? incoming.flows : [],
    variableCount: Number(incoming.variableCount) || 0,
    variables: Array.isArray(incoming.variables) ? incoming.variables : [],
    deviceCount: Number(incoming.deviceCount) || 0,
    devices: Array.isArray(incoming.devices) ? incoming.devices : []
  };
}

function draftToBlueprintFallback(draft) {
  const normalized = normalizeDraft(createEmptyDraft(), draft);

  return {
    project: {
      id: normalized.project.id || "project_auto",
      name: normalized.project.name || "Untitled Project",
      description: normalized.project.description || "",
      version: normalized.project.version || "1.0.0"
    },
    devicesPlan: normalized.devices,
    pagesPlan: normalized.pages,
    variablesPlan: normalized.variables,
    flowsPlan: normalized.flows,
    questions: normalized.openQuestions
  };
}

const DRAFT_JSON_SHAPE = [
  "{",
  '  "reply": "Chinese plain-language reply for the user",',
  '  "readyForBlueprint": true,',
  '  "preBlueprintSummary": {',
  '    "pageCount": 1,',
  '    "pages": [{"name":"string","purpose":"string","components":["string"]}],',
  '    "flowCount": 1,',
  '    "flows": [{"name":"string","type":"loop|trigger","purpose":"string"}],',
  '    "variableCount": 1,',
  '    "variables": [{"key":"string","purpose":"string"}],',
  '    "deviceCount": 1,',
  '    "devices": [{"name":"string","purpose":"string","dataPoints":["string"]}]',
  "  },",
  '  "draft": {',
  '    "project": {',
  '      "id": "string",',
  '      "name": "string",',
  '      "description": "string",',
  '      "version": "1.0.0"',
  "    },",
  '    "devices": [',
  "      {",
  '        "id": "string",',
  '        "name": "string",',
  '        "protocol": "modbus_tcp|tcp|http|mqtt|ttl",',
  '        "description": "string",',
  '        "connection": {',
  '          "ip": "string",',
  '          "port": 502,',
  '          "unitId": 1,',
  '          "timeoutMs": 5000,',
  '          "pollingInterval": 1000',
  "        },",
  '        "variables": [',
  '          {"name":"string","address":"40001","dataType":"FLOAT","description":"string"}',
  "        ]",
  "      }",
  "    ],",
  '    "pages": [',
  "      {",
  '        "id": "string",',
  '        "name": "string",',
  '        "description": "string",',
  '        "components": [',
  '          {"id":"string","type":"label","name":"string","bindType":"variable","bindVar":"string","actionType":"none"}',
  "        ]",
  "      }",
  "    ],",
  '    "variables": [',
  '      {"name":"string","description":"string","dataType":"float","defaultValue":0,"currentValue":0,"editable":true,"enabled":true}',
  "    ],",
  '    "flows": [',
  "      {",
  '        "id": "string",',
  '        "name": "string",',
  '        "description": "string",',
  '        "loop": true,',
  '        "enabled": true,',
  '        "nodes": [',
  '          {"seq":1,"nodeId":"start","name":"string","config":{},"connection":{"normal":2}}',
  "        ]",
  "      }",
  "    ],",
  '    "assumptions": ["string"],',
  '    "openQuestions": ["string"]',
  "  }",
  "}"
].join("\n");

const BLUEPRINT_JSON_SHAPE = [
  "{",
  '  "project": {"id":"string","name":"string","description":"string","version":"1.0.0"},',
  '  "devicesPlan": [',
  '    {"id":"string","name":"string","protocol":"modbus_tcp","description":"string","file":"devices/device.json","connection":{"ip":"string","port":502,"unitId":1},"variables":[{"name":"string","address":"40001","dataType":"FLOAT"}]}',
  "  ],",
  '  "pagesPlan": [',
  '    {"id":"string","name":"string","description":"string","file":"frontends/page.json","components":[{"id":"string","type":"label","bindType":"variable","bindVar":"string"}]}',
  "  ],",
  '  "variablesPlan": [',
  '    {"name":"string","description":"string","dataType":"float","defaultValue":0,"currentValue":0,"file":"variables/value.json"}',
  "  ],",
  '  "flowsPlan": [',
  '    {"id":"string","name":"string","description":"string","loop":true,"enabled":true,"file":"flows/flow.json","nodes":[{"seq":1,"nodeId":"start","name":"string","config":{},"connection":{"normal":2}}]}',
  "  ],",
  '  "questions": ["string"]',
  "}"
].join("\n");

const GENERATED_PROJECT_JSON_SHAPE = [
  "{",
  '  "projectFolder": "project id folder name",',
  '  "projectMeta": {"id":"string","name":"string","description":"string","version":"1.0.0"},',
  '  "devicesIndex": {"items":[{"id":"string","name":"string","file":"devices/device.json","description":"string"}]},',
  '  "flowsIndex": {"items":[{"id":"string","name":"string","file":"flows/flow.json","description":"string","type":"loop"}]},',
  '  "frontendsIndex": {"items":[{"id":"string","name":"string","file":"frontends/page.json","description":"string"}]},',
  '  "variablesIndex": {"items":[{"id":"string","name":"string","file":"variables/value.json","description":"string"}]},',
  '  "devices": {"devices/device.json": {"id":"string","name":"string","protocol":"modbus_tcp","connection":{},"variables":[]}},',
  '  "flows": {"flows/flow.json": {"id":"string","name":"string","loop":true,"enabled":true,"nodes":[]}},',
  '  "frontends": {"frontends/page.json": {"id":"string","name":"string","components":[]}},',
  '  "variables": {"variables/value.json": {"name":"string","dataType":"float","defaultValue":0,"currentValue":0}}',
  "}"
].join("\n");

module.exports = {
  BLUEPRINT_JSON_SHAPE,
  DRAFT_JSON_SHAPE,
  GENERATED_PROJECT_JSON_SHAPE,
  createEmptyDraft,
  createEmptyPreBlueprintSummary,
  draftToBlueprintFallback,
  normalizeDraft,
  normalizePreBlueprintSummary
};
