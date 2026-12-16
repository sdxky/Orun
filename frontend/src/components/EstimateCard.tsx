import { Info, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Bus } from '../data/types'
import { busLevel, loadDetails } from '../lib/bus'
import { formatAgo } from '../lib/time'
import { LevelBadge, LoadScale, RouteBadge } from './indicators'

/** Screen 7: a bus without a working camera; occupancy is an estimate. */
export function EstimateCard({ bus, onClose }: { bus: Bus; onClose: () => void }) {
  const level = busLevel(bus)
  const [thanks, setThanks] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    if (!thanks) return
    const id = setTimeout(() => setThanks(false), 2200)
    return () => clearTimeout(id)
  }, [thanks])

  return (
    <section className="estimate-card" role="dialog" aria-labelledby="estimate-title">
      <button type="button" className="icon-button estimate-card__close" onClick={onClose} aria-label="Закрыть">
        <X size={18} />
      </button>
      <h2 id="estimate-title" className="estimate-card__title">
        Автобус
      </h2>

      <div className="estimate-card__facts">
        <div className="estimate-card__route">
          <RouteBadge route={bus.route} level={level} size={29} />
          <span>
            Номер: <strong>{bus.route}</strong>
          </span>
        </div>
        <div className="estimate-card__fact">
          <span className="bus-facts__label">Обновлено</span>
          <span className="estimate-card__value">{formatAgo(bus.ts)}</span>
        </div>
        <div className="estimate-card__fact">
          <span className="estimate-card__hash" aria-hidden="true">
            #
          </span>
          <span className="bus-facts__label">Гос. номер</span>
          <span className="estimate-card__value">{bus.plate}</span>
        </div>
      </div>

      <div className="estimate-card__load-head">
        <span className="estimate-card__load-label">Загруженность</span>
        <LevelBadge level={level} estimate />
      </div>
      <LoadScale level={level} estimate />
      <p className="estimate-card__details">{loadDetails(bus)}</p>

      <div className="estimate-card__info">
        <Info size={18} aria-hidden="true" />
        <p>
          Камера в автобусе недоступна.
          <br />
          Считаем по оплатам картой и отметкам пассажиров.
        </p>
      </div>

      <button type="button" className="button button--primary" onClick={() => setThanks(true)}>
        Я в этом автобусе — отметить
      </button>
      <p className="estimate-card__toast" role="status" aria-live="polite">
        {thanks ? 'Отметки скоро появятся в приложении' : ''}
      </p>
    </section>
  )
}
