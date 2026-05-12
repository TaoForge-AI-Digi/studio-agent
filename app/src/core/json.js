function extractJsonBlock(text) {
  if (!text) {
    throw new Error("Empty text, cannot extract JSON.");
  }

  const fencedMatch = text.match(/```json\s*([\s\S]*?)```/i) || text.match(/```\s*([\s\S]*?)```/i);
  if (fencedMatch) {
    return fencedMatch[1].trim();
  }

  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return text.slice(firstBrace, lastBrace + 1);
  }

  throw new Error("No JSON block found in model response.");
}

function parseModelJson(text) {
  return JSON.parse(extractJsonBlock(text));
}

module.exports = {
  parseModelJson
};
