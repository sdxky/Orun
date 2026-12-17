import { Bus as BusIcon, Clock, Users } from 'lucide-react'
import { Link } from 'react-router'
import { suggestsAlternatives } from '../data/levels'
import type { Bus } from '../data/types'
import { busLevel, loadDetails } from '../lib/bus'
import { formatDateTime, isEstimate } from '../lib/time'
import { LevelBadge, LoadScale } from './indicators'

/** Screens 2–5: card above a bus pin with its route, plate and occupancy. */
export function BusPopup({ bus, showLoad }: { bus: Bus; showLoad: boolean }) {
  const level = busLevel(bus)
  const estimate = isEstimate(bus)
  const canSuggest = suggestsAlternatives(level)

  return (
    <div className="bus-popup">
      <h2 className="bus-popup__title">Автобус</h2>

      <dl className="bus-facts">
        <div className="bus-facts__row">
          <BusIcon className="bus-facts__icon" size={26} strokeWidth={1.8} aria-hidden="true" />
          <dt className="sr-only">Маршрут</dt>
          <dd className="bus-facts__main">Номер: {bus.route}</dd>
        </div>
        <div className="bus-facts__row">
          <Clock className="bus-facts__icon" size={21} strokeWidth={1.8} aria-hidden="true" />
          <div>
            <dt className="bus-facts__label">Обновлено</dt>
            <dd className="bus-facts__value">{formatDateTime(bus.ts)}</dd>
          </div>
        </div>
        <div className="bus-facts__row">
          <span className="bus-facts__icon bus-facts__hash" aria-hidden="true">
            #
          </span>
          <div>
            <dt className="bus-facts__label">Гос. номер</dt>
            <dd className="bus-facts__value">{bus.plate}</dd>
          </div>
        </div>
      </dl>

      {showLoad && (
        <section className="bus-load">
          <div className="bus-load__head">
            <span className="bus-load__label">
              <Users size={18} strokeWidth={2} aria-hidden="true" />
              Загруженность
            </span>
            <LevelBadge level={level} estimate={estimate} />
          </div>
          <LoadScale level={level} estimate={estimate} />
          <p className="bus-load__details">{loadDetails(bus)}</p>
          {bus.recorded && <p className="bus-load__details">Демо: данные из записи YOLO · GPS симулирован</p>}
          {canSuggest && (
            <Link to={`/bus/${bus.id}/alternatives`} className="button button--primary button--small">
              Найти свободнее
            </Link>
          )}
        </section>
      )}
    </div>
  )
}
