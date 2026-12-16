import type { Map as LeafletMap } from 'leaflet'
import {
  Compass,
  Heart,
  House,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Minus,
  Navigation,
  Plus,
  Search,
  Star,
  User,
} from 'lucide-react'
import { CENTER, ZOOM } from '../data/mock'

// The city app's frame around the map (screen 1). Only «Транспорт», zoom and
// "back to center" do something; the rest is the host app's navigation.

export function CityPill() {
  return (
    <div className="city-pill">
      <MapPin size={22} strokeWidth={2.2} aria-hidden="true" />
      <span>Бишкек</span>
    </div>
  )
}

export function MapControls({ map }: { map: LeafletMap | null }) {
  return (
    <div className="map-controls">
      <div className="map-controls__zoom">
        <button type="button" className="chrome-button" onClick={() => map?.zoomIn()} aria-label="Приблизить">
          <Plus size={28} strokeWidth={2} />
        </button>
        <button type="button" className="chrome-button" onClick={() => map?.zoomOut()} aria-label="Отдалить">
          <Minus size={28} strokeWidth={2} />
        </button>
      </div>
      <button
        type="button"
        className="chrome-button chrome-button--square"
        onClick={() => map?.flyTo(CENTER, ZOOM)}
        aria-label="К центру"
      >
        <Navigation size={24} strokeWidth={2} />
      </button>
      <button
        type="button"
        className="chrome-button chrome-button--square"
        onClick={() => map?.setView(map.getCenter(), map.getZoom())}
        aria-label="Компас"
      >
        <Compass size={24} strokeWidth={2} />
      </button>
    </div>
  )
}

export function QuickActions() {
  return (
    <div className="quick-actions">
      <button type="button" className="chrome-button chrome-button--square" aria-label="Поиск">
        <Search size={28} strokeWidth={2} />
      </button>
      <button type="button" className="chrome-button chrome-button--square" aria-label="Избранное">
        <Heart size={26} strokeWidth={2} />
      </button>
      <button type="button" className="chrome-button chrome-button--square" aria-label="Сохранённые">
        <Star size={26} strokeWidth={2} />
      </button>
    </div>
  )
}

export function CityTabBar() {
  return (
    <nav className="city-tabs" aria-label="Разделы">
      <button type="button" className="city-tabs__item" aria-label="Главная">
        <House size={30} strokeWidth={2} />
      </button>
      <span className="city-tabs__active" aria-current="page">
        <Navigation size={26} strokeWidth={2.2} aria-hidden="true" />
        Транспорт
      </span>
      <button type="button" className="city-tabs__item" aria-label="Сообщения">
        <MessageCircle size={30} strokeWidth={2} />
      </button>
      <button type="button" className="city-tabs__item" aria-label="Сервисы">
        <LayoutGrid size={26} strokeWidth={2} />
      </button>
      <button type="button" className="city-tabs__item" aria-label="Профиль">
        <User size={32} strokeWidth={2} />
      </button>
    </nav>
  )
}
