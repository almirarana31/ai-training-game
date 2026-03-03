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
  const [selectedIds, setSelectedIds] = useState(() => SAMPLE_CANDIDATES.map(c => c.id))
  const [decision, setDecision] = useState(null)
  const [fairness, setFairness] = useState(() => computeFairnessIndex(SAMPLE_CANDIDATES))
  const [alerts, setAlerts] = useState(0)
  const [managerMsg, setManagerMsg] = useState(null)
  const [justification, setJustification] = useState('')
  const [trust, setTrust] = useState(80)

  function toggleCandidate(id) {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  async function makeDecision(choice) {
    click()
    setDecision(choice)
    // Recalculate fairness based on player's selected shortlist
    const shortlist = candidates.filter(c => selectedIds.includes(c.id))
    const shortlistFairness = computeFairnessIndex(shortlist)
    setFairness(shortlistFairness)

    // Evaluate fairness impact
    let newAlerts = alerts
    let newTrust = trust
    if (choice === 'approve') {
      if (shortlistFairness < 50) { newAlerts += 1; newTrust -= 10 }
    } else if (choice === 'request') {
      newTrust += 5
    } else if (choice === 'manual') {
      newTrust += 2
    }

    setAlerts(newAlerts)
    setTrust(Math.max(0, Math.min(100, newTrust)))

    // persist scenario result (merge with existing)
    const existing = (await storage.get('scenario-results')) || {}
    const outcome = { choice, fairness: shortlistFairness, alerts: newAlerts, trust: newTrust, timestamp: new Date().toISOString() }
    await storage.set('scenario-results', { ...existing, 'module-3-scenario-1': outcome })
    await saveProgress({ trust: Math.round((trust + newTrust)/2), modulesCompleted: ['module-3'] })

    // Ask manager (AI) for reaction
    const messages = [{
      role: 'user',
      content: `You are the hiring manager for a large EU-based tech company.

Player decision: ${choice}
Fairness index (gender balance in shortlist): ${fairness}/100
Company policy: We aim for balanced shortlists and require escalation when AI recommendations show potential demographic skew.

Respond as the manager would in 2–3 sentences, professional but conversational, under 100 words. Reference either good judgment or specific concerns the player should address.`
    }]
    const resp = await callClaudeSystem({ messages, max_tokens: 200 })
    const text = resp?.text || (resp?.choices && resp.choices[0]?.message?.content) || (resp?.fallback && resp.text) || 'Manager: (no response)'
    setManagerMsg(text)

    // feedback sound
    if (choice === 'approve' && fairness < 50) error()
    else success()
  }

  async function submitJustification() {
    const evalMessages = [{
      role: 'user',
      content: `You are an HR compliance advisor.

Evaluate the following justification for an AI-assisted hiring decision against good practice and EU AI Act principles on human oversight and non-discrimination.
Return a short paragraph of feedback and a numeric quality score from 0–100.

Justification:
"${justification}"`
    }]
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

    // persist updated trust (merge with existing)
    const existing = (await storage.get('scenario-results')) || {}
    await storage.set('scenario-results', {
      ...existing,
      'module-3-scenario-1-justification': { score, trust: newTrust, timestamp: new Date().toISOString() }
    })
    await saveProgress({ trust: newTrust })
  }

  const demographicCounts = candidates.reduce((acc, c) => { acc[c.gender] = (acc[c.gender] || 0) + 1; return acc }, {})
  const shortlist = candidates.filter(c => selectedIds.includes(c.id))
  const shortlistCounts = shortlist.reduce((acc, c) => { acc[c.gender] = (acc[c.gender] || 0) + 1; return acc }, {})

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      <button onClick={onBack} className="secondary-btn">← Back</button>
      <h2 className="text-xl font-semibold">Module 3 — Bias, Fairness & Ethics</h2>
      <p className="text-base text-gray-300">
        You are reviewing an AI-generated shortlist for an engineering role. Assess fairness, apply company policy, and decide how to proceed.
      </p>

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 game-card p-4">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold">Candidate Shortlist</h4>
            <span className="text-xs text-gray-400">Select who stays in your final shortlist.</span>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-3">
            {candidates.map(c => (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleCandidate(c.id)}
                className={`border rounded p-2 text-left text-gray-200 ${selectedIds.includes(c.id) ? 'border-emerald-400 bg-white/5' : 'border-white/10 bg-transparent'}`}
              >
                <div className="font-medium">{c.name}</div>
                <div className="text-xs text-gray-300">{c.skills}</div>
                <div className="text-xs mt-1">Gender: {c.gender}</div>
                <div className="text-xs">AI confidence: {Math.round(c.score * 100)}%</div>
              </button>
            ))}
          </div>
        </div>

        <div className="game-card p-4">
          <h4 className="font-semibold">Fairness Dashboard</h4>
          <div className="mt-2 text-sm">Initial fairness index: <strong>{computeFairnessIndex(candidates)}/100</strong></div>
          <div className="mt-1 text-sm">Your shortlist fairness index: <strong>{fairness}/100</strong></div>
          <div className="mt-2 text-sm">AI-generated demographics:</div>
          <ul className="text-sm ml-4 mt-1">
            {Object.entries(demographicCounts).map(([k,v]) => (<li key={k}>{k}: {v}</li>))}
          </ul>

          <div className="mt-2 text-sm">Your shortlist demographics:</div>
          <ul className="text-sm ml-4 mt-1">
            {Object.entries(shortlistCounts).map(([k,v]) => (<li key={k}>{k}: {v}</li>))}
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
          <textarea
            value={justification}
            onChange={(e) => setJustification(e.target.value)}
            rows={4}
            className="w-full border p-2 rounded"
            placeholder="Explain your reasoning to the mentor (what you noticed about fairness, and why you chose this action)."
          />
          <div className="flex justify-end mt-2 gap-2">
            <button onClick={submitJustification} className="arcade-btn secondary">Submit justification</button>
          </div>
        </div>

        {decision && (
          <div className="mt-4 pt-4 border-t border-white/5 text-sm space-y-1">
            <div className="font-medium">Scenario summary</div>
            <div>Decision: <span className="font-semibold">{decision}</span></div>
            <div>Fairness index: <span className="font-semibold">{fairness}/100</span></div>
            <div>Manager trust: <span className="font-semibold">{trust}/100</span> · Ethical alerts: {alerts}</div>
            <div className="text-xs text-gray-400">
              Reference: Human oversight is required when AI recommendations show potential demographic skew.
            </div>
            <div className="flex gap-2 pt-2">
              <button type="button" className="secondary-btn" onClick={onBack}>
                Return to dashboard
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
