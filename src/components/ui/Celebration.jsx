import { useEffect, useMemo, useRef } from 'react'
import { BADGES } from '../../data/lessonData.js'

const COLORS = ['#2de2f0', '#9d6bff', '#3b82ff', '#ff5fa8']

/** Full-screen completion moment: drawn ring + check, confetti burst, badge summary. */
export function Celebration({ open, onClose, xp, level, badges }) {
  const btn = useRef(null)
  const bits = useMemo(() => Array.from({ length: 34 }, (_, i) => {
    const a = (i / 34) * Math.PI * 2 + Math.random() * 0.3
    const d = 140 + Math.random() * 170
    return { x: Math.cos(a) * d, y: Math.sin(a) * d, r: Math.random() * 540 - 270, c: COLORS[i % 4], s: 5 + Math.random() * 5, t: Math.random() * 0.25 }
  }), [])

  useEffect(() => {
    if (!open) return
    btn.current?.focus()
    const key = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="celebrate" role="dialog" aria-modal="true" aria-labelledby="cel-title" onClick={onClose}>
      <div className="cel-card glass" onClick={e => e.stopPropagation()}>
        <div className="cel-burst" aria-hidden="true">
          {bits.map((b, i) => <span key={i} style={{ '--x': `${b.x}px`, '--y': `${b.y}px`, '--r': `${b.r}deg`, '--c': b.c, '--s': `${b.s}px`, animationDelay: `${b.t}s` }} />)}
        </div>
        <svg className="cel-ring" viewBox="0 0 120 120" aria-hidden="true">
          <defs><linearGradient id="celg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2de2f0" /><stop offset="1" stopColor="#9d6bff" /></linearGradient></defs>
          <circle cx="60" cy="60" r="52" />
          <path d="M38 62l15 15 30-34" />
        </svg>
        <h2 id="cel-title">Loop complete</h2>
        <p>You traced the full cycle: observe, decide, act, check. That is how an agent keeps working until it reaches its goal or knows to stop.</p>
        <p className="cel-stats"><b>Level {level}</b><span>{xp} XP</span></p>
        <ul className="cel-badges">
          {BADGES.filter(b => badges.includes(b.id)).map(b => <li key={b.id}><span aria-hidden="true">{b.glyph}</span>{b.name}</li>)}
        </ul>
        <button ref={btn} className="btn btn-primary" onClick={onClose}>Keep exploring</button>
      </div>
    </div>
  )
}
