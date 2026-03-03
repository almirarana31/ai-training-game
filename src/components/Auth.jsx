import React, { useState } from 'react'
import { storage } from '../lib/storage'

function hashPassword(p) {
  try { return btoa(p) } catch (e) { return p }
}

export default function Auth({ mode = 'login', onDone, onBack }) {
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    if (!name || name.trim().length < 2) return setError('Enter a display name (min 2 chars)')
    if (!password || password.length < 6) return setError('Password must be at least 6 characters')
    if (mode === 'register' && password !== confirm) return setError('Passwords do not match')

    setLoading(true)
    try {
      const profile = { name: name.trim(), loggedIn: true, passwordHash: hashPassword(password) }
      await storage.set('user-profile', profile)
      onDone && onDone(profile)
    } catch (e) {
      setError('Unable to save profile locally')
    } finally { setLoading(false) }
  }

  async function handleLogin(e) {
    e.preventDefault()
    setError(null)
    if (!name || !password) return setError('Provide name and password')
    setLoading(true)
    try {
      const stored = (await storage.get('user-profile')) || null
      if (!stored || stored.name !== name.trim() || stored.passwordHash !== hashPassword(password)) {
        setError('Invalid credentials')
        setLoading(false)
        return
      }
      const profile = { ...stored, loggedIn: true }
      await storage.set('user-profile', profile)
      onDone && onDone(profile)
    } catch (e) {
      setError('Login failed')
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="w-full max-w-md mx-auto game-card p-6">
        <button onClick={onBack} className="secondary-btn mb-4">← Back</button>
        <h3 className="text-lg font-semibold mb-2">{mode === 'register' ? 'Create an account' : 'Sign in'}</h3>
        <form onSubmit={mode === 'register' ? handleSubmit : handleLogin} className="space-y-3">
          <div>
            <label className="text-xs text-gray-400">Display name</label>
            <input value={name} onChange={e => setName(e.target.value)} className="w-full p-2 rounded mt-1" />
          </div>
          <div>
            <label className="text-xs text-gray-400">Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full p-2 rounded mt-1" />
          </div>
          {mode === 'register' && (
            <div>
              <label className="text-xs text-gray-400">Confirm password</label>
              <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} className="w-full p-2 rounded mt-1" />
            </div>
          )}

          {error && <div className="text-sm text-red-400">{error}</div>}

          <div className="flex gap-2">
            <button type="submit" className="arcade-btn" disabled={loading}>{loading ? 'Please wait...' : mode === 'register' ? 'Register' : 'Sign in'}</button>
            <button type="button" className="secondary-btn" onClick={onBack}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}
