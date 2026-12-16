# Техническая реализация

> Часть проекта [ORUN](../README.md). Связанные документы: [YOLO](cv-model.md), [прогноз и fusion](forecast-and-fusion.md).

## Стек

| Слой | Технология |
|---|---|
| **Клиент** | **PWA:** React + Vite + TypeScript, `vite-plugin-pwa`, Leaflet + OpenStreetMap |
| **Backend** | FastAPI (Python): CV тоже на Python, один язык |
| **БД** | PostgreSQL + PostGIS |
| **Realtime** | WebSocket |
| **CV** | Ultralytics YOLO, OpenCV; экспорт в ONNX для edge |
| **Edge** | Демо: ноутбук с видео или веб-камерой. Прод: существующий бортовой компьютер или Raspberry Pi / Jetson |
| **Данные маршрутов** | Маршруты и остановки Бишкека из OpenStreetMap |
| **Деплой** | Frontend на Vercel, backend на Render / Railway |

## Почему PWA, а не Flutter
- **Жюри открывает демо по QR-коду** на своих телефонах, без установки. Для Flutter без публикации пришлось бы ставить APK вручную, а на iPhone это вообще не получится.
- **Один код на два экрана:** приложение пассажира (мобильное) и дашборд мэрии (десктоп).
- **Нативные возможности не нужны:** YOLO работает на edge, а геолокация и WebSocket есть в браузере.
- **Деплой за минуты** с бесплатным HTTPS (он нужен для геолокации).

## Архитектура

```
┌─────────────────────┐
│ Автобус             │
│  Камера ─▶ Edge     │  people_count, gps, ts
│  (YOLO, ONNX)       │ ───────────────────────┐
└─────────────────────┘                        │
                                               ▼
┌──────────────┐   REST / WebSocket    ┌───────────────┐
│  PWA         │ ────────────────────▶ │  FastAPI      │
│  пассажир /  │ ◀──────────────────── │               │
│  дашборд     │   live-обновления     └──────┬────────┘
└──────────────┘                              │
                    ┌─────────────────────────┼──────────────────┐
                    ▼                         ▼                  ▼
             ┌────────────┐          ┌─────────────────┐  ┌────────────┐
             │ PostgreSQL │          │ Fusion +        │  │ OSM:       │
             │ + PostGIS  │          │ прогноз (ML)    │  │ маршруты,  │
             └────────────┘          └─────────────────┘  │ остановки  │
                                                          └────────────┘
```

## Структура репозитория (план)

```
ORUN/
├── cv/          # YOLO-инференс, подсчёт, оценка качества, отправка в API
├── backend/     # FastAPI, fusion, прогноз, WebSocket
├── frontend/    # PWA (React + Vite): пассажир + /dashboard
├── research/    # интервью, опрос, анализ конкурентов
├── docs/        # техническая документация
└── README.md
```

## Модель данных

```
stops         (id, name, geom)
routes        (id, number, type)
route_stops   (route_id, stop_id, seq)
vehicles      (id, route_id, capacity, has_camera)
trips         (id, route_id, vehicle_id, started_at)
cv_readings   (id, vehicle_id, people_count, occupancy, mode: salon|door, ts, geom)
reports       (id, user_id, trip_id | route_id+stop_id, level: free|standing|heavy|full, created_at, geom)
confirmations (report_id, user_id, agree: bool, created_at)
users         (id, trust, reports_count)
```

## API

| Метод | Путь | Описание |
|---|---|---|
| `POST` | `/cv/readings` | Edge-устройство присылает `people_count` (токен устройства) |
| `GET` | `/stops/nearby?lat&lon` | Ближайшие остановки |
| `GET` | `/stops/{id}/arrivals` | Рейсы, загруженность и источник |
| `POST` | `/reports` | Отметить загруженность |
| `POST` | `/reports/{id}/confirm` | Подтвердить или опровергнуть отметку |
| `GET` | `/alternatives?from&to&route` | Альтернативы с учётом загруженности |
| `GET` | `/analytics/heatmap` | Тепловая карта для мэрии |
| `WS` | `/live` | Live-обновления |

## Как запустить

```bash
# _заполнить после реализации_
# cv:       python cv/run.py --source data/bus.mp4 --api http://localhost:8000
# backend:  uvicorn backend.main:app --reload
# frontend: cd frontend && npm i && npm run dev
```

## MVP: чек-лист
- [ ] CV: инференс YOLO по видео, подсчёт `person`, отправка в API
- [ ] CV: скрипт оценки качества (MAE, точность уровня, FPS)
- [ ] Backend: остановки и маршруты Бишкека из OSM, приём данных с камер и отметок, fusion
- [ ] ML: прогноз загруженности и сравнение с базовой линией
- [ ] PWA: карта, рейсы на остановке с индикатором, отметка в один тап, альтернативы
- [ ] PWA: `/dashboard` для мэрии (live-счётчики и тепловая карта)
- [ ] Генератор синтетических данных (симуляция часа пик)
- [ ] Деплой и QR-код на демо
