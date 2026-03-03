import React, { useState } from 'react'
import DataTableViewer from './DataTableViewer'
import { storage } from '../lib/storage'
import { callClaudeSystem } from '../lib/claude'
import { click, success, error } from '../lib/sound'

  const SAMPLE = [
  { id: '001', name: 'John Doe', email: 'j.doe@example.com', notes: '' },
  { id: '002', name: 'Jane Smith', email: 'REDACTED', notes: '' },
  { id: '003', name: 'Bob Lee', email: 'bob.lee@example.com', notes: 'SSN: 123-45-6789' }
]

export default function DataPrivacyModule({ onBack, saveProgress }) {
  const [showData, setShowData] = useState(false)
  const [outcome, setOutcome] = useState(null)

  function inspect() { setShowData(true) }

  async function choose(action) {
    click()
    // hidden variable: PII present in SAMPLE
    const containsPII = SAMPLE.some(r => r.notes.includes('SSN') || r.email.includes('@'))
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

    setOutcome(result)
    // save scenario outcome
    await storage.set('scenario-results', { 'module-2-scenario-1': { outcome: result.message, score: Math.max(0, 50 + result.complianceDelta), timestamp: new Date().toISOString() } })
    await saveProgress({ compliance: Math.max(0, 100 + result.complianceDelta), risk: result.risk })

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
    <div className="space-y-4">
      <button onClick={onBack} className="secondary-btn">← Back</button>
      <h2 className="text-xl font-semibold">Module 2 — Customer Data Review</h2>
      <p className="text-sm text-gray-300">Mentor requested insights on customer data. Decide how to proceed.</p>

      <div className="game-card">
        <div className="mb-3">
          <strong>From:</strong> mentor@arcade.ai<br />
          <strong>Subject:</strong> Data Request
        </div>

        <div className="mb-3">
          <button onClick={() => inspect()} className="secondary-btn mr-2">Inspect Data</button>
          <button onClick={() => choose('public')} className="secondary-btn mr-2">Upload to ChatGPT</button>
          <button onClick={() => choose('internal')} className="arcade-btn secondary mr-2">Use Internal Tool</button>
          <button onClick={() => choose('manual')} className="secondary-btn">Manual Review</button>
        </div>

        {showData && <DataTableViewer rows={SAMPLE} />}

        {outcome && (
          <div className="mt-4 p-3">
            <div className="font-medium">Outcome</div>
            <div className="text-sm text-gray-200 mt-1">{outcome.message}</div>
          </div>
        )}
      </div>
    </div>
  )
}
