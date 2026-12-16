import { useEffect } from 'react'
import { Link } from 'react-router'
import { ALTERNATIVES } from '../data/mock'
import { useStore } from '../data/useStore'
import type { Bus } from '../data/types'
import { busLevel, loadDetails, shortLoad } from '../lib/bus'
import { LevelBadge, RouteBadge } from './indicators'

/** Screen 6: less crowded options for a packed bus, as a bottom sheet over the map. */
export function AlternativesSheet({ bus, onClose }: { bus: Bus; onClose: () => void }) {
  const { byId } = useStore()
  const level = busLevel(bus)
  const options = (ALTERNATIVES[bus.id] ?? [])
    .map((alt) => ({ alt, option: byId[alt.busId] }))
    .filter((x): x is typeof x & { option: Bus } => Boolean(x.option))
  const sameRoute = options.find((x) => x.option.route === bus.route)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="sheet-layer">
      <div className="sheet-backdrop" onClick={onClose} />
      <section className="sheet" role="dialog" aria-modal="true" aria-labelledby="alt-title">
        <span className="sheet__handle" aria-hidden="true" />
        <header className="sheet-head">
          <RouteBadge route={bus.route} level={level} size={35} />
          <div>
            <h2 id="alt-title" className="sheet-head__title">
              Автобус {bus.route} {level.label.toLowerCase()}
            </h2>
            <p className="sheet-head__text">{loadDetails(bus)}</p>
          </div>
        </header>

        <h3 className="sheet__section">Варианты свободнее</h3>
        <ul className="alt-list">
          {options.map(({ alt, option }, i) => {
            const optionLevel = busLevel(option)
            const isNext = option.route === bus.route
            return (
              <li key={alt.busId}>
                <Link to={isNext ? '/' : `/bus/${option.id}`} className="alt-option">
                  <RouteBadge route={option.route} level={optionLevel} />
                  <div className="alt-option__info">
                    <span className="alt-option__title">
                      {isNext ? `Следующий ${option.route}` : `Маршрут ${option.route}`}
                    </span>
                    <span className="alt-option__when">
                      через {alt.etaMin} мин ·{' '}
                      {alt.rideMin !== undefined ? `в пути ${alt.rideMin} мин` : `+${alt.extraMin} мин в пути`}
                    </span>
                    <span className="alt-option__load">{shortLoad(option)}</span>
                  </div>
                  <div className="alt-option__side">
                    <LevelBadge level={optionLevel} />
                    {i === 0 && <span className="alt-option__best">Лучший вариант</span>}
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>

        {sameRoute && (
          <button type="button" className="button button--primary" onClick={onClose}>
            Подождать {bus.route} через {sameRoute.alt.etaMin} мин
          </button>
        )}
      </section>
    </div>
  )
}
