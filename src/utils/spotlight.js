// Pointer-follow glow: writes --mx/--my on the hovered card so CSS can paint a spotlight.
export function onSpotlight(e) {
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  el.style.setProperty('--mx', `${e.clientX - r.left}px`)
  el.style.setProperty('--my', `${e.clientY - r.top}px`)
}