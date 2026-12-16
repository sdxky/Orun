from fastapi import APIRouter
from simulator import buses


router = APIRouter()


@router.get("/analytics/summary")
def get_summary():

    total_buses = len(buses)

    total_passengers = sum(
        bus["people_count"] for bus in buses
    )

    total_capacity = sum(
        bus["capacity"] for bus in buses
    )

    return {
        "total_buses": total_buses,
        "total_passengers": total_passengers,
        "average_occupancy": round(
            total_passengers / total_capacity, 2
        ) if total_capacity else 0,
        "low": sum(
            b["level"] == "LOW" for b in buses
        ),
        "medium": sum(
            b["level"] == "MEDIUM" for b in buses
        ),
        "high": sum(
            b["level"] == "HIGH" for b in buses
        ),
        "over_capacity": sum(
            b["people_count"] > b["capacity"]
            for b in buses
        )
    }


@router.get("/analytics/routes")
def get_route_analytics():

    routes = {}

    for bus in buses:

        number = bus["route_number"]

        if number not in routes:
            routes[number] = {
                "route_number": number,
                "total_buses": 0,
                "total_passengers": 0,
                "total_capacity": 0,
                "crowded_buses": 0
            }

        route = routes[number]

        route["total_buses"] += 1
        route["total_passengers"] += bus["people_count"]
        route["total_capacity"] += bus["capacity"]

        if bus["level"] == "HIGH":
            route["crowded_buses"] += 1

    for route in routes.values():

        route["average_occupancy"] = round(
            route["total_passengers"] /
            route["total_capacity"], 2
        )

    return sorted(
        routes.values(),
        key=lambda route: route["average_occupancy"],
        reverse=True
    )


@router.get("/analytics/heatmap")
def get_heatmap():

    return [
        {
            "vehicle_id": bus["vehicle_id"],
            "route_number": bus["route_number"],
            "latitude": bus["latitude"],
            "longitude": bus["longitude"],
            "intensity": min(bus["occupancy"], 1.0),
            "occupancy": bus["occupancy"],
            "level": bus["level"],
            "source": bus["source"]
        }
        for bus in buses
    ]