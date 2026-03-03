import React from 'react'

export default function Landing({ onLogin, onRegister, onContinueGuest }) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="w-full max-w-3xl mx-auto game-card p-8">
        <h2 className="text-2xl font-bold mb-2">Welcome to AI Arcade</h2>
        <p className="text-sm text-gray-300 mb-6">Learn AI literacy, practice prompts, and earn badges in a retro arcade style. Sign in to save progress or continue as guest.</p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button onClick={onLogin} className="arcade-btn">Sign In</button>
          <button onClick={onRegister} className="arcade-btn">Register</button>
          <button onClick={onContinueGuest} className="secondary-btn">Continue as Guest</button>
        </div>

        <div className="mt-6 text-xs text-gray-400">
          - Progress is stored locally in your browser. For full persistence, register.
        </div>
      </div>
    </div>
  )
}
