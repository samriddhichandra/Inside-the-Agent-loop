import { useCallback, useEffect, useState } from 'react'
import { useLessonProgress } from '../hooks/useLessonProgress.js'
import { useXp } from '../hooks/useXp.js'
import { useReveal } from '../hooks/useReveal.js'
import { ProgressBar } from '../components/ui/ProgressBar.jsx'
import { ScenePanel } from '../components/ui/ScenePanel.jsx'
import { StageJourney } from '../components/ui/StageJourney.jsx'
import { AgentSimulation } from '../components/ui/AgentSimulation.jsx'
import { DecisionScenario } from '../components/ui/DecisionScenario.jsx'
import { MiniChallenge } from '../components/ui/MiniChallenge.jsx'
import { XpHud } from '../components/ui/XpHud.jsx'
import { Celebration } from '../components/ui/Celebration.jsx'
import { AmbientBackdrop } from '../components/ui/AmbientBackdrop.jsx'
import { Annotated } from '../components/ui/Tooltip.jsx'
import { chapters, STAGES } from '../data/lessonData.js'
import { onSpotlight } from '../utils/spotlight.js'

function Reveal({ children, className = '' }) {
  const [ref, shown] = useReveal()
  return <div ref={ref} className={`reveal${shown ? ' in' : ''} ${className}`}>{children}</div>
}

export default function LessonPage() {
  // `active` is the single source of truth shared by the lesson UI and the 3D model.
  const [active, setActive] = useState('observe')
  const [celebrate, setCelebrate] = useState(false)
  const { completed, markComplete, percent } = useLessonProgress(4)
  const { xp, level, badges, toast, award } = useXp()

  const idx = Math.max(0, chapters.findIndex(c => c.id === active))
  const item = chapters[idx]
  const stage = STAGES[item.id]
  const isDone = completed.includes(active)
  const next = chapters[idx + 1]

  const completeStep = () => {
    if (!isDone) { markComplete(active); award(`step-${active}`, 20) }
  }

  useEffect(() => {
    if (completed.length >= 1) award('first-step', 10, 'first-signal')
    if (completed.length >= 4 && award('all-steps', 50, 'loop-master')) setCelebrate(true)
  }, [completed.length, award])

  const onSimDone = useCallback(() => award('sim', 40, 'loop-runner'), [award])
  const onScenarioDone = useCallback(pts => award('scenario', pts, 'decision-maker'), [award])
  const onChallengeDone = useCallback(() => award('challenge', 30, 'debugger'), [award])
  const closeCelebration = useCallback(() => setCelebrate(false), [])

  return (
    <>
      <AmbientBackdrop />
      <div className="topline" aria-hidden="true"><span style={{ width: `${percent}%` }} /></div>

      <main className="shell">
        <header className="topbar rise" style={{ '--d': '0s' }}>
          <a className="brand" href="#top"><i>◎</i> SYSTEMS / FIELD LAB</a>
          <XpHud xp={xp} level={level} badges={badges} toast={toast} />
        </header>

        <section className="hero" id="top">
          <div>
            <label className="rise" style={{ '--d': '.05s' }}>AUTONOMOUS SYSTEMS / CORE CONCEPT</label>
            <h1 className="rise" style={{ '--d': '.12s' }}>Inside the<br /><span className="grad">agent loop.</span></h1>
            <p className="rise" style={{ '--d': '.2s' }}>An AI agent observes, decides, acts, and checks—then repeats until it reaches a goal or knows when to stop.</p>
            <div className="tags rise" style={{ '--d': '.28s' }}><span>CONTROL CYCLE</span><span>INTERACTIVE MODEL</span><span>4 CHAPTERS</span></div>
            <div className="hero-cta rise" style={{ '--d': '.36s' }}>
              <button className="btn btn-primary" onClick={() => document.getElementById('learn')?.scrollIntoView({ behavior: 'smooth' })}>Start exploring</button>
              <span className="hero-progress"><b>{completed.length}</b> of 4 stages complete</span>
            </div>
          </div>
          <div className="rise" style={{ '--d': '.18s' }}><ScenePanel active={active} onSelect={setActive} /></div>
        </section>

        <section className="learning" id="learn">
          <aside>
            <div className="nav-title">LOOP PROTOCOL <b>{completed.length}/04</b></div>
            <ProgressBar value={percent} />
            <nav aria-label="Chapters">
              {chapters.map((c, i) => (
                <button
                  className={active === c.id ? 'active' : ''}
                  style={{ '--sc': STAGES[c.id].color }}
                  key={c.id}
                  aria-current={active === c.id ? 'true' : undefined}
                  onClick={() => setActive(c.id)}
                >
                  <i>{completed.includes(c.id) ? '✓' : `0${i + 1}`}</i><strong>{c.name}</strong><small>{c.time}</small>
                </button>
              ))}
            </nav>
            <div className="notice glass" onPointerMove={onSpotlight}>
              <b>◎ Keep a human in the loop</b>
              <p>Agents should operate within clear permissions, limits, and review points.</p>
            </div>
          </aside>

          <div className="main-col">
            <article className="lesson glass" style={{ '--sc': stage.color }} onPointerMove={onSpotlight}>
              <StageJourney chapters={chapters} active={active} completed={completed} onSelect={setActive} />
              <div className="lesson-body" key={active}>
                <label>PROTOCOL / {String(idx + 1).padStart(2, '0')}</label>
                <div className="title-row">
                  <h2>{item.name}</h2>
                  <small>{item.time} READ</small>
                </div>
                <p className="lead"><Annotated text={item.body} /></p>
                <blockquote className="example"><small>In practice</small>{stage.example}</blockquote>
                <div className="callout">
                  <b>The loop is iterative</b>
                  <p>A tool result becomes new context. The agent checks that context and selects the next action rather than blindly repeating the same instruction.</p>
                </div>
                <div className="actions">
                  <button className={`btn btn-primary${isDone ? ' done' : ''}`} onClick={completeStep}>{isDone ? 'Step completed ✓' : 'Mark step complete ↗'}</button>
                  {next && <button className="btn btn-ghost" onClick={() => setActive(next.id)}>Next: {next.name} →</button>}
                  <small className="count">{completed.length} of 4 steps completed</small>
                </div>
              </div>
            </article>

            <Reveal><AgentSimulation onStage={setActive} onComplete={onSimDone} /></Reveal>
            <Reveal><DecisionScenario onStage={setActive} onComplete={onScenarioDone} /></Reveal>
            <Reveal><MiniChallenge onCorrect={onChallengeDone} /></Reveal>
          </div>
        </section>

        <footer>SYSTEMS FIELD LAB / LEARNING SERIES <span>OBSERVE · DECIDE · ACT · CHECK</span></footer>
      </main>

      <Celebration open={celebrate} onClose={closeCelebration} xp={xp} level={level} badges={badges} />
    </>
  )
}