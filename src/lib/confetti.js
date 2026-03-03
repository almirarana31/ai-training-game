// Lightweight canvas confetti implementation
export function launchConfetti({ particleCount = 80, spread = 60, colors = ['#02C39A', '#028090', '#1E2761', '#F5F5F5'], origin = { x: 0.5, y: 0.3 } } = {}) {
  try {
    const canvas = document.createElement('canvas')
    canvas.style.position = 'fixed'
    canvas.style.top = 0
    canvas.style.left = 0
    canvas.style.width = '100%'
    canvas.style.height = '100%'
    canvas.style.pointerEvents = 'none'
    canvas.style.zIndex = 9999
    document.body.appendChild(canvas)

    const ctx = canvas.getContext('2d')
    const DPR = window.devicePixelRatio || 1
    function resize() {
      canvas.width = window.innerWidth * DPR
      canvas.height = window.innerHeight * DPR
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const particles = []
    for (let i = 0; i < particleCount; i++) {
      const angle = (Math.random() - 0.5) * (spread * Math.PI / 180)
      const speed = Math.random() * 6 + 4
      particles.push({
        x: origin.x * window.innerWidth,
        y: origin.y * window.innerHeight,
        vx: Math.sin(angle) * speed,
        vy: -Math.cos(angle) * speed + (Math.random() - 0.5) * 2,
        size: Math.random() * 8 + 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI,
        drag: 0.99
      })
    }

    let frame = 0
    const totalFrames = 140
    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      particles.forEach(p => {
        p.x += p.vx
        p.y += p.vy
        p.vy += 0.18 // gravity
        p.vx *= p.drag
        p.vy *= p.drag
        p.rot += 0.1
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rot)
        ctx.fillStyle = p.color
        ctx.fillRect(-p.size/2, -p.size/2, p.size, p.size)
        ctx.restore()
      })
      frame++
      if (frame < totalFrames) requestAnimationFrame(draw)
      else {
        window.removeEventListener('resize', resize)
        try { document.body.removeChild(canvas) } catch (e) {}
      }
    }
    requestAnimationFrame(draw)
  } catch (e) {
    // silent fail
  }
}

export default { launchConfetti }
