import { useId } from 'react'
import { GLOSSARY } from '../../data/lessonData.js'

const norm = w => { const k = w.toLowerCase(); return k === 'tool' ? 'tools' : k }
const WORDS = [...Object.keys(GLOSSARY), 'tool'].sort((a, b) => b.length - a.length)
const PATTERN = `\\b(${WORDS.join('|')})\\b`

/** Hover / focus / tap definition for a technical term. Pure CSS tooltip, keyboard reachable. */
export function Term({ k, children }) {
  const id = useId()
  const tip = GLOSSARY[k]
  if (!tip) return children
  return (
    <span className="term" tabIndex={0} aria-describedby={id}>
      {children}
      <span className="tip" role="tooltip" id={id}><b>{k}</b>{tip}</span>
    </span>
  )
}

/** Wraps the first mention of each glossary term in a tooltip. */
export function Annotated({ text }) {
  const seen = new Set()
  const out = []
  let last = 0
  for (const m of text.matchAll(new RegExp(PATTERN, 'gi'))) {
    const key = norm(m[0])
    if (seen.has(key)) continue
    seen.add(key)
    out.push(text.slice(last, m.index))
    out.push(<Term key={m.index} k={key}>{m[0]}</Term>)
    last = m.index + m[0].length
  }
  out.push(text.slice(last))
  return <>{out}</>
}