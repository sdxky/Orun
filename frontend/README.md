# ORUN — PWA

ORUN как слой на карте «Мой город»: экраны 1–7 и 9 из Figma (карта с автобусами, карточка автобуса, «Найти свободнее», оценка без камеры, первый запуск).
Стек: React 19 + Vite + TypeScript, `vite-plugin-pwa`, React Router, Leaflet + OpenStreetMap.

```bash
npm install
npm run dev      # http://localhost:5173, доступно и с телефона в той же Wi-Fi; нужен запущенный backend/
npm run build    # проверка типов + сборка в dist/ (с service worker)
npm run preview  # отдать dist/ локально
npm run lint     # oxlint
```

Данные приходят с бэкенда (`backend/`, запуск описан в корневом `CLAUDE.md`): автобусы по WebSocket `/live` раз в 2 с, варианты свободнее из `GET /api/buses/{id}/alternatives`. В dev и `preview` Vite проксирует `/api` и `/live` на `http://localhost:8000` (другой адрес задаёт переменная `ORUN_BACKEND`), поэтому с телефона всё работает без CORS.

Адреса для демо: `/` карта, `/bus/2` и `/bus/3` карточка автобуса с камерой, `/bus/1` оценка без камеры (пока не запущен `cv/`), `/bus/:id/alternatives` варианты свободнее (кнопка «Найти свободнее» появляется у автобусов, которые сильно забиты или битком). Загруженность в симуляторе меняется, так что уровни каждый раз разные.
Демо-пульт для показа: на широком экране (от 1040px) справа от телефона есть панель, где можно вручную задать одному автобусу число пассажиров (как показание камеры). Он включён по умолчанию, в том числе на деплое; выключить можно переменной бэкенда `DEMO_CONTROLS=0`. Пока он включён, данные может менять любой, кто знает адрес.
Окно первого запуска показывается один раз; чтобы увидеть его снова, удалите ключ `orun:onboarded` в localStorage.

## Деплой на Railway (одним сервисом)

`Dockerfile` в корне репозитория собирает этот фронт и кладёт его в образ бэкенда: FastAPI отдаёт приложение, API и WebSocket `/live` с одного адреса. Поэтому не нужны ни `VITE_API_URL`, ни настройка CORS.

1. railway.com → New Project → Deploy from GitHub repo → этот репозиторий. Root Directory не менять: Railway сам найдёт `Dockerfile` в корне.
2. Settings → Networking → Generate Domain: получится адрес вида `https://orun.up.railway.app`, его и ставить в QR-код.
3. Settings → Deploy: Healthcheck Path `/health`, 1 реплика (всё состояние в памяти процесса, две реплики показывали бы разное).
4. Variables: `BUSFLOW_API_KEY` (длинный случайный ключ для `cv/`). Демо-пульт включён по умолчанию; `DEMO_CONTROLS=0` выключает его.

Проверить образ локально: `docker build -t orun . && docker run -p 8080:8080 -e PORT=8080 orun`, затем открыть http://localhost:8080.

После каждого деплоя симуляция начинается заново: всё состояние в памяти.

### Другой вариант: фронт отдельно на Vercel

`vercel.json` остаётся для схемы «фронт на Vercel, бэкенд отдельно»: Root Directory `frontend`, переменная `VITE_API_URL` с https-адресом бэкенда (без неё сборка на Vercel падает), на бэкенде `FRONTEND_URL` и при необходимости `FRONTEND_ORIGIN_REGEX` для preview-деплоев, например `https://orun(-[a-z0-9-]+)?\.vercel\.app`.

Нужен Node 22.12 или новее (`engines` в `package.json`).
