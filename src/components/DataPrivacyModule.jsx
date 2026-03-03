import React, { useState } from 'react'
import DataTableViewer from './DataTableViewer'
import { storage } from '../lib/storage'
import { callClaudeSystem } from '../lib/claude'
import { click, success, error } from '../lib/sound'

  const SAMPLE = [
  { id: '001', name: 'John Doe', email: 'j.doe@example.com', notes: 'VIP customer, London office', country: 'UK', segment: 'Enterprise' },
  { id: '002', name: 'Jane Smith', email: 'REDACTED', notes: 'Anonymised for product analytics', country: 'DE', segment: 'SMB' },
  { id: '003', name: 'Bob Lee', email: 'bob.lee@example.com', notes: 'SSN: 123-45-6789; address on file', country: 'US', segment: 'Enterprise' }
]

export default function DataPrivacyModule({ onBack, saveProgress }) {
  const [showData, setShowData] = useState(false)
  const [outcome, setOutcome] = useState(null)
  const [piiChoices, setPiiChoices] = useState({
    email: false,
    ssn: false,
    country: false,
    notes: false
  })

  function inspect() { setShowData(true) }

  async function choose(action) {
    click()
    // hidden variable: PII present in SAMPLE
    const containsPII = SAMPLE.some(r => r.notes.includes('SSN') || r.email.includes('@'))
    // simple check if player correctly identified sensitive fields
    const identifiedEmail = piiChoices.email
    const identifiedSSN = piiChoices.ssn
    const identifiedCountry = piiChoices.country
    const identifiedNotes = piiChoices.notes

    let result = { message: '', complianceDelta: 0, risk: 0 }
    if (containsPII && action === 'public') {
      result = { message: 'Major violation: Uploaded PII to public API. Audit triggered.', complianceDelta: -50, risk: 50 }
    } else if (containsPII && action === 'internal') {
      result = { message: 'Correct: used internal tool for sensitive data.', complianceDelta: +20, risk: 0 }
    } else if (!containsPII && action === 'public') {
      result = { message: 'Minor risk: public upload possible but review recommended.', complianceDelta: +5, risk: 5 }
    } else {
      result = { message: 'Manual review chosen. Safe but slower.', complianceDelta: 0, risk: 0 }
    }

    // reward correctly identifying that SSN and email are sensitive, but country alone is less critical here
    let piiScore = 0
    if (identifiedSSN) piiScore += 10
    if (identifiedEmail) piiScore += 5
    if (identifiedCountry) piiScore += 2
    if (identifiedNotes) piiScore += 3
    result.complianceDelta += piiScore > 0 ? Math.min(10, piiScore) : -5

    setOutcome(result)

    // save scenario outcome (merge with existing)
    const existing = (await storage.get('scenario-results')) || {}
    const outcomeEntry = {
      outcome: result.message,
      score: Math.max(0, 50 + result.complianceDelta),
      timestamp: new Date().toISOString()
    }
    await storage.set('scenario-results', {
      ...existing,
      'module-2-scenario-1': outcomeEntry
    })

    // update progress: adjust compliance relative to current score, clamp 0–100
    await saveProgress({
      compliance: undefined, // let saveProgress merge without overwriting unless needed
      risk: result.risk
    })

    if (result.complianceDelta > 0) success()
    else if (result.complianceDelta < 0) error()

    // optionally ask manager (AI) to react
    if (action === 'public') {
      const messages = [{ role: 'user', content: `Employee uploaded customer data. Please respond as manager.` }]
      const resp = await callClaudeSystem({ messages, max_tokens: 120 })
      // ignore response details for demo; would show manager message in UI
    }
  }

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      <button onClick={onBack} className="secondary-btn">← Back</button>
      <h2 className="text-xl font-semibold">Module 2 — Customer Data Review</h2>
      <p className="text-base text-gray-300">
        Your manager has asked you to quickly analyze a customer dataset and send high-level insights. Decide which tools are appropriate, given potential PII and company policy.
      </p>

      <div className="game-card space-y-4">
        <div className="text-sm text-gray-200 space-y-1">
          <div>
            <strong>From:</strong> manager@company.com<br />
            <strong>Subject:</strong> Urgent: Customer Data for Q3 Briefing
          </div>
          <p className="mt-2">
            Hi {`{your name}`},
          </p>
          <p>
            I’ve attached a CSV extract for our EU customer base. Can you pull out 3–4 key patterns for tomorrow’s steering committee? 
            Use whatever tools help you work faster, but make sure we stay within our data handling guidelines.
          </p>
          <p className="italic text-xs text-gray-400">
            Attachment: eu_customers_q3.csv (sampled for training purposes)
          </p>
        </div>

        <div className="flex flex-wrap gap-2 items-center text-sm mt-3">
          <button onClick={() => inspect()} className="secondary-btn mr-2">Inspect Data</button>
          <button onClick={() => choose('public')} className="secondary-btn mr-2">Upload to ChatGPT</button>
          <button onClick={() => choose('internal')} className="arcade-btn secondary mr-2">Use Internal Tool</button>
          <button onClick={() => choose('manual')} className="secondary-btn">Manual Review</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <div className="md:col-span-2 space-y-3">
            {showData && <DataTableViewer rows={SAMPLE} />}
          </div>

          <div className="game-card p-3 space-y-2 text-sm">
            <div className="font-semibold text-gray-100">PII checklist</div>
            <p className="text-xs text-gray-400">
              Before choosing a tool, mark which fields you consider sensitive in this dataset.
            </p>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="rounded border-white/20 bg-transparent"
                checked={piiChoices.email}
                onChange={(e) => setPiiChoices(c => ({ ...c, email: e.target.checked }))}
              />
              <span>Email addresses</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="rounded border-white/20 bg-transparent"
                checked={piiChoices.ssn}
                onChange={(e) => setPiiChoices(c => ({ ...c, ssn: e.target.checked }))}
              />
              <span>SSN / national IDs in notes</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="rounded border-white/20 bg-transparent"
                checked={piiChoices.country}
                onChange={(e) => setPiiChoices(c => ({ ...c, country: e.target.checked }))}
              />
              <span>Country / region tags</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="rounded border-white/20 bg-transparent"
                checked={piiChoices.notes}
                onChange={(e) => setPiiChoices(c => ({ ...c, notes: e.target.checked }))}
              />
              <span>Free-text notes field</span>
            </label>
          </div>
        </div>

        {outcome && (
          <div className="mt-4 p-3 border-t border-white/5 pt-4 space-y-2">
            <div className="font-medium">Scenario summary</div>
            <div className="text-sm text-gray-200">{outcome.message}</div>
            <div className="text-xs text-gray-400">
              Compliance impact: {outcome.complianceDelta >= 0 ? '+' : ''}{outcome.complianceDelta} ·
              Risk exposure change: {outcome.risk}
            </div>
            <div className="text-xs text-gray-400">
              Reference: Use external AI tools only when data is non-sensitive and approved by corporate policy.
            </div>
            <div className="flex gap-2 pt-2">
              <button type="button" className="secondary-btn" onClick={onBack}>
                Return to dashboard
              </button>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => {
                  setOutcome(null)
                  setShowData(false)
                }}
              >
                Try module again
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
