// Lightweight AI wrapper: prefer Claude if configured, else OpenAI, else fallback
function detectProvider() {
  const claudeKey = import.meta.env.VITE_CLAUDE_API_KEY
  const openaiKey = import.meta.env.VITE_OPENAI_API_KEY
  if (claudeKey) return 'claude'
  if (openaiKey) return 'openai'
  return 'local'
}

async function callOpenAI({ messages, model = 'gpt-3.5-turbo', temperature = 0.2, max_tokens = 512 }) {
  const key = import.meta.env.VITE_OPENAI_API_KEY
  if (!key) throw new Error('No OpenAI API key (set VITE_OPENAI_API_KEY)')
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model, messages, temperature, max_tokens })
  })
  if (!res.ok) {
    const txt = await res.text()
    throw new Error(`OpenAI error: ${res.status} ${txt}`)
  }
  const data = await res.json()
  const text = data?.choices?.[0]?.message?.content || data?.choices?.[0]?.text || ''
  return { ok: true, text, raw: data }
}

async function callClaude({ messages, model = 'claude-sonnet-4-20250514', max_tokens = 512 }) {
  const key = import.meta.env.VITE_CLAUDE_API_KEY
  const url = import.meta.env.VITE_CLAUDE_API_URL || 'https://api.anthropic.com/v1/complete'
  if (!key) throw new Error('No Claude API key (set VITE_CLAUDE_API_KEY)')
  // Many Claude endpoints vary; we send a simple JSON payload and hope the environment matches.
  const body = { model, messages, max_tokens }
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': key },
    body: JSON.stringify(body)
  })
  if (!res.ok) {
    const txt = await res.text()
    throw new Error(`Claude error: ${res.status} ${txt}`)
  }
  const data = await res.json()
  // Try common response shapes
  const text = data?.completion || data?.output || (data?.response ? data.response : '')
  return { ok: true, text, raw: data }
}

// Fallback demonstrative response when no API keys are configured
function localFallback({ messages }) {
  const last = Array.isArray(messages) ? messages[messages.length - 1] : null
  const promptText = last?.content || last?.text || (typeof last === 'string' ? last : '')
  const reply = `Simulated AI: I received your message (${promptText.slice(0, 120)}). Set VITE_OPENAI_API_KEY or VITE_CLAUDE_API_KEY to call a real model.`
  return { ok: true, text: reply, raw: { simulated: true } }
}

export async function aiChat({ messages, model, temperature, max_tokens } = {}) {
  const provider = detectProvider()
  try {
    if (provider === 'openai') return await callOpenAI({ messages, model, temperature, max_tokens })
    if (provider === 'claude') return await callClaude({ messages, model, max_tokens })
    return localFallback({ messages })
  } catch (e) {
    return { ok: false, error: e.message || String(e) }
  }
}

// Legacy helper kept for compatibility with earlier usage
export async function callClaudeSystem(opts) {
  // If Claude is available, call it; otherwise route to aiChat which may use OpenAI or fallback
  return await aiChat(opts)
}

// Evaluate a prompt quality (demo heuristic)
export function heuristicPromptScore(prompt) {
  if (!prompt) return { score: 0, feedback: 'Empty prompt' }
  let score = 50
  if (prompt.length > 200) score += 20
  if (/(context|background)/i.test(prompt)) score += 10
  if (/(example|format)/i.test(prompt)) score += 10
  if (/(do not|avoid)/i.test(prompt)) score += 10
  score = Math.min(100, score)
  const feedback = score > 80 ? 'Well-specified prompt' : score > 50 ? 'Add more context and examples' : 'Prompt is vague — include objective and constraints'
  return { score, feedback }
}

export default { aiChat, callClaudeSystem, heuristicPromptScore }
