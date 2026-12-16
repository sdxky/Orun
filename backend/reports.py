import time

from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from simulator import buses, update_occupancy


router = APIRouter()

reports = {}

REPORT_TTL = 600


class PassengerReport(BaseModel):
    vehicle_id: int = Field(gt=0)
    level: Literal["LOW", "MEDIUM", "HIGH"]


def apply_reports():

    for bus in buses:

        vehicle_id = bus["vehicle_id"]
        report = reports.get(vehicle_id)

        if report is None:
            continue

        age = time.monotonic() - report["time"]

        if age > REPORT_TTL:

            if bus["source"] == "REPORT":
                bus["source"] = "SIMULATION"

            del reports[vehicle_id]
            continue

        if bus["source"] == "CAMERA":
            continue

        levels = {
            "LOW": 0.30,
            "MEDIUM": 0.70,
            "HIGH": 1.00
        }

        bus["people_count"] = round(
            bus["capacity"] * levels[report["level"]]
        )

        bus["source"] = "REPORT"

        update_occupancy(bus)


@router.post("/reports")
async def create_report(report: PassengerReport):

    bus = next(
        (
            b for b in buses
            if b["vehicle_id"] == report.vehicle_id
        ),
        None
    )

    if bus is None:
        raise HTTPException(
            status_code=404,
            detail="Bus not found"
        )

    previous = reports.get(report.vehicle_id)

    if previous and time.monotonic() - previous["time"] < 10:
        raise HTTPException(
            status_code=429,
            detail="Try again later"
        )

    reports[report.vehicle_id] = {
        "level": report.level,
        "time": time.monotonic()
    }

    apply_reports()

    return {
        "status": "accepted",
        "vehicle": bus
    }