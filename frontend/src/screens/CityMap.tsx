import L, { type Map as LeafletMap, type Marker as LeafletMarker } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet'
import { matchPath, useLocation, useNavigate } from 'react-router'
import { AlternativesSheet } from '../components/AlternativesSheet'
import { BusPopup } from '../components/BusPopup'
import { CityPill, CityTabBar, MapControls, QuickActions } from '../components/CityChrome'
import { EstimateCard } from '../components/EstimateCard'
import { Legend, OnboardingCard, OrunToggle } from '../components/Onboarding'
import { NEUTRAL } from '../data/levels'
import { CENTER, ZOOM } from '../data/mock'
import { useStore } from '../data/useStore'
import type { Bus } from '../data/types'
import { busLevel } from '../lib/bus'
import { isEstimate } from '../lib/time'

function pinIcon(bus: Bus, colored: boolean, selected: boolean): L.DivIcon {
  const { color, onColor } = colored ? busLevel(bus) : NEUTRAL
  const estimate = colored && isEstimate(bus)
  const route = bus.route.replace(/\D/g, '')
  const html =
    `<div class="bus-pin" data-estimate="${estimate}" data-selected="${selected}" data-long="${route.length > 2}"` +
    ` style="--pin:${color};--on:${onColor}"><span class="bus-pin__circle">${route}</span><span class="bus-pin__tail"></span></div>`
  return L.divIcon({ className: 'bus-pin-icon', html, iconSize: [44, 52], iconAnchor: [22, 52], popupAnchor: [0, -50] })
}

/**
 * Screens 1–7 and 9 on one map: the city map with bus pins (1), the bus popup (2–5),
 * «Найти свободнее» (6), the no-camera estimate card (7) and the first-launch explainer (9).
 * URL: / · /bus/:id · /bus/:id/alternatives, so the back button closes layers.
 */
export function CityMap() {
  const { byId, mapBuses, orunOn, onboarded } = useStore()
  const location = useLocation()
  const navigate = useNavigate()
  const [map, setMap] = useState<LeafletMap | null>(null)
  const markers = useRef<Record<string, LeafletMarker | null>>({})

  const altMatch = matchPath('/bus/:id/alternatives', location.pathname)
  const busMatch = matchPath('/bus/:id', location.pathname)
  const selected = byId[(altMatch ?? busMatch)?.params.id ?? '']
  const showAlternatives = Boolean(altMatch && selected && orunOn)
  // Without a camera the ORUN layer shows the estimate card instead of a popup.
  const showEstimate = Boolean(busMatch && selected && orunOn && selected.source === 'estimate')
  const popupBusId = busMatch && selected && !showEstimate ? selected.id : null

  const pathRef = useRef(location.pathname)
  useEffect(() => {
    pathRef.current = location.pathname
  }, [location.pathname])

  const close = useCallback(() => navigate('/'), [navigate])

  // Open the popup of the bus in the URL, close it otherwise.
  useEffect(() => {
    for (const [id, marker] of Object.entries(markers.current)) {
      if (!marker) continue
      if (id === popupBusId) marker.openPopup()
      else if (marker.isPopupOpen()) marker.closePopup()
    }
  }, [popupBusId, map])

  const icons = useMemo(
    () => mapBuses.map((bus) => ({ bus, icon: pinIcon(bus, orunOn, bus.id === selected?.id) })),
    [mapBuses, orunOn, selected?.id],
  )

  return (
    <div className="city">
      <div className="city__map-area">
        <MapContainer
          ref={setMap}
          className="map"
          center={CENTER}
          zoom={ZOOM}
          zoomControl={false}
          attributionControl={false}
        >
          <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
          {icons.map(({ bus, icon }) => {
            const withPopup = !(orunOn && bus.source === 'estimate')
            return (
              <Marker
                key={bus.id}
                ref={(m) => {
                  markers.current[bus.id] = m
                }}
                position={[bus.lat, bus.lon]}
                icon={icon}
                title={`Автобус №${bus.route}`}
                eventHandlers={{
                  click: () => navigate(`/bus/${bus.id}`),
                  // Closing the popup by hand (× or a map tap) returns to the map.
                  popupclose: () => {
                    if (pathRef.current === `/bus/${bus.id}`) navigate('/')
                  },
                }}
              >
                {withPopup && (
                  <Popup
                    className="bus-popup-wrap"
                    minWidth={300}
                    maxWidth={310}
                    autoPanPaddingTopLeft={[16, 150]}
                    autoPanPaddingBottomRight={[70, 120]}
                  >
                    <BusPopup bus={bus} showLoad={orunOn} />
                  </Popup>
                )}
              </Marker>
            )
          })}
        </MapContainer>

        <a className="map-attribution" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          © OpenStreetMap
        </a>

        <div className="city__top">
          <CityPill />
          {(!onboarded || !showEstimate) && <OrunToggle />}
        </div>
        <MapControls map={map} />
        {orunOn && !showAlternatives && <Legend />}
        <QuickActions />

        {!onboarded && (
          <div className="onboarding-layer">
            <div className="onboarding-layer__dim" />
            <OnboardingCard />
          </div>
        )}
        {onboarded && showEstimate && selected && <EstimateCard bus={selected} onClose={close} />}
        {onboarded && showAlternatives && selected && (
          <AlternativesSheet bus={selected} onClose={() => navigate(`/bus/${selected.id}`)} />
        )}
      </div>
      <CityTabBar />
    </div>
  )
}
