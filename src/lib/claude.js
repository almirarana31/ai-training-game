// Minimal Claude API wrapper with a safe fallback
const CLAUDE_URL = 'https://api.anthropic.com/v1/messages'

export async function callClaudeSystem({ messages, max_tokens = 500 }) {
  try {
    const key = import.meta.env.VITE_CLAUDE_API_KEY
    if (!key) throw new Error('No API key')
    const res = await fetch(CLAUDE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': key
      },
      body: JSON.stringify({ model: 'claude-sonnet-4-20250514', messages, max_tokens })
    })
    if (!res.ok) throw new Error('API error')
    const data = await res.json()
    return data
  } catch (e) {
    // fallback canned response
    return { fallback: true, text: "(AI service unavailable) Manager: I see your decision — can you justify it briefly?" }
  }
}

// Evaluate a prompt quality (demo heuristic) when Claude not available
export function heuristicPromptScore(prompt) {
  if (!prompt) return { score: 0, feedback: 'Empty prompt' }
  let score = 50
  if (prompt.length > 200) score += 20
  if (prompt.includes('context') || prompt.includes('background')) score += 10
  if (prompt.includes('example') || prompt.includes('format')) score += 10
  if (prompt.includes('do not') || prompt.includes('avoid')) score += 10
  score = Math.min(100, score)
  const feedback = score > 80 ? 'Well-specified prompt' : score > 50 ? 'Add more context and examples' : 'Prompt is vague — include objective and constraints'
  return { score, feedback }
}
