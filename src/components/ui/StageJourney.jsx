import { STAGES } from '../../data/lessonData.js'

/** Four-stage journey track. Clicking a stage syncs the lesson and the 3D model. */
export function StageJourney({ chapters, active, completed, onSelect }) {
  const idx = Math.max(0, chapters.findIndex(c => c.id === active))
  return (
    <div className="journey">
      <div className="j-track" aria-hidden="true"><span className="j-fill" style={{ width: `${(idx / (chapters.length - 1)) * 100}%` }} /></div>
      <ol aria-label="Loop stages">
      {chapters.map((c, i) => {
        const done = completed.includes(c.id)
        return (
          <li key={c.id}>
            <button
              className={`j-node${active === c.id ? ' on' : ''}${done ? ' done' : ''}`}
              style={{ '--sc': STAGES[c.id].color }}
              onClick={() => onSelect(c.id)}
              aria-current={active === c.id ? 'step' : undefined}
            >
              <span className="j-dot">{done ? '\u2713' : i + 1}</span>
              <span className="j-name">{c.name}</span>
            </button>
          </li>
        )
      })}
      </ol>
    </div>
  )
}