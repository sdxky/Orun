from fastapi import APIRouter, HTTPException
from simulator import buses
from levels import LEVEL_IDS
from routes import SPEED_MS, distance_meters, routes, stops


router = APIRouter()


@router.get("/api/routes")
def get_routes():

    return [
        {
            "route_number": route.number,
            "street": route.street,
            "length_meters": round(route.length),
            "coordinates": route.path
        }
        for route in routes.values()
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

    route = routes[stop["route_number"]]

    for bus in buses:

        if bus["route_number"] != stop["route_number"]:
            continue

        distance = route.meters_until(
            bus["loop_distance"],
            stop["path_distance"]
        )

        eta = round(distance / SPEED_MS)

        arrivals.append({
            "vehicle_id": bus["vehicle_id"],
            "route_number": bus["route_number"],

            "eta_seconds": eta,

            # Same value; kept for clients that read the old field.
            "estimated_eta_seconds": eta,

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


def next_stop(bus):
    """The stop of the bus's route it reaches first."""

    route = routes[bus["route_number"]]

    return min(
        (s for s in stops if s["route_number"] == route.number),
        key=lambda s: route.meters_until(
            bus["loop_distance"],
            s["path_distance"]
        )
    )


@router.get("/api/buses/{vehicle_id}/alternatives")
def get_alternatives(vehicle_id: int):
    """
    Less crowded buses for someone waiting at this bus's next stop: the next
    buses of the same route (stops are not shared between routes yet) in a
    lower level, top 3 by estimated wait + crowding, as in /api/recommendations.
    """

    bus = next(
        (b for b in buses if b["vehicle_id"] == vehicle_id),
        None
    )

    if bus is None:

        raise HTTPException(
            status_code=404,
            detail="Bus not found"
        )

    stop = next_stop(bus)

    rank = LEVEL_IDS.index

    options = [
        arrival for arrival in get_arrivals(stop["id"])
        if arrival["vehicle_id"] != vehicle_id
        and rank(arrival["level"]) < rank(bus["level"])
    ]

    for option in options:

        option["score"] = round(
            option["estimated_eta_seconds"] +
            option["occupancy"] * 60,
            2
        )

    return sorted(
        options,
        key=lambda option: option["score"]
    )[:3]
