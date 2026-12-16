import random
from datetime import datetime, timezone

tracks = {
    12: [
        (42.8750, 74.5900),
        (42.8750, 74.5910),
        (42.8750, 74.5920),
        (42.8750, 74.5930),
        (42.8750, 74.5940)
    ],

    7: [
        (42.8700, 74.6000),
        (42.8710, 74.6000),
        (42.8720, 74.6000),
        (42.8730, 74.6000),
        (42.8740, 74.6000)
    ],

    42: [
        (42.8800, 74.6100),
        (42.8800, 74.6110),
        (42.8800, 74.6120),
        (42.8800, 74.6130),
        (42.8800, 74.6140)
    ]
}

buses = []

for vehicle_id, route_number in enumerate(tracks, start=1):

    latitude, longitude = tracks[route_number][0]

    buses.append({
        "vehicle_id": vehicle_id,
        "route_number": route_number,
        "capacity": 70,
        "seating_capacity": 28,
        "people_count": random.randint(10, 90),
        "latitude": latitude,
        "longitude": longitude,
        "track_index": 0,
        "has_camera": vehicle_id == 1,
        "camera_ts": None,
        "source": "SIMULATION"
    })


def update_occupancy(bus):

    occupancy = bus["people_count"] / bus["capacity"]

    bus["occupancy"] = round(occupancy, 2)

    bus["available_seats"] = max(
        0, bus["seating_capacity"] - bus["people_count"]
    )

    if occupancy < 0.5:
        bus["level"] = "LOW"

    elif occupancy < 0.85:
        bus["level"] = "MEDIUM"

    else:
        bus["level"] = "HIGH"

    bus["ts"] = datetime.now(timezone.utc).isoformat()


def update_buses():

    for bus in buses:

        track = tracks[bus["route_number"]]

        bus["track_index"] = (
            bus["track_index"] + 1
        ) % len(track)

        latitude, longitude = track[bus["track_index"]]

        bus["latitude"] = latitude
        bus["longitude"] = longitude

        if bus["source"] == "CAMERA":
            camera_time = datetime.fromisoformat(
                bus["camera_ts"]
            )

            age = (
                datetime.now(timezone.utc) - camera_time
            ).total_seconds()

            if age > 120:
                bus["source"] = "SIMULATION"

        if bus["source"] == "SIMULATION":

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