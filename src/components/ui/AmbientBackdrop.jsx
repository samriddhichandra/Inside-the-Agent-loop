import { useEffect, useRef } from 'react'

/** Fixed, low-cost 2D particle field behind the page. Also publishes the pointer position as --px/--py. */
export function AmbientBackdrop() {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current
    const ctx = cv.getContext('2d')
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0, h = 0, raf = 0, px = 0.5, queued = false
    const dots = Array.from({ length: 46 }, () => ({
      x: Math.random(), y: Math.random(), r: Math.random() * 1.4 + 0.4, s: Math.random() * 0.012 + 0.004,
      a: Math.random() * 0.5 + 0.15, c: Math.random() < 0.55 ? '45,226,240' : '157,107,255', d: Math.random() * 6.28
    }))
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      w = window.innerWidth; h = window.innerHeight
      cv.width = w * dpr; cv.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (reduce) draw()
    }
    function draw() {
      ctx.clearRect(0, 0, w, h)
      for (const p of dots) {
        if (!reduce) { p.y -= p.s / 20; p.d += 0.01; if (p.y < -0.02) p.y = 1.02 }
        const x = (p.x + Math.sin(p.d) * 0.006 + (px - 0.5) * p.r * 0.02) * w
        ctx.beginPath()
        ctx.fillStyle = `rgba(${p.c},${p.a * (0.6 + 0.4 * Math.sin(p.d * 2))})`
        ctx.arc(x, p.y * h, p.r, 0, 6.283)
        ctx.fill()
      }
      if (!reduce) raf = requestAnimationFrame(draw)
    }
    const move = e => {
      px = e.clientX / w
      if (queued) return
      queued = true
      requestAnimationFrame(() => {
        queued = false
        document.body.style.setProperty('--px', `${(e.clientX / w) * 100}%`)
        document.body.style.setProperty('--py', `${(e.clientY / h) * 100}%`)
      })
    }
    size(); draw()
    window.addEventListener('resize', size)
    window.addEventListener('pointermove', move, { passive: true })
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); window.removeEventListener('pointermove', move) }
  }, [])
  return <canvas ref={ref} className="ambient" aria-hidden="true" />
}
