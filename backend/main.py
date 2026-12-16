import asyncio
import os
import secrets

from contextlib import asynccontextmanager, suppress
from datetime import datetime, timezone

from fastapi import FastAPI, WebSocket, Header
from fastapi import WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from simulator import buses, update_buses, update_occupancy
from models import CvReading


API_KEY = os.getenv("BUSFLOW_API_KEY")

FRONTEND_URL = os.getenv(
    "FRONTEND_URL",
    "http://localhost:5173"
)


async def run_simulation():

    while True:
        await asyncio.sleep(2)
        update_buses()


@asynccontextmanager
async def lifespan(app: FastAPI):

    task = asyncio.create_task(run_simulation())

    try:
        yield

    finally:
        task.cancel()

        with suppress(asyncio.CancelledError):
            await task


app = FastAPI(
    title="BusFlow API",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        FRONTEND_URL
    ],
    allow_methods=["*"],
    allow_headers=["*"]
)


@app.get("/")
def home():
    return {
        "message": "BusFlow Backend is running",
        "status": "online"
    }


@app.get("/api/buses")
async def get_buses():
    return buses


@app.post("/cv/readings")
async def cv_readings(
        reading: CvReading,
        x_api_key: str | None = Header(default=None)
):

    if not API_KEY:
        raise HTTPException(
            status_code=503,
            detail="API key is not configured"
        )

    if not x_api_key or not secrets.compare_digest(
        x_api_key.encode(), API_KEY.encode()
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

            bus["people_count"] = reading.people_count
            bus["source"] = "CAMERA"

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