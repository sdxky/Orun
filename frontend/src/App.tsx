import { BrowserRouter, Route, Routes } from 'react-router'
import { DemoPanel } from './components/DemoPanel'
import { StoreProvider } from './data/store'
import { CityMap } from './screens/CityMap'

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        {/* Phone-sized shell: full width on phones, a centered 440px phone on desktop. */}
        <div className="phone">
          <Routes>
            {/* One map for every URL, so Leaflet isn't re-created; CityMap reads the path. */}
            <Route path="*" element={<CityMap />} />
          </Routes>
        </div>
        {/* Pitch controls beside the phone, wide screens only. */}
        <DemoPanel />
      </BrowserRouter>
    </StoreProvider>
  )
}
