import { BADGES } from '../../data/lessonData.js'

/** XP bar, level and badge shelf, plus a toast whenever something is earned. */
export function XpHud({ xp, level, badges, toast }) {
  return (
    <div className="hud" aria-label="Your progress">
      <div className="hud-level">
        <b>Lv {level}</b>
        <div className="hud-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={xp % 100}><span style={{ width: `${xp % 100}%` }} /></div>
        <small>{xp} XP</small>
      </div>
      <ul className="hud-badges">
        {BADGES.map(b => {
          const have = badges.includes(b.id)
          return (
            <li key={b.id} className={have ? 'on' : ''} tabIndex={0} aria-label={`${b.name}${have ? ', earned' : ', locked'}: ${b.desc}`}>
              <span aria-hidden="true">{b.glyph}</span>
              <span className="tip" role="tooltip"><b>{b.name}</b>{b.desc}</span>
            </li>
          )
        })}
      </ul>
      {toast && (
        <div className="toast" key={toast.key} role="status">
          <b>+{toast.amount} XP</b>
          {toast.badge && <span>Badge unlocked: {toast.badge.name}</span>}
        </div>
      )}
    </div>
  )
}