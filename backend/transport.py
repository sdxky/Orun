from math import radians, sin, cos, asin, sqrt

from fastapi import APIRouter, HTTPException
from simulator import buses, tracks


router = APIRouter()

AVERAGE_SPEED_KMH = 20

stops = []


for route_number, track in tracks.items():

    for index, (lat, lon) in enumerate(track):

        stops.append({
            "id": route_number * 100 + index,
            "name": f"Stop {route_number}-{index + 1}",
            "route_number": route_number,
            "latitude": lat,
            "longitude": lon,
            "track_index": index
        })


def distance_meters(lat1, lon1, lat2, lon2):

    radius = 6371000

    lat1 = radians(lat1)
    lon1 = radians(lon1)

    lat2 = radians(lat2)
    lon2 = radians(lon2)

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = (
        sin(dlat / 2) ** 2 +
        cos(lat1) * cos(lat2) *
        sin(dlon / 2) ** 2
    )

    return 2 * radius * asin(sqrt(min(1, a)))


@router.get("/api/routes")
def get_routes():

    return [
        {
            "route_number": number,
            "coordinates": track
        }
        for number, track in tracks.items()
    ]


@router.get("/api/stops")
def get_stops():

    return stops


@router.get("/stops/nearby")
def get_nearby_stops(lat: float, lon: float):

    nearby = []

    for stop in stops:

        distance = distance_meters(
            lat,
            lon,
            stop["latitude"],
            stop["longitude"]
        )

        nearby.append({
            **stop,
            "distance_meters": round(distance, 1),

            "distance": (
                (stop["latitude"] - lat) ** 2 +
                (stop["longitude"] - lon) ** 2
            ) ** 0.5
        })

    return sorted(
        nearby,
        key=lambda stop: stop["distance_meters"]
    )[:5]


@router.get("/stops/{stop_id}/arrivals")
def get_arrivals(stop_id: int):

    stop = next(
        (s for s in stops if s["id"] == stop_id),
        None
    )

    if stop is None:

        raise HTTPException(
            status_code=404,
            detail="Stop not found"
        )

    arrivals = []

    for bus in buses:

        if bus["route_number"] != stop["route_number"]:
            continue

        track = tracks[bus["route_number"]]

        current = bus["track_index"]
        target = stop["track_index"]

        steps = (target - current) % len(track)

        distance = 0

        for i in range(steps):

            first = track[(current + i) % len(track)]
            second = track[(current + i + 1) % len(track)]

            distance += distance_meters(
                first[0],
                first[1],
                second[0],
                second[1]
            )

        speed = AVERAGE_SPEED_KMH / 3.6

        estimated_eta = round(distance / speed)

        arrivals.append({
            "vehicle_id": bus["vehicle_id"],
            "route_number": bus["route_number"],

            "eta_seconds": steps * 2,

            "estimated_eta_seconds": estimated_eta,

            "distance_meters": round(distance, 1),

            "people_count": bus["people_count"],
            "occupancy": bus["occupancy"],
            "available_seats": bus["available_seats"],
            "level": bus["level"],
            "source": bus["source"]
        })

    return sorted(
        arrivals,
        key=lambda bus: bus["eta_seconds"]
    )


@router.get("/api/recommendations")
def get_recommendations(stop_id: int):

    arrivals = get_arrivals(stop_id)

    for bus in arrivals:

        bus["score"] = round(
            bus["eta_seconds"] +
            bus["occupancy"] * 60,
            2
        )

    return sorted(
        arrivals,
        key=lambda bus: bus["score"]
    )[:3]