import { useCallback, useEffect, useRef, useState } from 'react'
import { BADGES } from '../data/lessonData.js'

const KEY = 'agent-loop:xp:v1'
const EMPTY = { xp: 0, awarded: [], badges: [] }

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY))
    if (v && typeof v.xp === 'number') return { xp: v.xp, awarded: v.awarded || [], badges: v.badges || [] }
  } catch { /* storage unavailable */ }
  return EMPTY
}

/** XP, level and badges. Each award id can only pay out once. award() returns true when it was new. */
export function useXp() {
  const [state, setState] = useState(load)
  const [toast, setToast] = useState(null)
  const awarded = useRef(new Set(state.awarded))
  const timer = useRef()

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ } }, [state])
  useEffect(() => () => clearTimeout(timer.current), [])

  const award = useCallback((id, amount, badgeId) => {
    if (awarded.current.has(id)) return false
    awarded.current.add(id)
    setState(s => ({
      xp: s.xp + amount,
      awarded: [...s.awarded, id],
      badges: badgeId && !s.badges.includes(badgeId) ? [...s.badges, badgeId] : s.badges
    }))
    setToast({ key: `${id}-${Date.now()}`, amount, badge: BADGES.find(b => b.id === badgeId) || null })
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(null), 3400)
    return true
  }, [])

  return { xp: state.xp, level: Math.floor(state.xp / 100) + 1, badges: state.badges, toast, award }
}