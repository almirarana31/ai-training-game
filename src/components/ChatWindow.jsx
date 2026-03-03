import React, { useState } from 'react'
import { callClaudeSystem, heuristicPromptScore } from '../lib/claude'
import { click, success } from '../lib/sound'

export default function ChatWindow({ onEvaluate }) {
  const [prompt, setPrompt] = useState('')
  const [response, setResponse] = useState(null)
  const [attempts, setAttempts] = useState(0)

  async function submit() {
    setAttempts(a=>a+1)
    click()
    // try Claude first, otherwise use heuristic
    const messages = [{ role: 'user', content: `Evaluate prompt quality: ${prompt}` }]
    const res = await callClaudeSystem({ messages, max_tokens: 200 })
    if (res && res.fallback) {
      const h = heuristicPromptScore(prompt)
      setResponse({ text: h.feedback, score: h.score })
      onEvaluate && onEvaluate({ score: h.score, attempts: attempts + 1, feedback: h.feedback })
      success()
    } else {
      // uses returned text if available
      const text = res?.text || (res?.choices && res.choices[0]?.message?.content) || 'Received.'
      const score = 80
      setResponse({ text, score })
      onEvaluate && onEvaluate({ score, attempts: attempts + 1, feedback: text })
      success()
    }
  }

  return (
    <div className="game-card p-4">
      <div className="text-sm text-gray-200 mb-2">Arcade AI Buddy</div>
      <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={6} className="w-full border p-2 rounded" placeholder="Write your prompt here (include objective, context, format)..." />
      <div className="flex justify-between items-center mt-2">
        <div className="text-xs text-gray-500">{prompt.length} chars</div>
        <div>
          <button onClick={submit} className="arcade-btn">EVALUATE</button>
        </div>
      </div>

      {response && (
        <div className="mt-4 p-3">
          <div className="font-medium">Prompt Quality: {response.score}/100</div>
          <div className="text-sm text-gray-200 mt-1">{response.text}</div>
        </div>
      )}
    </div>
  )
}
