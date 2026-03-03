import sfxSamples from './sfxSamples'

// Small WebAudio-based sound utility with sampled fallbacks
let audioCtx = null
function getCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)()
  return audioCtx
}

const audioElements = {}

async function playSample(name) {
  try {
    const url = await sfxSamples.getSample(name)
    if (!url) return false
    let a = audioElements[name]
    if (!a) { a = new Audio(url); audioElements[name] = a }
    a.currentTime = 0
    await a.play().catch(() => {})
    return true
  } catch (e) {
    return false
  }
}

function playTone({ freq = 440, type = 'sine', duration = 0.12, gain = 0.06 }) {
  try {
    const ctx = getCtx()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.frequency.value = freq
    g.gain.value = gain
    o.connect(g)
    g.connect(ctx.destination)
    o.start()
    o.stop(ctx.currentTime + duration)
  } catch (e) {}
}

export async function click() {
  const ok = await playSample('coin')
  if (!ok) playTone({ freq: 880, type: 'sine', duration: 0.06, gain: 0.04 })
}

export async function success() {
  const ok = await playSample('level')
  if (!ok) playTone({ freq: 660, type: 'triangle', duration: 0.16, gain: 0.08 })
}

export async function error() {
  const ok = await playSample('error')
  if (!ok) playTone({ freq: 220, type: 'sawtooth', duration: 0.24, gain: 0.08 })
}

// Fallback synthesized sequences
export function coin() {
  playTone({ freq: 1200, type: 'sine', duration: 0.06, gain: 0.06 })
  setTimeout(() => playTone({ freq: 1400, type: 'sine', duration: 0.05, gain: 0.05 }), 70)
  setTimeout(() => playTone({ freq: 1600, type: 'sine', duration: 0.04, gain: 0.04 }), 130)
}

export function levelUp() {
  playTone({ freq: 440, type: 'triangle', duration: 0.08, gain: 0.07 })
  setTimeout(() => playTone({ freq: 660, type: 'triangle', duration: 0.08, gain: 0.07 }), 90)
  setTimeout(() => playTone({ freq: 880, type: 'triangle', duration: 0.12, gain: 0.08 }), 180)
  setTimeout(() => playTone({ freq: 1100, type: 'sine', duration: 0.18, gain: 0.06 }), 320)
}

export default { click, success, error, coin, levelUp }
