import { useCallback, useEffect, useState } from 'react'
import { SIM_GOAL, SIM_TRACE as TRACE, STAGE_ORDER, STAGES } from '../../data/lessonData.js'
import { onSpotlight } from '../../utils/spotlight.js'

/** Step-by-step agent run. Every step lights the matching node in the 3D model. */
export function AgentSimulation({ onStage, onComplete }) {
  const [n, setN] = useState(0)
  const [auto, setAuto] = useState(false)
  const done = n >= TRACE.length
  const current = n > 0 ? TRACE[n - 1] : null

  const advance = useCallback(() => {
    if (n >= TRACE.length) return
    setN(n + 1)
    onStage(TRACE[n].stage)
    if (n + 1 === TRACE.length) onComplete()
  }, [n, onStage, onComplete])

  useEffect(() => {
    if (!auto) return
    if (done) { setAuto(false); return }
    const t = setTimeout(advance, 1400)
    return () => clearTimeout(t)
  }, [auto, done, advance])

  const restart = () => { setAuto(false); setN(0) }

  return (
    <section className="panel glass" onPointerMove={onSpotlight} aria-labelledby="sim-title">
      <header className="panel-head">
        <div>
          <h3 id="sim-title">Run the agent</h3>
          <p>Watch one goal go around the loop twice. The 3D model follows each step.</p>
        </div>
        <span className="pill">{done ? 'Finished' : n === 0 ? 'Ready' : `Step ${n} of ${TRACE.length}`}</span>
      </header>

      <p className="goal"><small>Goal</small>“{SIM_GOAL}”</p>

      <div className="mini-loop" aria-hidden="true">
        {STAGE_ORDER.map((id, i) => (
          <span key={id} className="mini-wrap">
            <span className={`mini${current?.stage === id ? ' on' : ''}`} style={{ '--sc': STAGES[id].color }}>{STAGES[id].name}</span>
            {i < 3 && <span className="mini-arrow">›</span>}
          </span>
        ))}
        <span className="mini-iter">{current ? `Loop ${current.loop}` : 'Loop 0'}</span>
      </div>

      <ol className="log" aria-live="polite">
        {n === 0 && <li className="log-empty">Press “Start the agent” to run the first step.</li>}
        {TRACE.slice(0, n).map((e, i) => (
          <li key={i} className={`log-item ${e.tone || ''}`} style={{ '--sc': STAGES[e.stage].color }}>
            {(i === 0 || TRACE[i - 1].loop !== e.loop) && <span className="log-loop">Loop {e.loop}</span>}
            <span className="log-stage">{STAGES[e.stage].name}</span>
            <div><p>{e.text}</p><code>{e.out}</code></div>
          </li>
        ))}
      </ol>

      <div className="actions">
        <button className="btn btn-primary" onClick={advance} disabled={done}>{n === 0 ? 'Start the agent' : done ? 'Run complete' : 'Run next step'}</button>
        <button className="btn btn-ghost" onClick={() => setAuto(a => !a)} disabled={done} aria-pressed={auto}>{auto ? 'Stop auto-run' : 'Auto-run'}</button>
        {n > 0 && <button className="btn btn-ghost" onClick={restart}>Restart</button>}
      </div>
    </section>
  )
}