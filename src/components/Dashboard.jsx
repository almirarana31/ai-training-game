import React from 'react'
import { click } from '../lib/sound'

function ModuleCard({ id, title, desc, completed, onEnter }) {
  const statusLabel = completed ? 'Completed' : 'Not started'
  const statusColor = completed ? 'text-emerald-300' : 'text-gray-400'
  const stars = completed ? '★★★' : '☆☆☆'

  return (
    <div className="game-card">
      <h3 className="font-bold text-xl" style={{ letterSpacing: '1px' }}>{title}</h3>
      <p className="text-sm text-gray-300 my-2">{desc}</p>
      <div className="flex justify-between items-center mt-2">
        <div className="flex flex-col text-xs">
          <span className="text-gray-400">Estimated time: 5–10 minutes</span>
          <span className={statusColor}>{statusLabel}</span>
          <span className="mt-1 text-yellow-300">{stars}</span>
        </div>
        <button onClick={() => onEnter(id)} className="arcade-btn">
          {completed ? 'Review module' : 'Start module'}
        </button>
      </div>
    </div>
  )
}

export default function Dashboard({ profile, progress, onEnterModule, onProfile }) {
  const completed = progress.modulesCompleted || []
  const moduleOrder = ['module-1', 'module-2', 'module-3']
  const nextModuleId = moduleOrder.find((id) => !completed.includes(id))

  const nextModuleLabel =
    nextModuleId === 'module-1'
      ? 'Start with Prompt Engineering'
      : nextModuleId === 'module-2'
      ? 'Continue with Data Privacy'
      : nextModuleId === 'module-3'
      ? 'Finish with Bias, Fairness & Ethics'
      : 'All demo modules completed'

  return (
    <div className="space-y-6">
      <section className="flex justify-between items-center gap-6">
        <div>
          <h2 className="text-2xl font-bold">Welcome{profile.name ? `, ${profile.name}` : ''}</h2>
          <p className="text-base text-gray-400 mt-1">
            Three short modules to build practical AI literacy across prompt design, data protection, and AI-assisted decisions.
          </p>
        </div>
        <div>
          <label className="text-sm mr-2">Player handle</label>
          <input
            defaultValue={profile.name}
            onBlur={(e) => onProfile({ name: e.target.value })}
            className="px-2 py-1 rounded bg-transparent border border-white/10 text-sm"
          />
        </div>
      </section>

      {nextModuleId && (
        <section>
          <div className="game-card flex items-center justify-between p-4">
            <div>
              <div className="text-xs uppercase tracking-wide text-gray-400 mb-1">Next challenge</div>
              <div className="text-sm text-gray-100">{nextModuleLabel}</div>
            </div>
            <button
              className="arcade-btn"
              onClick={() => {
                click()
                onEnterModule(nextModuleId)
              }}
            >
              Play next
            </button>
          </div>
        </section>
      )}

      <section className="module-grid">
        <ModuleCard
          id="module-1"
          title="Module 1: Prompt Engineering"
          desc="Write effective AI prompts and detect hallucinations."
          completed={completed.includes('module-1')}
          onEnter={(id) => { click(); onEnterModule(id) }}
        />
        <ModuleCard
          id="module-2"
          title="Module 2: Data Privacy"
          desc="Decide how to handle customer PII and external APIs."
          completed={completed.includes('module-2')}
          onEnter={(id) => { click(); onEnterModule(id) }}
        />
        <ModuleCard
          id="module-3"
          title="Module 3: Bias, Fairness & Ethics"
          desc="Review AI-generated shortlist and identify bias."
          completed={completed.includes('module-3')}
          onEnter={(id) => { click(); onEnterModule(id) }}
        />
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
