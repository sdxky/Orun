import random
from datetime import datetime, timezone

from levels import level_of
from routes import SPEED_MS, routes

# The simulation loop in main.py ticks this often.
TICK_SECONDS = 2

BUSES_PER_ROUTE = 1
CAPACITY = 70
SEATING_CAPACITY = 28

# The bus with the real edge device (cv/ POSTs to /cv/readings for it).
CV_VEHICLE_ID = 1

# Demo: buses in these positions on a route also carry a camera, whose readings
# the simulator generates itself, so the map shows camera buses without cv/.
SIMULATED_CAMERA_SLOTS = {0, 2, 4}

buses = []

vehicle_id = 1

for route_number, route in routes.items():

    # Buses of a route spread evenly over its loop, from a random point.
    offset = random.uniform(0, route.loop_length)

    for i in range(BUSES_PER_ROUTE):

        loop_distance = (
            offset + route.loop_length * i / BUSES_PER_ROUTE
        ) % route.loop_length

        latitude, longitude = route.position(loop_distance)

        has_camera = (
            vehicle_id == CV_VEHICLE_ID
            or i in SIMULATED_CAMERA_SLOTS
        )

        buses.append({
            "vehicle_id": vehicle_id,
            "route_number": route_number,
            "plate": f"01KG{route_number:03d}{chr(65 + i) * 2}",
            "capacity": CAPACITY,
            "seating_capacity": SEATING_CAPACITY,
            "people_count": random.randint(10, 90),
            "latitude": latitude,
            "longitude": longitude,
            # Meters driven along the route's loop (there and back).
            "loop_distance": round(loop_distance, 1),
            "has_camera": has_camera,
            "simulated_camera": (
                has_camera and vehicle_id != CV_VEHICLE_ID
            ),
            "camera_ts": None,
            "source": "SIMULATION",
            # Set from the demo panel (demo.py): the simulation keeps moving the
            # bus but leaves its passengers and source alone.
            "manual": False
        })

        vehicle_id += 1


def update_occupancy(bus):

    occupancy = bus["people_count"] / bus["capacity"]

    bus["occupancy"] = round(occupancy, 2)

    bus["available_seats"] = max(
        0,
        bus["seating_capacity"] - bus["people_count"]
    )

    bus["level"] = level_of(bus["people_count"])

    bus["ts"] = datetime.now(timezone.utc).isoformat()


def update_buses():

    for bus in buses:

        route = routes[bus["route_number"]]

        bus["loop_distance"] = round(
            (bus["loop_distance"] + SPEED_MS * TICK_SECONDS)
            % route.loop_length,
            1
        )

        latitude, longitude = route.position(bus["loop_distance"])

        bus["latitude"] = latitude
        bus["longitude"] = longitude

        if bus["manual"]:

            # A manual camera reading stays fresh until the panel lets go.
            if bus["source"] == "CAMERA":
                bus["camera_ts"] = datetime.now(timezone.utc).isoformat()

            update_occupancy(bus)
            continue

        if bus["source"] == "CAMERA":

            camera_time = datetime.fromisoformat(
                bus["camera_ts"]
            )

            age = (
                datetime.now(timezone.utc) - camera_time
            ).total_seconds()

            if age > 120:
                bus["source"] = "SIMULATION"

        if bus["simulated_camera"]:

            bus["source"] = "CAMERA"

            bus["camera_ts"] = datetime.now(
                timezone.utc
            ).isoformat()

        if bus["source"] == "SIMULATION" or bus["simulated_camera"]:

            bus["people_count"] = max(
                0,
                min(
                    105,
                    bus["people_count"] + random.randint(-5, 5)
                )
            )

        update_occupancy(bus)


for bus in buses:
    update_occupancy(bus)