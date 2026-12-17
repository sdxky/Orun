"""
Demo panel next to the phone in the web app: sets one bus's passenger count by
hand, as a camera reading, so a pitch can show every level on cue.

On by default so the deployed demo has it; DEMO_CONTROLS=0 turns it off (then
the write endpoints answer 404). While on, anyone with the URL can change the
data.
"""

import os
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from simulator import buses, update_occupancy
import replay


router = APIRouter()

ENABLED = os.getenv("DEMO_CONTROLS", "1") != "0"


class ManualState(BaseModel):
    people_count: int = Field(ge=0, le=120)


def find_bus(vehicle_id: int):

    if not ENABLED:
        raise HTTPException(status_code=404, detail="Not found")

    bus = next(
        (b for b in buses if b["vehicle_id"] == vehicle_id),
        None
    )

    if bus is None:
        raise HTTPException(status_code=404, detail="Bus not found")

    return bus


@router.get("/api/demo")
def get_demo():

    return {"enabled": ENABLED}


@router.put("/api/demo/buses/{vehicle_id}")
def set_manual(vehicle_id: int, state: ManualState):

    bus = find_bus(vehicle_id)

    if vehicle_id == replay.VEHICLE_ID and replay.active():
        raise HTTPException(409, "Recorded demo is playing")
    bus.pop("data_origin", None)
    bus["manual"] = True
    bus["people_count"] = state.people_count
    bus["source"] = "CAMERA"
    bus["camera_ts"] = datetime.now(timezone.utc).isoformat()

    update_occupancy(bus)

    return bus


@router.delete("/api/demo/buses/{vehicle_id}")
def release_manual(vehicle_id: int):
    """Back to the simulation; a simulated camera takes over on the next tick."""

    bus = find_bus(vehicle_id)

    if vehicle_id == replay.VEHICLE_ID:
        replay.stop()
    bus.pop("data_origin", None)
    bus["manual"] = False
    bus["source"] = "SIMULATION"

    update_occupancy(bus)

    return bus
