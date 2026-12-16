import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { fetchAlternatives } from '../data/api'
import { useStore } from '../data/useStore'
import type { Alternative, Bus } from '../data/types'
import { busLevel, loadDetails, shortLoad } from '../lib/bus'
import { LevelBadge, RouteBadge } from './indicators'

/** GET /api/buses/{id}/alternatives for `busId`: undefined while loading, null on error. */
function useAlternatives(busId: string): Alternative[] | null | undefined {
  const [result, setResult] = useState<{ busId: string; items: Alternative[] | null }>()

  useEffect(() => {
    const abort = new AbortController()
    fetchAlternatives(busId, abort.signal).then(
      (items) => setResult({ busId, items }),
      () => {
        if (!abort.signal.aborted) setResult({ busId, items: null })
      },
    )
    return () => abort.abort()
  }, [busId])

  return result?.busId === busId ? result.items : undefined
}

/** Screen 6: less crowded options for a packed bus, as a bottom sheet over the map. */
export function AlternativesSheet({ bus, onClose }: { bus: Bus; onClose: () => void }) {
  const { byId } = useStore()
  const level = busLevel(bus)
  const alternatives = useAlternatives(bus.id)
  // Options come from the API once; their load follows the live bus list.
  const options = (alternatives ?? [])
    .map((alt) => ({ alt, option: byId[alt.busId] }))
    .filter((x): x is typeof x & { option: Bus } => Boolean(x.option))
  const sameRoute = options.find((x) => x.option.route === bus.route)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  let empty: string | null = null
  if (alternatives === undefined) empty = 'Ищем варианты…'
  else if (alternatives === null) empty = 'Не удалось загрузить варианты'
  else if (options.length === 0) empty = 'Свободнее вариантов сейчас нет'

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
        {empty ? (
          <p className="alt-empty" role="status">
            {empty}
          </p>
        ) : (
          <ul className="alt-list">
            {options.map(({ alt, option }, i) => {
              const optionLevel = busLevel(option)
              return (
                <li key={alt.busId}>
                  <Link to={`/bus/${option.id}`} className="alt-option">
                    <RouteBadge route={option.route} level={optionLevel} />
                    <div className="alt-option__info">
                      <span className="alt-option__title">Маршрут {option.route}</span>
                      <span className="alt-option__when">через {alt.etaMin} мин</span>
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
        )}

        {sameRoute && (
          <button type="button" className="button button--primary" onClick={onClose}>
            Подождать {bus.route} через {sameRoute.alt.etaMin} мин
          </button>
        )}
      </section>
    </div>
  )
}
