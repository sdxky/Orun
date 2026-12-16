import { useEffect, useRef, useState } from 'react'
import { fetchDemoEnabled, releaseManual, setManual } from '../data/api'
import { LEVELS } from '../data/levels'
import { useStore } from '../data/useStore'
import { busCount, busLevel } from '../lib/bus'
import { plural } from '../lib/plural'
import { RouteBadge } from './indicators'

/** Slider range; the simulation also tops out at 105. */
const MAX_PEOPLE = 105

/** Wait this long after the last slider move before sending it. */
const SEND_DELAY_MS = 150

/** Slider track painted with the level zones: до 28 / 29–70 / 71–90 / 91+. */
const TRACK = `linear-gradient(to right, ${LEVELS.map((level, i) => {
  const from = (level.min / MAX_PEOPLE) * 100
  const to = ((LEVELS[i + 1]?.min ?? MAX_PEOPLE) / MAX_PEOPLE) * 100
  return `${level.color} ${from}% ${to}%`
}).join(', ')})`

/**
 * Pitch helper beside the phone on wide screens, not part of the app: sets one
 * bus's passenger count by hand, as a camera reading (backend/demo.py, on unless DEMO_CONTROLS=0).
 */
export function DemoPanel() {
  const { buses, byId, applyBus } = useStore()
  const [enabled, setEnabled] = useState(false)
  const [pickedId, setPickedId] = useState<string | null>(null)
  // Slider value while it moves, before the backend confirms it.
  const [draft, setDraft] = useState<{ busId: string; value: number } | null>(null)
  const [failed, setFailed] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    let active = true
    fetchDemoEnabled().then((on) => active && setEnabled(on))
    return () => {
      active = false
    }
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])

  const bus = (pickedId && byId[pickedId]) || buses[0]
  if (!enabled || !bus) return null

  const people = draft?.busId === bus.id ? draft.value : busCount(bus)
  const level = busLevel(bus)

  const send = (value: number) => {
    setManual(bus.id, value).then(
      (updated) => {
        setFailed(false)
        applyBus(updated)
        setDraft((d) => (d?.busId === bus.id && d.value === value ? null : d))
      },
      () => setFailed(true),
    )
  }

  const onSlide = (value: number) => {
    setDraft({ busId: bus.id, value })
    clearTimeout(timer.current)
    timer.current = setTimeout(() => send(value), SEND_DELAY_MS)
  }

  const release = () => {
    clearTimeout(timer.current)
    setDraft(null)
    releaseManual(bus.id).then(
      (updated) => {
        setFailed(false)
        applyBus(updated)
      },
      () => setFailed(true),
    )
  }

  return (
    <aside className="demo-panel" aria-labelledby="demo-title">
      <h2 id="demo-title" className="demo-panel__title">
        Демо-пульт
      </h2>
      <p className="demo-panel__hint">Для показа: в приложении этого нет.</p>

      <div className="demo-panel__buses" role="group" aria-label="Автобус">
        {buses.map((b) => (
          <button
            key={b.id}
            type="button"
            className="demo-panel__bus"
            aria-pressed={b.id === bus.id}
            onClick={() => setPickedId(b.id)}
          >
            <RouteBadge route={b.route} level={busLevel(b)} size={30} />
          </button>
        ))}
      </div>

      <label className="demo-panel__field">
        <span className="demo-panel__label">
          Пассажиров: <strong>{people}</strong>
        </span>
        <input
          type="range"
          className="demo-panel__slider"
          min={0}
          max={MAX_PEOPLE}
          value={people}
          onChange={(e) => onSlide(Number(e.target.value))}
          style={{ background: TRACK }}
          aria-valuetext={`${people} ${plural(people, ['пассажир', 'пассажира', 'пассажиров'])}, ${level.label}`}
        />
      </label>


      {failed && (
        <p className="demo-panel__error" role="alert">
          Не удалось отправить
        </p>
      )}

      <button type="button" className="button demo-panel__release" onClick={release} disabled={!bus.manual}>
        Вернуть симуляцию
      </button>
    </aside>
  )
}
