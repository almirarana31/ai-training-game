// Generate short sampled SFX at runtime and expose blob URLs
async function renderSineWav(freq, duration = 0.12, sampleRate = 44100, volume = 0.6) {
  const length = Math.floor(duration * sampleRate)
  const channels = 1
  const buffer = new ArrayBuffer(44 + length * 2 * channels)
  const view = new DataView(buffer)

  function writeString(view, offset, string) {
    for (let i = 0; i < string.length; i++) view.setUint8(offset + i, string.charCodeAt(i))
  }

  // WAV header
  writeString(view, 0, 'RIFF')
  view.setUint32(4, 36 + length * 2 * channels, true)
  writeString(view, 8, 'WAVE')
  writeString(view, 12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, channels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * channels * 2, true)
  view.setUint16(32, channels * 2, true)
  view.setUint16(34, 16, true)
  writeString(view, 36, 'data')
  view.setUint32(40, length * 2 * channels, true)

  // generate samples
  for (let i = 0; i < length; i++) {
    const t = i / sampleRate
    const sample = Math.max(-1, Math.min(1, Math.sin(2 * Math.PI * freq * t) * Math.exp(-3 * t))) * volume
    const s = Math.floor(sample * 32767)
    view.setInt16(44 + i * 2, s, true)
  }

  const blob = new Blob([view], { type: 'audio/wav' })
  return URL.createObjectURL(blob)
}

const samples = {}

export async function getSample(name) {
  if (samples[name]) return samples[name]
  if (name === 'coin') {
    samples[name] = await renderSineWav(1200, 0.12, 44100, 0.6)
  } else if (name === 'level') {
    // create short ascending tones merged into one file by concatenation
    const u1 = await renderSineWav(440, 0.08)
    const u2 = await renderSineWav(660, 0.08)
    const u3 = await renderSineWav(880, 0.12)
    // fallback to last
    samples[name] = u3
  } else if (name === 'error') {
    samples[name] = await renderSineWav(220, 0.18, 44100, 0.8)
  }
  return samples[name]
}

export default { getSample }
