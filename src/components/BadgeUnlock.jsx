import React, { useEffect } from 'react'
import { launchConfetti } from '../lib/confetti'
import { levelUp, coin } from '../lib/sound'

export default function BadgeUnlock({ show, badge = { title: 'Module Completed', desc: 'Well done' }, onClose }) {
  useEffect(() => {
    if (show) {
      // small delay to let modal appear
      setTimeout(() => {
        launchConfetti({ particleCount: 120 })
        try { levelUp() } catch (e) {}
      }, 120)
    }
  }, [show])

  if (!show) return null

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="game-card relative z-10 w-96 p-6 flex flex-col items-center text-center badge-modal">
        <div className="w-24 h-24 rounded-full flex items-center justify-center mb-4" style={{background: 'linear-gradient(135deg,#FF5EDF,#04C2FF)'}}>
          <div className="text-3xl font-bold text-white">★</div>
        </div>
        <h3 className="text-xl font-bold mb-1">{badge.title}</h3>
        <p className="text-sm text-gray-200 mb-4">{badge.desc}</p>
        <button onClick={() => { coin(); onClose() }} className="arcade-btn">Collect and continue</button>
      </div>
    </div>
  )
}
