import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { SceneBoundary } from './SceneBoundary.jsx'
import { Annotated } from './Tooltip.jsx'
import { chapters, STAGE_ORDER, STAGES } from '../../data/lessonData.js'
import { onSpotlight } from '../../utils/spotlight.js'

const SceneCanvas = lazy(() => import('../canvas/SceneCanvas.jsx'))
const STEP_MS = 1900

/**
 * The 3D model plus its controls and explanation card.
 * `active` / `onSelect` are owned by the lesson page, so the model and the lesson chapters stay in sync both ways.
 */
export function ScenePanel({ active = 'observe', onSelect = () => {} }) {
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [resetKey, setResetKey] = useState(0)
  const [replaying, setReplaying] = useState(false)
  const timers = useRef([])

  const stopReplay = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setReplaying(false)
  }, [])
  useEffect(() => stopReplay, [stopReplay])

  const select = id => { if (replaying) stopReplay(); onSelect(id) }

  const replay = () => {
    stopReplay()
    setPlaying(true)
    setReplaying(true)
    // observe → decide → act → check → back to observe, so the loop visibly closes
    ;[...STAGE_ORDER, STAGE_ORDER[0]].forEach((id, i) => timers.current.push(setTimeout(() => onSelect(id), i * STEP_MS)))
    timers.current.push(setTimeout(() => setReplaying(false), STAGE_ORDER.length * STEP_MS + 600))
  }

  const reset = () => {
    stopReplay()
    setPlaying(true)
    setResetKey(k => k + 1)
    onSelect('observe')
  }

  const stage = STAGES[active] || STAGES.observe
  const chapter = chapters.find(c => c.id === active) || chapters[0]
  const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches

  return (
    <section className="scene-panel glass" style={{ '--sc': stage.color }} onPointerMove={onSpotlight}>
      <div className="scene-head">
        <b>Interactive 3D model</b>
        <small>{coarse ? 'Tap a node to explore' : 'Click a node · drag to orbit · scroll to zoom'}</small>
      </div>

      <div className="scene-stage">
        <SceneBoundary>
          <Suspense fallback={<div className="skeleton stage-fallback"><span className="scene-loader"><i />Loading 3D scene…</span></div>}>
            <SceneCanvas active={active} playing={playing} resetKey={resetKey} onSelect={select} />
          </Suspense>
        </SceneBoundary>
        {replaying && <span className="replay-badge">Replaying cycle</span>}
      </div>

      <div className="scene-bar">
        <button className="btn btn-ghost" onClick={() => setPlaying(p => !p)} aria-pressed={!playing}>
          <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span>{playing ? 'Pause' : 'Play'}
        </button>
        <button className="btn btn-ghost" onClick={replay}><span aria-hidden="true">↻</span>Replay cycle</button>
        <button className="btn btn-ghost" onClick={reset}><span aria-hidden="true">⟲</span>Reset loop</button>
      </div>

      <div className="stage-chips" role="tablist" aria-label="Loop stages">
        {STAGE_ORDER.map(id => (
          <button
            key={id}
            role="tab"
            aria-selected={active === id}
            className={`chip${active === id ? ' on' : ''}`}
            style={{ '--sc': STAGES[id].color }}
            onClick={() => select(id)}
          >
            <i />{STAGES[id].name}
          </button>
        ))}
      </div>

      <div className="explain" key={active} aria-live="polite">
        <h3><span style={{ color: stage.color }}>{stage.name}</span> <em>{stage.tagline}</em></h3>
        <p><Annotated text={chapter.body} /></p>
      </div>
    </section>
  )
}