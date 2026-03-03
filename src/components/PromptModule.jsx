import React, { useState } from 'react'
import ChatWindow from './ChatWindow'
import { storage } from '../lib/storage'

export default function PromptModule({ onBack, saveProgress }) {
  const [iterations, setIterations] = useState(0)
  const [lastScore, setLastScore] = useState(null)
  const [message, setMessage] = useState(null)

  async function handleEvaluate({ score, attempts, feedback }) {
    setIterations(attempts)
    setLastScore(score)
    setMessage(feedback)
    // scoring: first-attempt 100, -10 per iteration
    const base = attempts === 1 ? 100 : Math.max(0, 100 - (attempts - 1) * 10)
    const final = Math.round((base + score) / 2)
    // persist scenario result
    await storage.set('scenario-results', { 'module-1-scenario-1': { outcome: final >= 60 ? 'success' : 'failure', score: final, attempts } })
    await saveProgress({ compliance: 100 - Math.max(0, 5 - Math.floor(final/20)), modulesCompleted: ['module-1'] })
  }

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="secondary-btn">← Back</button>

      <h2 className="text-xl font-semibold">Module 1 — Writing an Effective AI Prompt</h2>
      <p className="text-sm text-gray-300">Draft a clear prompt to extract a project summary. Use the assistant to evaluate and iterate.</p>

      <div className="grid grid-cols-2 gap-4">
        <ChatWindow onEvaluate={handleEvaluate} />
        <div className="game-card">
          <h4 className="font-semibold">Tips</h4>
          <ul className="mt-2 text-sm list-disc ml-5 text-gray-300">
            <li>Be specific about the task and desired format.</li>
            <li>Include context and examples if possible.</li>
            <li>State constraints and data sources.</li>
          </ul>

          {lastScore !== null && (
            <div className="mt-4 p-3">
              <div className="font-medium">Result</div>
              <div className="text-sm">Score: {lastScore} — Iterations: {iterations}</div>
              <div className="text-sm text-gray-300 mt-1">{message}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
