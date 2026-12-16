import { useEffect, useRef } from 'react'
import { LEVELS } from '../data/levels'
import { useStore } from '../data/useStore'
import { LogoMark } from './Logo'

/** Screen 9: «ORUN · загруженность» switch for the bus-coloring layer. */
export function OrunToggle() {
  const { orunOn, setOrunOn } = useStore()
  return (
    <label className="orun-toggle">
      <LogoMark size={24} />
      <span>ORUN · загруженность</span>
      <input
        type="checkbox"
        role="switch"
        className="orun-toggle__input"
        checked={orunOn}
        onChange={(e) => setOrunOn(e.target.checked)}
      />
      <span className="orun-toggle__switch" aria-hidden="true" />
    </label>
  )
}

/** Screen 9: legend of the four occupancy levels. */
export function Legend() {
  return (
    <div className="legend" aria-label="Легенда загруженности">
      {LEVELS.map((l) => (
        <span key={l.id} className="legend__item" title={l.label}>
          <span className="legend__dot" style={{ background: l.color }} />
          {l.range}
        </span>
      ))}
    </div>
  )
}

/** Screen 9: first-launch explainer card. */
export function OnboardingCard() {
  const { finishOnboarding } = useStore()
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => button.current?.focus(), [])

  return (
    <section className="onboarding" role="dialog" aria-labelledby="onboarding-title">
      <div className="onboarding__head">
        <LogoMark size={40} />
        <div>
          <p className="onboarding__kicker">Новое в «Мой город»</p>
          <h2 id="onboarding-title" className="onboarding__title">
            ORUN: есть ли место?
          </h2>
        </div>
      </div>
      <p className="onboarding__text">
        Цвет автобуса на карте показывает,
        <br />
        насколько он заполнен — прямо сейчас.
      </p>
      <button ref={button} type="button" className="button button--primary" onClick={finishOnboarding}>
        Понятно
      </button>
    </section>
  )
}
