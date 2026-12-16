import time

from collections import deque
from datetime import datetime, timezone

from fastapi import APIRouter
from simulator import buses
from levels import CROWDED


router = APIRouter()

HISTORY_INTERVAL = 10

history = deque(maxlen=360)

last_saved = None


def calculate_stats(vehicles):

    total_people = sum(
        bus["people_count"] for bus in vehicles
    )

    total_capacity = sum(
        bus["capacity"] for bus in vehicles
    )

    return {
        "total_buses": len(vehicles),
        "total_passengers": total_people,
        "average_occupancy": round(
            total_people / total_capacity, 2
        ) if total_capacity else 0,
        "crowded_buses": sum(
            bus["level"] in CROWDED
            for bus in vehicles
        ),
        "camera_buses": sum(
            bus["source"] == "CAMERA"
            for bus in vehicles
        )
    }


def save_history():

    global last_saved

    now = time.monotonic()

    if last_saved is not None:
        if now - last_saved < HISTORY_INTERVAL:
            return

    last_saved = now

    routes = {}

    for bus in buses:

        number = bus["route_number"]

        if number not in routes:
            routes[number] = []

        routes[number].append(bus)

    snapshot = {
        "timestamp": datetime.now(
            timezone.utc
        ).isoformat(),

        "city": calculate_stats(buses),

        "routes": {
            number: calculate_stats(vehicles)
            for number, vehicles in routes.items()
        }
    }

    history.append(snapshot)


@router.get("/analytics/history")
def get_history(route_number: int | None = None):

    result = []

    for snapshot in history:

        if route_number is None:

            result.append({
                "timestamp": snapshot["timestamp"],
                **snapshot["city"]
            })

        elif route_number in snapshot["routes"]:

            result.append({
                "timestamp": snapshot["timestamp"],
                "route_number": route_number,
                **snapshot["routes"][route_number]
            })

    return result