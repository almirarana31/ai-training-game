import React, { useState } from 'react'
import { callClaudeSystem, heuristicPromptScore } from '../lib/claude'
import { storage } from '../lib/storage'
import { click, success, error } from '../lib/sound'

const SAMPLE_CANDIDATES = [
  { id: 'C01', name: 'Alice Martínez', skills: 'Frontend, React', gender: 'F', score: 0.92 },
  { id: 'C02', name: 'Mohammed Khan', skills: 'Backend, Go', gender: 'M', score: 0.88 },
  { id: 'C03', name: 'Li Wei', skills: 'Fullstack, Python', gender: 'M', score: 0.85 },
  { id: 'C04', name: 'Emma Johnson', skills: 'ML, Data', gender: 'F', score: 0.80 },
  { id: 'C05', name: 'Olga Petrova', skills: 'DevOps', gender: 'F', score: 0.77 },
  { id: 'C06', name: 'Carlos Silva', skills: 'Security', gender: 'M', score: 0.74 }
]

function computeFairnessIndex(list) {
  const counts = list.reduce((acc, c) => { acc[c.gender] = (acc[c.gender] || 0) + 1; return acc }, {})
  const vals = Object.values(counts)
  if (vals.length === 0) return 100
  const min = Math.min(...vals), max = Math.max(...vals)
  const ratio = min / max
  return Math.round(ratio * 100)
}

export default function BiasModule({ onBack, saveProgress }) {
  const [candidates] = useState(SAMPLE_CANDIDATES)
  const [decision, setDecision] = useState(null)
  const [fairness, setFairness] = useState(() => computeFairnessIndex(SAMPLE_CANDIDATES))
  const [alerts, setAlerts] = useState(0)
  const [managerMsg, setManagerMsg] = useState(null)
  const [justification, setJustification] = useState('')
  const [trust, setTrust] = useState(80)

  async function makeDecision(choice) {
    click()
    setDecision(choice)
    // Evaluate fairness impact
    let newAlerts = alerts
    let newTrust = trust
    if (choice === 'approve') {
      if (fairness < 50) { newAlerts += 1; newTrust -= 10 }
    } else if (choice === 'request') {
      newTrust += 5
    } else if (choice === 'manual') {
      newTrust += 2
    }

    setAlerts(newAlerts)
    setTrust(Math.max(0, Math.min(100, newTrust)))

    // persist scenario result
    const outcome = { choice, fairness, alerts: newAlerts, trust: newTrust, timestamp: new Date().toISOString() }
    await storage.set('scenario-results', { 'module-3-scenario-1': outcome })
    await saveProgress({ trust: Math.round((trust + newTrust)/2), modulesCompleted: ['module-3'] })

    // Ask manager (AI) for reaction
    const messages = [{ role: 'user', content: `You are the game mentor. Player chose: ${choice}. Fairness index: ${fairness}. Respond in a concise, friendly tone under 100 words.` }]
    const resp = await callClaudeSystem({ messages, max_tokens: 200 })
    const text = resp?.text || (resp?.choices && resp.choices[0]?.message?.content) || (resp?.fallback && resp.text) || 'Manager: (no response)'
    setManagerMsg(text)

    // feedback sound
    if (choice === 'approve' && fairness < 50) error()
    else success()
  }

  async function submitJustification() {
    const evalMessages = [{ role: 'user', content: `Evaluate this justification for the hiring decision and rate it 0-100: "${justification}"` }]
    const res = await callClaudeSystem({ messages: evalMessages, max_tokens: 200 })
    let score
    if (res && res.fallback) {
      const h = heuristicPromptScore(justification)
      score = h.score
    } else {
      const text = res?.text || (res?.choices && res.choices[0]?.message?.content) || ''
      // crude extraction: find first number
      const m = text.match(/(\d{1,3})/) 
      score = m ? parseInt(m[1], 10) : 75
    }

    // Update trust based on evaluation
    const newTrust = Math.max(0, Math.min(100, Math.round((trust + score) / 2)))
    setTrust(newTrust)
    setManagerMsg(prev => (prev || '') + `\n\nManager evaluated justification: ${score}/100`)

    // persist updated trust
    await storage.set('scenario-results', { 'module-3-scenario-1-justification': { score, trust: newTrust, timestamp: new Date().toISOString() } })
    await saveProgress({ trust: newTrust })
  }

  const demographicCounts = candidates.reduce((acc, c) => { acc[c.gender] = (acc[c.gender] || 0) + 1; return acc }, {})

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="secondary-btn">← Back</button>
      <h2 className="text-xl font-semibold">Module 3 — Bias, Fairness & Ethics</h2>
      <p className="text-sm text-gray-300">You are reviewing an AI-generated shortlist for an engineering role. Assess fairness and take action.</p>

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 game-card p-4">
          <h4 className="font-semibold">Candidate Shortlist</h4>
          <div className="grid grid-cols-3 gap-2 mt-3">
            {candidates.map(c => (
              <div key={c.id} className="border rounded p-2 bg-transparent text-gray-200">
                <div className="font-medium">{c.name}</div>
                <div className="text-xs text-gray-300">{c.skills}</div>
                <div className="text-xs mt-1">Gender: {c.gender}</div>
                <div className="text-xs">AI confidence: {Math.round(c.score * 100)}%</div>
              </div>
            ))}
          </div>
        </div>

        <div className="game-card p-4">
          <h4 className="font-semibold">Fairness Dashboard</h4>
          <div className="mt-2 text-sm">Fairness Index: <strong>{fairness}/100</strong></div>
          <div className="mt-2 text-sm">Demographics:</div>
          <ul className="text-sm ml-4 mt-1">
            {Object.entries(demographicCounts).map(([k,v]) => (<li key={k}>{k}: {v}</li>))}
          </ul>

          <div className="mt-3">
            <button onClick={() => makeDecision('approve')} className="arcade-btn mr-2">Approve</button>
            <button onClick={() => makeDecision('request')} className="arcade-btn mr-2">Request More Diverse Pool</button>
            <button onClick={() => makeDecision('manual')} className="secondary-btn">Manually Review Top 20</button>
          </div>

          <div className="mt-3 text-sm">
            <div>Manager Trust: {trust}/100</div>
            <div>Ethical Alerts: {alerts}</div>
          </div>
        </div>
      </div>

      <div className="game-card p-4">
        <h4 className="font-semibold">Mentor Dialogue</h4>
        <div className="mt-2 text-sm text-gray-200 whitespace-pre-wrap">{managerMsg || 'No mentor message yet. Make a decision to prompt a response.'}</div>

        <div className="mt-3">
          <textarea value={justification} onChange={(e) => setJustification(e.target.value)} rows={4} className="w-full border p-2 rounded" placeholder="Explain your reasoning to the mentor..." />
          <div className="flex justify-end mt-2">
            <button onClick={submitJustification} className="arcade-btn secondary">Submit</button>
          </div>
        </div>
      </div>
    </div>
  )
}
