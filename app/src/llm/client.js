async function chatCompletion(provider, messages, options = {}) {
  if (!provider) {
    throw new Error("No active LLM provider configured.");
  }

  if (provider.type !== "openai-compatible") {
    throw new Error(`Unsupported provider type: ${provider.type}`);
  }

  if (!provider.baseUrl) {
    throw new Error("Provider baseUrl is empty.");
  }

  if (!provider.apiKey) {
    throw new Error("Provider apiKey is empty.");
  }

  const model = options.model || provider.model;
  if (!model) {
    throw new Error("Provider model is empty.");
  }

  const timeoutMs = Number(options.timeoutMs || provider.timeoutMs) || 60000;
  const temperature = typeof options.temperature === "number" ? options.temperature : 0.3;

  const response = await fetch(`${provider.baseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${provider.apiKey}`
    },
    body: JSON.stringify({
      model,
      temperature,
      messages
    })
  });

  try {
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`LLM request failed: ${response.status} ${text}`);
    }

    const data = await response.json();
    const content = data &&
      data.choices &&
      data.choices[0] &&
      data.choices[0].message &&
      data.choices[0].message.content;

    if (!content) {
      throw new Error("LLM response content is empty.");
    }

    return content;
  } catch (error) {
    if (error && error.name === "TimeoutError") {
      throw new Error(`LLM request timed out after ${timeoutMs}ms.`);
    }

    if (error && error.name === "AbortError") {
      throw new Error(`LLM request aborted after ${timeoutMs}ms.`);
    }

    throw error;
  }
}

async function testProviderConnection(provider) {
  const content = await chatCompletion(provider, [
    {
      role: "user",
      content: "Reply with OK only."
    }
  ], {
    model: provider.model
  });

  return {
    ok: true,
    reply: content
  };
}

module.exports = {
  chatCompletion,
  testProviderConnection
};
