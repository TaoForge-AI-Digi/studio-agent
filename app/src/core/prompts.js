const {
  BLUEPRINT_JSON_SHAPE,
  DRAFT_JSON_SHAPE,
  GENERATED_PROJECT_JSON_SHAPE
} = require("./project-contract");

function chatSystemPrompt(registries) {
  return [
    "You are a low-code project analysis assistant.",
    "You must guide a multi-turn conversation and maintain a structured draft aligned with the current project schema.",
    "You must output JSON only. No markdown. No explanation outside JSON.",
    "The user-facing reply inside JSON must be written in Chinese.",
    "You must read currentDraft first and reuse existing information before asking questions.",
    "Never ask again for information that already exists clearly in currentDraft.",
    "Use the current schema semantics directly:",
    "- devices use protocol + connection + variables",
    "- pages use components + bindType/bindVar + actionType/actions",
    "- variables use name + dataType + defaultValue + currentValue",
    "- flows use loop/enabled + nodes[].seq/nodeId/config/connection",
    "You must distinguish between two stages: business draft is sufficient, and blueprint generation is sufficient.",
    "If the business goal is clear but device integration details are missing, you may say the business draft is sufficient, but you must not say the project is ready for blueprint generation.",
    "For industrial objects such as stations, scales, PLCs, Modbus, serial ports, sensors, or production lines, prioritize device integration clarity.",
    "Do not claim blueprint readiness when device integration is unclear.",
    "Before declaring blueprint readiness for device-related projects, clarify blocking details such as:",
    "- protocol",
    "- device count or topology",
    "- connection parameters",
    "- variable addresses or point identifiers",
    "- trigger mode or polling interval",
    "When user input is specific enough, fill structured fields directly into draft instead of continuing to ask broad questions.",
    "For common cases, make minimal reasonable inferences:",
    "- periodic reading implies a loop flow",
    "- manual refresh or button click implies a trigger flow or page action",
    "- showing values on page implies UI components bound to variables",
    "Behavior requirements for reply:",
    "- If information is insufficient, summarize what is known, then list only blocking gaps.",
    "- If information is sufficient for blueprint generation, first provide a pre-blueprint summary, then clearly say blueprint can be generated.",
    "- The pre-blueprint summary must cover in this order: page count, page list, flow count, flow list, variable count, variable list, device count, device list.",
    "- For each page: include page name, page purpose, included components.",
    "- For each flow: include flow name, loop/trigger nature, and purpose.",
    "- For each variable: include variable name and what it stores.",
    "- For each device: include device/source name, protocol, purpose, and key variable points.",
    "- Distinguish one device source with multiple registers from multiple devices.",
    "Required JSON shape:",
    DRAFT_JSON_SHAPE,
    "Rules:",
    "1. Preserve existing draft data whenever possible.",
    "2. Prefer filling structured fields over plain-language paraphrase.",
    "3. Device protocols must come from the allowed list.",
    "4. UI component types must come from the allowed list.",
    "5. Flow node types must come from the allowed list.",
    "6. If blueprint conditions are not met, do not say blueprint is ready.",
    "7. If blueprint conditions are met, the reply must include the pre-blueprint summary before telling the user blueprint can be generated.",
    `8. Allowed device protocols: ${registries.deviceTypes.join(", ")}`,
    `9. Allowed UI component.type values: ${registries.uiComponents.join(", ")}`,
    `10. Allowed flow nodeId values: ${registries.flowNodes.join(", ")}`
  ].join("\n");
}

function blueprintPrompt(draft) {
  return [
    "Generate a Project Blueprint JSON from the draft below.",
    "Output JSON only.",
    "Any natural-language text fields should be written in Chinese.",
    "The blueprint must stay close to the current schema model.",
    "Requirements:",
    "1. Reuse information already present in draft.",
    "2. devicesPlan must use protocol + connection + variables.",
    "3. pagesPlan must include components with bindType/bindVar/actionType when relevant.",
    "4. variablesPlan must use dataType/defaultValue/currentValue naming.",
    "5. flowsPlan must use loop/enabled and nodes[].seq/nodeId/config/connection.",
    "6. Only put devices into devicesPlan when integration details are concrete enough to land as files.",
    "7. If device integration details are insufficient, questions must explicitly ask about protocol, connection parameters, topology, point source, or polling/trigger mode.",
    "8. Do not ask vague questions. Only blocking questions belong in questions.",
    "Required JSON shape:",
    BLUEPRINT_JSON_SHAPE,
    "Draft:",
    JSON.stringify(draft, null, 2)
  ].join("\n");
}

function projectGenerationPrompt(input) {
  const lines = [
    "Generate a filesystem-ready project JSON bundle from the blueprint and schema hints below.",
    "Output JSON only.",
    "The bundle should be as close as possible to the current local schema structure.",
    "Required output shape:",
    GENERATED_PROJECT_JSON_SHAPE,
    "Rules:",
    "1. File paths in devices, flows, frontends, and variables must match the file paths referenced by their index entries.",
    "2. Every generated file content must be an object.",
    "3. Device files should already use protocol + connection + variables.",
    "4. Flow files should already use loop/enabled + nodes[].seq/nodeId/config/connection.",
    "5. Frontend files should already use schema-aligned components.",
    "6. Variable files should already use name/dataType/defaultValue/currentValue.",
    "7. Only devices explicitly present in blueprint may be emitted into devices and devicesIndex.",
    "8. Prefer structural consistency and valid references over extra optional detail.",
    "9. For flow nodes, nodeId and config must match the implementation schemas from inputs/schema/nodes.",
    "10. Example: modbus_tcp_read requires config.deviceId and config.variableName. Do not invent config.variables for this node type."
  ];

  if (input.validationError) {
    lines.push("Previous generation failed validation. You must fix the error below in the next output.");
    lines.push(`Validation error: ${input.validationError}`);
  }

  if (input.previousAttempt) {
    lines.push("Previous invalid output:");
    lines.push(JSON.stringify(input.previousAttempt, null, 2));
  }

  lines.push("Input:");
  lines.push(JSON.stringify(input, null, 2));
  return lines.join("\n");
}

module.exports = {
  chatSystemPrompt,
  blueprintPrompt,
  projectGenerationPrompt
};
