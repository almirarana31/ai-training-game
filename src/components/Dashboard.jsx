import React from 'react'
import { click } from '../lib/sound'

function ModuleCard({ id, title, desc, onEnter }) {
  return (
    <div className="game-card">
      <h3 className="font-bold text-xl" style={{letterSpacing: '1px'}}>{title}</h3>
      <p className="text-sm text-gray-300 my-2">{desc}</p>
      <div className="flex justify-between items-center">
        <div className="text-xs text-gray-400">Playtime: 5–10m</div>
        <button onClick={() => onEnter(id)} className="arcade-btn">PLAY</button>
      </div>
    </div>
  )
}

export default function Dashboard({ profile, progress, onEnterModule, onProfile }) {
  return (
    <div>
      <section className="mb-6 flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Welcome{profile.name ? `, ${profile.name}` : ''}</h2>
          <p className="text-sm text-gray-400">Retro Arcade AI Training</p>
        </div>
        <div>
          <label className="text-sm">Player handle</label>
          <input defaultValue={profile.name} onBlur={(e) => onProfile({ name: e.target.value })} className="ml-2 px-2 py-1 rounded" />
        </div>
      </section>

      <section className="module-grid mt-4">
        <ModuleCard id="module-1" title="Module 1: Prompt Engineering" desc="Write effective AI prompts and detect hallucinations." onEnter={(id) => { click(); onEnterModule(id) }} />
        <ModuleCard id="module-2" title="Module 2: Data Privacy" desc="Decide how to handle customer PII and external APIs." onEnter={(id) => { click(); onEnterModule(id) }} />
        <ModuleCard id="module-3" title="Module 3: Bias, Fairness & Ethics" desc="Review AI-generated shortlist and identify bias." onEnter={(id) => { click(); onEnterModule(id) }} />
      </section>

      <section className="mt-6">
        <div className="game-card p-4">
          <div className="flex items-center justify-between">
            <h4 className="performance-title">Performance</h4>
            <div className="performance-score">
              {progress.compliance}
              <span className="text-xs ml-2" style={{color:'rgba(255,255,255,0.7)'}}>/100</span>
            </div>
          </div>

          <div className="mt-4 performance-metrics grid grid-cols-3 gap-4">
            <div className="metric">
              <div className="metric-label">Risk Exposure</div>
              <div className="metric-value">{progress.risk}</div>
            </div>
            <div className="metric">
              <div className="metric-label">Trust Index</div>
              <div className="metric-value">{progress.trust}</div>
            </div>
            <div className="metric">
              <div className="metric-label">Modules</div>
              <div className="metric-value">{progress.modulesCompleted?.length || 0}</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
