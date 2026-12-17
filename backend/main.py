import asyncio
import os
import secrets

from contextlib import asynccontextmanager, suppress
from datetime import datetime, timezone
from analytics import router as analytics_router

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi import HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware

from simulator import TICK_SECONDS, buses, update_buses, update_occupancy
from models import CvReading
from transport import router
from history import router as history_router, save_history
from demo import router as demo_router
import frontend
import replay

API_KEY = os.getenv("BUSFLOW_API_KEY", "")

FRONTEND_URL = os.getenv(
    "FRONTEND_URL",
    "http://localhost:5173"
)

# Optional pattern for more frontend origins, e.g. every Vercel preview deploy:
# https://orun(-[a-z0-9-]+)?\.vercel\.app
FRONTEND_ORIGIN_REGEX = os.getenv("FRONTEND_ORIGIN_REGEX") or None


async def simulation_loop():
    while True:
        update_buses()
        replay.tick()
        save_history()
        await asyncio.sleep(TICK_SECONDS)


@asynccontextmanager
async def lifespan(app: FastAPI):

    task = asyncio.create_task(simulation_loop())

    try:
        yield
    finally:
        task.cancel()

        with suppress(asyncio.CancelledError):
            await task


app = FastAPI(
    title="Orun API",
    version="1.2.0",
    lifespan=lifespan
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        FRONTEND_URL
    ],
    allow_origin_regex=FRONTEND_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


app.include_router(router)
app.include_router(analytics_router)
app.include_router(history_router)
app.include_router(demo_router)
app.include_router(replay.router)


@app.get("/")
def root():

    # The Railway image serves the app here (frontend.py).
    if frontend.ENABLED:
        return frontend.page("")

    return {
        "project": "ORUN",
        "status": "running"
    }


@app.get("/health")
def health():
    return {
        "status": "ok",
        "vehicles": len(buses)
    }


@app.get("/api/buses")
def get_buses():
    return buses


@app.get("/api/buses/{vehicle_id}")
def get_bus(vehicle_id: int):

    for bus in buses:

        if bus["vehicle_id"] == vehicle_id:
            return bus

    raise HTTPException(
        status_code=404,
        detail="Bus not found"
    )


@app.post("/cv/readings")
async def receive_camera_data(
    reading: CvReading,
    x_api_key: str = Header(default="")
):

    if not API_KEY:
        raise HTTPException(
            status_code=503,
            detail="API key not configured"
        )

    if not secrets.compare_digest(
        x_api_key.encode(),
        API_KEY.encode()
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid API key"
        )

    for bus in buses:

        if bus["vehicle_id"] == reading.vehicle_id:

            if not bus["has_camera"]:
                raise HTTPException(
                    status_code=400,
                    detail="Bus has no camera"
                )

            if reading.vehicle_id == replay.VEHICLE_ID and replay.active():
                raise HTTPException(409, "Recorded demo is playing")

            bus.pop("data_origin", None)
            bus["people_count"] = reading.people_count

            bus["source"] = "CAMERA"

            # A real reading wins over the demo panel.
            bus["manual"] = False

            bus["camera_ts"] = datetime.now(
                timezone.utc
            ).isoformat()

            update_occupancy(bus)

            return bus

    raise HTTPException(
        status_code=404,
        detail="Bus not found"
    )


@app.websocket("/live")
async def live(websocket: WebSocket):

    await websocket.accept()

    try:

        while True:

            await websocket.send_json(buses)

            await asyncio.sleep(2)

    except WebSocketDisconnect:
        pass


# Last: its catch-all route must not shadow the API above.
frontend.mount_frontend(app)
