const { chatCompletion } = require("../llm/client");
const { parseModelJson } = require("./json");
const {
  createEmptyDraft,
  createEmptyPreBlueprintSummary,
  draftToBlueprintFallback,
  normalizeDraft,
  normalizePreBlueprintSummary
} = require("./project-contract");
const { chatSystemPrompt, blueprintPrompt, projectGenerationPrompt } = require("./prompts");

async function handleChatTurn({ provider, registries, session, message }) {
  const systemPrompt = chatSystemPrompt(registries);
  const modelOutput = await chatCompletion(provider, [
    { role: "system", content: systemPrompt },
    {
      role: "user",
      content: JSON.stringify(
        {
          currentDraft: session.draft || createEmptyDraft(),
          currentPreBlueprintSummary:
            session.preBlueprintSummary || createEmptyPreBlueprintSummary(),
          currentReadyForBlueprint: Boolean(session.readyForBlueprint),
          userMessage: message
        },
        null,
        2
      )
    }
  ], {
    model: provider.analysisModel || provider.model,
    temperature: 0.2
  });

  const parsed = parseModelJson(modelOutput);
  const mergedDraft = normalizeDraft(session.draft || createEmptyDraft(), parsed.draft || {});
  const preBlueprintSummary = normalizePreBlueprintSummary(
    parsed.preBlueprintSummary ||
      session.preBlueprintSummary ||
      createEmptyPreBlueprintSummary()
  );
  const readyForBlueprint = Boolean(parsed.readyForBlueprint);

  session.messages.push({ role: "user", content: message });
  session.messages.push({ role: "assistant", content: parsed.reply || "" });
  session.draft = mergedDraft;
  session.preBlueprintSummary = preBlueprintSummary;
  session.readyForBlueprint = readyForBlueprint;

  return {
    reply: parsed.reply || "我已经更新了需求草稿。",
    draft: mergedDraft,
    preBlueprintSummary,
    readyForBlueprint
  };
}

async function buildBlueprint({ provider, session }) {
  const modelOutput = await chatCompletion(provider, [
    { role: "system", content: "You are a strict JSON-only project blueprint generator." },
    { role: "user", content: blueprintPrompt(session.draft || createEmptyDraft()) }
  ], {
    model: provider.blueprintModel || provider.model,
    temperature: 0.1
  });

  const blueprint = parseModelJson(modelOutput);
  session.blueprint = blueprint;
  return blueprint;
}

async function buildProjectFiles({ provider, session, schemaHints, validationError, previousAttempt }) {
  const blueprint = session.blueprint || draftToBlueprintFallback(session.draft || createEmptyDraft());

  const modelOutput = await chatCompletion(provider, [
    { role: "system", content: "You are a strict JSON-only low-code project generator." },
    {
      role: "user",
      content: projectGenerationPrompt({
        blueprint,
        schemaHints,
        validationError: validationError || "",
        previousAttempt: previousAttempt || null
      })
    }
  ], {
    model: provider.generationModel || provider.model,
    temperature: 0
  });

  return parseModelJson(modelOutput);
}

module.exports = {
  handleChatTurn,
  buildBlueprint,
  buildProjectFiles
};
