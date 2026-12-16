from fastapi import APIRouter, HTTPException
from simulator import buses, tracks

router = APIRouter()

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

        steps = (
            stop["track_index"] - bus["track_index"]
        ) % len(track)

        arrivals.append({
            "vehicle_id": bus["vehicle_id"],
            "route_number": bus["route_number"],
            "eta_seconds": steps * 2,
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
@router.get("/stops/nearby")
def get_nearby_stops(lat: float, lon: float):

    nearby = []

    for stop in stops:
        distance = (
            (stop["latitude"] - lat) ** 2
            + (stop["longitude"] - lon) ** 2
        ) ** 0.5

        nearby.append({
            **stop,
            "distance": distance
        })

    return sorted(
        nearby,
        key=lambda stop: stop["distance"]
    )[:5]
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