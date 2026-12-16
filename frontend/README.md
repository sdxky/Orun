# ORUN — PWA

ORUN как слой на карте «Мой город»: экраны 1–7 и 9 из Figma (карта с автобусами, карточка автобуса, «Найти свободнее», оценка без камеры, первый запуск).
Стек: React 19 + Vite + TypeScript, `vite-plugin-pwa`, React Router, Leaflet + OpenStreetMap.

```bash
npm install
npm run dev      # http://localhost:5173, доступно и с телефона в той же Wi-Fi
npm run build    # проверка типов + сборка в dist/ (с service worker)
npm run preview  # отдать dist/ локально
npm run lint     # oxlint
```

Адреса для демо: `/` карта, `/bus/48` карточка автобуса, `/bus/48/alternatives` варианты свободнее, `/bus/38` оценка без камеры.
Окно первого запуска показывается один раз; чтобы увидеть его снова, удалите ключ `orun:onboarded` в localStorage.
Данные пока моковые: `src/data/mock.ts`.
