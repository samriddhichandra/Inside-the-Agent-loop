import { useState } from 'react'
import { onSpotlight } from '../../utils/spotlight.js'

const OPTIONS = [
  ['repeat', 'Repeat the exact same call until it works'],
  ['adapt', 'Check the result, explain the blocker, and seek an allowed next step']
]

/** Original “debug the loop” quiz, now with instant visual feedback and an XP reward. */
export function MiniChallenge({ onCorrect }) {
  const [answer, setAnswer] = useState('')
  const [checked, setChecked] = useState(false)
  const right = answer === 'adapt'

  const evaluate = () => { setChecked(true); if (right) onCorrect() }

  return (
    <section className="panel glass quiz" onPointerMove={onSpotlight} aria-labelledby="quiz-title">
      <header className="panel-head">
        <div>
          <h3 id="quiz-title">Mini challenge: debug the loop</h3>
          <p>One decision, instant feedback.</p>
        </div>
        <span className="pill">+30 XP</span>
      </header>
      <h4>An agent calls a calendar tool. The tool returns “permission denied.” What should happen next?</h4>
      <div className="options">
        {OPTIONS.map(([v, t], i) => {
          const on = answer === v
          const cls = on ? (checked ? (v === 'adapt' ? ' good' : ' bad') : ' selected') : ''
          return (
            <button key={v} className={`option${cls}`} onClick={() => { setAnswer(v); setChecked(false) }} aria-pressed={on}>
              <i>{i ? 'B' : 'A'}</i>{t}
            </button>
          )
        })}
      </div>
      <div className="actions">
        <button className="btn btn-primary" disabled={!answer} onClick={evaluate}>Evaluate decision</button>
      </div>
      {checked && (
        <p className={`feedback ${right ? 'good' : 'bad'}`} role="status">
          {right ? 'Exactly. Respect permissions and choose a valid alternative or stop.' : 'Not quite. Repeating a denied action does not solve the permission boundary.'}
        </p>
      )}
    </section>
  )
}