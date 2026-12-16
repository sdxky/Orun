import type { Level } from '../data/levels'
import { LEVELS } from '../data/levels'

/** Round route marker: number inside, colored by level, never rotated. */
export function RouteBadge({ route, level, size = 39 }: { route: string; level: Level; size?: number }) {
  const fontSize = route.length > 2 ? size * 0.38 : size * 0.45
  return (
    <span
      className="route-badge"
      style={{ width: size, height: size, fontSize, background: level.color, color: level.onColor }}
      aria-hidden="true"
    >
      {route}
    </span>
  )
}

/** «● Сильно забит» pill on the level's light background; «≈» marks an estimate. */
export function LevelBadge({ level, estimate = false }: { level: Level; estimate?: boolean }) {
  return (
    <span className="level-badge" style={{ background: level.bg }}>
      <span className="level-badge__dot" style={{ background: level.color }} />
      {estimate ? '≈ ' : ''}
      {level.label}
    </span>
  )
}

/** 4-segment load scale with «до 28 / 29–70 / 71–90 / 90+». Estimates are dashed. */
export function LoadScale({ level, estimate = false }: { level: Level; estimate?: boolean }) {
  const current = LEVELS.indexOf(level)
  return (
    <div className="load-scale" data-estimate={estimate}>
      <div
        className="load-scale__bar"
        role="meter"
        aria-label={`Загруженность: ${level.label}`}
        aria-valuemin={1}
        aria-valuemax={LEVELS.length}
        aria-valuenow={current + 1}
      >
        {LEVELS.map((l, i) => (
          <span
            key={l.id}
            className="load-scale__segment"
            data-active={i <= current}
            style={{ backgroundColor: i <= current ? l.color : l.bg }}
          />
        ))}
      </div>
      <div className="load-scale__labels" aria-hidden="true">
        {LEVELS.map((l) => (
          <span key={l.id}>{l.range}</span>
        ))}
      </div>
    </div>
  )
}
