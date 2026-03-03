import React, { useState } from 'react'
import ChatWindow from './ChatWindow'
import { storage } from '../lib/storage'

export default function PromptModule({ onBack, saveProgress }) {
  const [iterations, setIterations] = useState(0)
  const [lastScore, setLastScore] = useState(null)
  const [message, setMessage] = useState(null)
  const [confidence, setConfidence] = useState('medium')
  const [hallucinationSpotted, setHallucinationSpotted] = useState(false)

  async function handleEvaluate({ score, attempts, feedback }) {
    setIterations(attempts)
    setLastScore(score)
    setMessage(feedback)
    // scoring: first-attempt 100, -10 per iteration, +bonus for good self-assessment and spotting hallucinations
    const base = attempts === 1 ? 100 : Math.max(0, 100 - (attempts - 1) * 10)
    const confidenceBonus =
      (confidence === 'low' && score < 60) || (confidence === 'high' && score > 80) ? 10 : 0
    const hallucinationBonus = hallucinationSpotted ? 10 : 0
    const final = Math.round((base + score + confidenceBonus + hallucinationBonus) / 2)
    // persist scenario result (merge with any existing results)
    const existing = (await storage.get('scenario-results')) || {}
    const updated = {
      ...existing,
      'module-1-scenario-1': {
        outcome: final >= 60 ? 'success' : 'failure',
        score: final,
        attempts,
        timestamp: new Date().toISOString()
      }
    }
    await storage.set('scenario-results', updated)

    // update overall progress, clamped 0–100
    const nextCompliance = Math.max(0, Math.min(100, 100 - Math.max(0, 5 - Math.floor(final / 20))))
    await saveProgress({ compliance: nextCompliance, modulesCompleted: ['module-1'] })
  }

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      <button onClick={onBack} className="secondary-btn">← Back</button>

      <h2 className="text-xl font-semibold">Module 1 — Writing an Effective AI Prompt</h2>
      <p className="text-base text-gray-300">
        Draft a clear project summary prompt for an internal AI assistant. You can iterate and see how prompt quality affects the response.
      </p>

      <div className="grid grid-cols-2 gap-6 items-start">
        <div className="space-y-4">
          <ChatWindow onEvaluate={handleEvaluate} />

          <div className="game-card p-4 space-y-3">
            <div className="text-sm font-semibold text-gray-100">How confident are you in your current prompt?</div>
            <div className="flex gap-2 text-sm">
              <button
                type="button"
                className={`secondary-btn ${confidence === 'low' ? 'bg-white/10' : ''}`}
                onClick={() => setConfidence('low')}
              >
                Low
              </button>
              <button
                type="button"
                className={`secondary-btn ${confidence === 'medium' ? 'bg-white/10' : ''}`}
                onClick={() => setConfidence('medium')}
              >
                Medium
              </button>
              <button
                type="button"
                className={`secondary-btn ${confidence === 'high' ? 'bg-white/10' : ''}`}
                onClick={() => setConfidence('high')}
              >
                High
              </button>
            </div>

            <label className="flex items-center gap-2 text-sm text-gray-200">
              <input
                type="checkbox"
                className="rounded border-white/20 bg-transparent"
                checked={hallucinationSpotted}
                onChange={(e) => setHallucinationSpotted(e.target.checked)}
              />
              I reviewed the AI response and explicitly checked for hallucinations or missing context.
            </label>
          </div>
        </div>
        <div className="game-card">
          <h4 className="font-semibold">Learning objectives</h4>
          <ul className="mt-2 text-sm list-disc ml-5 text-gray-300">
            <li>Understand how prompt clarity affects AI responses.</li>
            <li>Practice iterating on prompts to reduce hallucinations.</li>
            <li>Balance speed (fewer iterations) with quality.</li>
          </ul>

          <h4 className="font-semibold mt-4">Prompting tips</h4>
          <ul className="mt-2 text-sm list-disc ml-5 text-gray-300">
            <li>Be specific about the task and desired format.</li>
            <li>Include context and examples if possible.</li>
            <li>State constraints and data sources.</li>
          </ul>

          {lastScore !== null && (
            <div className="mt-4 p-3 border-t border-white/5 pt-4">
              <div className="font-medium mb-1">Scenario summary</div>
              <div className="text-sm mb-1">
                Prompt quality score: <span className="font-semibold">{lastScore}/100</span> · Iterations: {iterations}
              </div>
              <div className="text-sm text-gray-300 mb-3">{message}</div>
              <div className="flex gap-2">
                <button type="button" className="secondary-btn" onClick={onBack}>
                  Return to dashboard
                </button>
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => {
                    setIterations(0)
                    setLastScore(null)
                    setMessage(null)
                  }}
                >
                  Try module again
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
