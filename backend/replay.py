"""Replay ONLY precomputed, recorded CV results. Never accepts passenger counts from the browser."""
import json
import math
import os
import time
from bisect import bisect_right
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from simulator import buses, update_occupancy

router = APIRouter(prefix="/api/replay", tags=["Recorded demo"])
ROOT = Path(__file__).with_name("replay_assets")
VIDEO = ROOT / "bus12.mp4"
EVENTS = ROOT / "bus12.json"
VEHICLE_ID = 1
DEMO_ENABLED = os.getenv("DEMO_CONTROLS", "1") != "0"
started = None
run_id = 0


def load():
    if not DEMO_ENABLED or not VIDEO.is_file() or not EVENTS.is_file():
        return None
    try:
        data = json.loads(EVENTS.read_text())
        duration = float(data["duration"])
        events = data["events"]
        times = [float(e["time"]) for e in events]
        counts = [e["people_count"] for e in events]
        if (
            not math.isfinite(duration) or not 0 < duration <= 900
            or not times or times[0] != 0 or counts[0] != 65
            or times != sorted(set(times)) or times[-1] > duration
            or any(not math.isfinite(t) or t < 0 for t in times)
            or any(type(c) is not int or c < 0 or c > 1000 for c in counts)
        ):
            return None
        return duration, times, counts
    except (OSError, ValueError, KeyError, TypeError, IndexError):
        return None


recording = load()


def active():
    return bool(recording and started is not None and time.monotonic() - started < recording[0])


def current():
    if recording is None:
        return {"enabled": False}
    duration, times, counts = recording
    elapsed = min(duration, max(0.0, time.monotonic() - started)) if started is not None else 0.0
    count = counts[bisect_right(times, elapsed) - 1]
    return {
        "enabled": True, "vehicle_id": VEHICLE_ID, "run_id": run_id,
        "state": "idle" if started is None else "playing" if elapsed < duration else "finished",
        "position": round(elapsed, 3), "duration": duration, "people_count": count,
    }


def tick():
    # Also publish the final count. Stop updating if another source takes over.
    if recording is None or started is None:
        return
    bus = next((b for b in buses if b["vehicle_id"] == VEHICLE_ID), None)
    if bus is None or (not active() and bus.get("data_origin") != "RECORDED_VIDEO"):
        return
    state = current()
    bus["manual"] = True
    bus["source"] = "CAMERA"  # Existing UI protocol; origin explicitly distinguishes replay.
    bus["data_origin"] = "RECORDED_VIDEO"
    bus["camera_ts"] = datetime.now(timezone.utc).isoformat()
    bus["people_count"] = state["people_count"]
    update_occupancy(bus)


@router.get("")
async def status():
    return current()


@router.get("/video")
async def video():
    if recording is None:
        raise HTTPException(404, "Recording unavailable")
    return FileResponse(VIDEO, media_type="video/mp4")


@router.post("/start")
async def start():
    global started, run_id
    if recording is None:
        raise HTTPException(404, "Recording unavailable")
    # Multiple viewers join the same run, without resetting it.
    if started is None or not active():
        started = time.monotonic()
        run_id += 1
        tick()
    return current()


def stop():
    global started
    started = None
