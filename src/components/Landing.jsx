import React from 'react'

export default function Landing({ onLogin, onRegister, onContinueGuest }) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="w-full max-w-3xl mx-auto game-card p-8">
        <h2 className="text-2xl font-bold mb-3">AI Literacy Training Portal</h2>
        <p className="text-base text-gray-300 mb-6">
          Practice real workplace scenarios that build practical AI literacy and support EU AI Act–aligned compliance. Start as a guest or create an account to keep your progress.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
          <div className="text-sm text-gray-400 sm:col-span-3">
            <span className="font-semibold text-gray-200">How do you want to start?</span>
            <div className="mt-1">
              Modules cover prompt engineering, data privacy, and AI bias review in an enterprise context.
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button onClick={onLogin} className="arcade-btn">Sign in</button>
          <button onClick={onRegister} className="secondary-btn">Create account</button>
          <button onClick={onContinueGuest} className="secondary-btn">Continue as guest</button>
        </div>

        <div className="mt-6 text-sm text-gray-400 space-y-1">
          <div>• Guest: play all modules, progress is stored locally on this device only.</div>
          <div>• Account: sign in later and pick up where you left off across sessions.</div>
        </div>
      </div>
    </div>
  )
}
