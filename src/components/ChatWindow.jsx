import React, { useState } from 'react'
import { callClaudeSystem, heuristicPromptScore } from '../lib/claude'
import { click, success, error as sfxError } from '../lib/sound'

export default function ChatWindow({ onEvaluate }) {
  const [prompt, setPrompt] = useState('')
  const [response, setResponse] = useState(null)
  const [attempts, setAttempts] = useState(0)
  const [loading, setLoading] = useState(false)
  const [errMsg, setErrMsg] = useState(null)

  async function submit() {
    setErrMsg(null)
    if (!prompt || prompt.trim().length < 20) {
      setErrMsg('Please provide a more detailed prompt (at least 20 characters).')
      sfxError()
      return
    }
    setLoading(true)
    setAttempts(a => a + 1)
    click()
    try {
      const messages = [{ role: 'user', content: `Evaluate prompt quality: ${prompt}` }]
      const res = await callClaudeSystem({ messages, max_tokens: 200 })
      if (!res || res.fallback) {
        const h = heuristicPromptScore(prompt)
        setResponse({ text: h.feedback, score: h.score })
        onEvaluate && onEvaluate({ score: h.score, attempts: attempts + 1, feedback: h.feedback })
        success()
      } else if (res.ok === false) {
        setErrMsg(res.error || 'AI service error')
        sfxError()
      } else {
        const text = res?.text || (res?.choices && res.choices[0]?.message?.content) || 'Received.'
        const score = res?.score || 80
        setResponse({ text, score })
        onEvaluate && onEvaluate({ score, attempts: attempts + 1, feedback: text })
        success()
      }
    } catch (e) {
      setErrMsg(e.message || 'Unknown error')
      sfxError()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="game-card p-4">
      <div className="text-sm text-gray-200 mb-2">Arcade AI Buddy</div>
      <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={6} className="w-full border p-2 rounded" placeholder="Write your prompt here (include objective, context, format)..." />
      <div className="flex justify-between items-center mt-2">
        <div className="text-xs text-gray-500">{prompt.length} chars</div>
        <div>
          <button onClick={submit} className="arcade-btn" disabled={loading}>{loading ? 'Checking...' : 'EVALUATE'}</button>
        </div>
      </div>

      {errMsg && <div className="mt-3 text-sm text-red-400">{errMsg}</div>}

      {response && (
        <div className="mt-4 p-3">
          <div className="font-medium">Prompt Quality: {response.score}/100</div>
          <div className="text-sm text-gray-200 mt-1">{response.text}</div>
        </div>
      )}
    </div>
  )
}
