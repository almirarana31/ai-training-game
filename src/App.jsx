import React, { useEffect, useState, useRef } from 'react'
import Dashboard from './components/Dashboard'
import Landing from './components/Landing'
import Auth from './components/Auth'
import PromptModule from './components/PromptModule'
import DataPrivacyModule from './components/DataPrivacyModule'
import BiasModule from './components/BiasModule'
import BadgeUnlock from './components/BadgeUnlock'
import { storage } from './lib/storage'

export default function App() {
  const [route, setRoute] = useState('landing')
  const [profile, setProfile] = useState({ name: '', loggedIn: false })
  const [progress, setProgress] = useState({ compliance: 100, risk: 0, trust: 80, modulesCompleted: [] })

  useEffect(() => {
    (async () => {
      const pr = (await storage.get('progress-overall')) || progress
      setProgress(pr)
      // initialize prevCompleted to avoid firing badge on load
      prevCompletedRef.current = pr.modulesCompleted || []
      const p = (await storage.get('user-profile')) || { name: '', loggedIn: false }
      setProfile(p)
      if (p && p.loggedIn && p.name) setRoute('dashboard')
    })()
  }, [])

  async function saveProgress(next) {
    // merge modulesCompleted arrays if provided
    const merged = { ...progress, ...next }
    if (next.modulesCompleted) {
      merged.modulesCompleted = Array.from(new Set([...(progress.modulesCompleted || []), ...next.modulesCompleted]))
    }
    setProgress(merged)
    await storage.set('progress-overall', merged)
  }

  // badge unlock state
  const [badgeVisible, setBadgeVisible] = useState(false)
  const [badgeInfo, setBadgeInfo] = useState(null)
  const prevCompletedRef = useRef(progress.modulesCompleted || [])
  const level = 1 + (progress.modulesCompleted?.length || 0)

  function handleLogout() {
    const nextProfile = { name: '', loggedIn: false }
    setProfile(nextProfile)
    storage.set('user-profile', nextProfile)
    setRoute('landing')
  }

  useEffect(() => {
    const prev = prevCompletedRef.current || []
    const current = progress.modulesCompleted || []
    const newOnes = current.filter(m => !prev.includes(m))
    if (newOnes.length > 0) {
      // show badge for first new module
      const moduleId = newOnes[0]
      const title = moduleId === 'module-1' ? 'Prompt Engineering Badge' : moduleId === 'module-2' ? 'Data Privacy Badge' : 'Bias & Fairness Badge'
      setBadgeInfo({ title, desc: 'Module complete — good work' })
      setBadgeVisible(true)
    }
    prevCompletedRef.current = current.slice()
  }, [progress.modulesCompleted])

  return (
    <div className="app-shell min-h-screen">
      <header className="p-4">
        <div className="container mx-auto flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-offwhite">AI Literacy Training Workspace</h1>
              <div className="text-xs text-gray-300">EU AI Act–aligned enterprise training</div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col items-end text-xs text-gray-300 mr-2">
              <span className="font-semibold text-sm text-gray-100">
                {profile?.name ? profile.name : 'Guest player'}
              </span>
              <span>
                {profile?.loggedIn ? 'Signed in' : 'Not signed in'}
              </span>
            </div>
            <div className="hud">
              <div className="hud-badge">Score {progress.compliance}</div>
              <div className="badge-level">Level {level}</div>
              <div style={{ width: 220 }}>
                <div className="text-xs text-gray-300 mb-1">Compliance Progress</div>
                <div className="progress-outer">
                  <div className="progress-inner" style={{ width: `${progress.compliance}%` }} />
                </div>
              </div>
            </div>
            {(profile?.loggedIn || route === 'dashboard') && (
              <button className="secondary-btn ml-2" onClick={handleLogout}>
                Log out
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="px-4 py-8">
        <div className="max-w-5xl mx-auto space-y-8">
          {route === 'landing' && (
            <Landing
              onLogin={() => setRoute('auth-login')}
              onRegister={() => setRoute('auth-register')}
              onContinueGuest={() => setRoute('dashboard')}
            />
          )}

          {route === 'dashboard' && (
            <Dashboard
              profile={profile}
              progress={progress}
              onEnterModule={(mod) => setRoute(mod)}
              onProfile={(p) => { setProfile(p); storage.set('user-profile', p) }}
            />
          )}

          {route === 'auth-login' && (
            <Auth mode="login" onDone={(p) => { setProfile(p); storage.set('user-profile', p); setRoute('dashboard') }} onBack={() => setRoute('landing')} />
          )}

          {route === 'auth-register' && (
            <Auth mode="register" onDone={(p) => { setProfile(p); storage.set('user-profile', p); setRoute('dashboard') }} onBack={() => setRoute('landing')} />
          )}

          {route === 'module-1' && (
            <PromptModule onBack={() => setRoute('dashboard')} saveProgress={saveProgress} />
          )}

          {route === 'module-2' && (
            <DataPrivacyModule onBack={() => setRoute('dashboard')} saveProgress={saveProgress} />
          )}

          {route === 'module-3' && (
            <BiasModule onBack={() => setRoute('dashboard')} saveProgress={saveProgress} />
          )}
        </div>
      </main>
      <BadgeUnlock
        show={badgeVisible}
        badge={badgeInfo}
        onClose={() => {
          setBadgeVisible(false)
          setRoute('dashboard')
        }}
      />
    </div>
  )
}
