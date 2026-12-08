import { useState } from 'react'
import { SCENARIO, STAGES } from '../../data/lessonData.js'
import { Annotated } from './Tooltip.jsx'
import { onSpotlight } from '../../utils/spotlight.js'

const LETTERS = ['A', 'B', 'C']

/** "What should the agent do next?" Four rounds, one per stage, with instant feedback. */
export function DecisionScenario({ onStage, onComplete }) {
  const [round, setRound] = useState(0)
  const [tried, setTried] = useState([]) // option indexes picked this round
  const [points, setPoints] = useState([]) // XP per finished round
  const finished = round >= SCENARIO.rounds.length
  const r = SCENARIO.rounds[round]
  const resolved = r ? tried.some(i => r.options[i].best) : false
  const lastTried = tried[tried.length - 1]

  const pick = i => {
    if (resolved) return
    onStage(r.stage)
    setTried(t => (t.includes(i) ? t : [...t, i]))
  }

  const next = () => {
    const gained = tried.length === 1 ? 15 : 5
    const all = [...points, gained]
    setPoints(all)
    setTried([])
    if (round + 1 >= SCENARIO.rounds.length) {
      onComplete(all.reduce((a, b) => a + b, 0))
      setRound(round + 1)
    } else {
      setRound(round + 1)
      onStage(SCENARIO.rounds[round + 1].stage)
    }
  }

  const restart = () => { setRound(0); setTried([]); setPoints([]); onStage(SCENARIO.rounds[0].stage) }
  const total = points.reduce((a, b) => a + b, 0)

  return (
    <section className="panel glass" onPointerMove={onSpotlight} aria-labelledby="scn-title">
      <header className="panel-head">
        <div>
          <h3 id="scn-title">You are the agent</h3>
          <p>{SCENARIO.title}. <Annotated text={`Goal: ${SCENARIO.goal}`} /></p>
        </div>
        <div className="steps" aria-label={`Round ${Math.min(round + 1, 4)} of 4`}>
          {SCENARIO.rounds.map((x, i) => (
            <span key={i} className={`step-dot${i < round ? ' done' : ''}${i === round ? ' now' : ''}`} style={{ '--sc': STAGES[x.stage].color }} />
          ))}
        </div>
      </header>

      {!finished && (
        <div className="round" key={round} style={{ '--sc': STAGES[r.stage].color }}>
          <p className="round-stage"><i />{STAGES[r.stage].name} · {STAGES[r.stage].tagline}</p>
          <h4><Annotated text={r.situation} /></h4>
          <div className="options">
            {r.options.map((o, i) => {
              const picked = tried.includes(i)
              const cls = picked ? (o.best ? ' good' : ' bad') : ''
              return (
                <button key={i} className={`option${cls}`} onClick={() => pick(i)} disabled={resolved && !picked} aria-pressed={picked}>
                  <i>{picked ? (o.best ? '✓' : '✕') : LETTERS[i]}</i>{o.text}
                </button>
              )
            })}
          </div>
          {lastTried !== undefined && (
            <p className={`feedback ${r.options[lastTried].best ? 'good' : 'bad'}`} role="status">
              {r.options[lastTried].feedback}
              {!r.options[lastTried].best && ' Try another option.'}
            </p>
          )}
          {resolved && (
            <div className="memory">
              <small>Added to the agent’s context</small>
              <p>{r.context}</p>
            </div>
          )}
          <div className="actions">
            <button className="btn btn-primary" onClick={next} disabled={!resolved}>{round === SCENARIO.rounds.length - 1 ? 'Finish scenario' : 'Next stage'}</button>
            {tried.length === 0 && <small className="hint">Pick what the agent should do.</small>}
          </div>
        </div>
      )}

      {finished && (
        <div className="round result">
          <p className="score"><b>{total}</b><span>/ 60 XP</span></p>
          <p>{total === 60 ? 'A clean run. Every call matched the stage it belonged to.' : 'Scenario complete. Replay it to get every stage right on the first try.'}</p>
          <div className="actions"><button className="btn btn-ghost" onClick={restart}>Replay scenario</button></div>
        </div>
      )}
    </section>
  )
}