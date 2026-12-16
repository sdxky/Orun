"""
Builds backend/routes.json: the simulated bus routes as polylines along real
Bishkek streets (OpenStreetMap data, routed by the public OSRM demo server).

Run once when the routes change, from backend/:  python scripts/build_routes.py
The backend itself only reads routes.json and never calls OSRM.
"""

import json
import urllib.request
from pathlib import Path

OSRM = "https://router.project-osrm.org/route/v1/driving/"

# Route number -> (name of the street it follows, waypoints (lat, lon) on it).
# Waypoints were taken from the street geometry in OSM, so OSRM keeps to it.
# Kept to the centre (about 2.5 km each) so all buses fit the app's map view.
ROUTES = {
    12: ("Чүй проспекти", [
        (42.87669, 74.5860),
        (42.87606, 74.6000),
        (42.87562, 74.6135),
    ]),
    7: ("Жусуп Абдрахманов көчөсү", [
        (42.8890, 74.61160),
        (42.8750, 74.61162),
        (42.8620, 74.61075),
    ]),
    42: ("Москва көчөсү", [
        (42.87037, 74.5860),
        (42.86974, 74.6000),
        (42.86917, 74.6135),
    ]),
}

OUT = Path(__file__).resolve().parent.parent / "routes.json"


def fetch_path(waypoints):

    coords = ";".join(f"{lon},{lat}" for lat, lon in waypoints)

    request = urllib.request.Request(
        f"{OSRM}{coords}?overview=full&geometries=geojson",
        headers={"User-Agent": "route-geometry-script/1.0"}
    )

    with urllib.request.urlopen(request, timeout=30) as response:
        data = json.load(response)

    if data.get("code") != "Ok":
        raise RuntimeError(f"OSRM: {data.get('code')}")

    return [
        (round(lat, 6), round(lon, 6))
        for lon, lat in data["routes"][0]["geometry"]["coordinates"]
    ]


def drop_backtracking(path, start, end):
    """
    OSRM may overshoot a waypoint and U-turn (divided avenues): keep only points
    that move forward along the start -> end direction.
    """

    dlat = end[0] - start[0]
    dlon = end[1] - start[1]

    def progress(point):
        return (point[0] - start[0]) * dlat + (point[1] - start[1]) * dlon

    kept = [path[0]]

    for point in path[1:]:
        if progress(point) > progress(kept[-1]):
            kept.append(point)

    return kept


def main():

    routes = {}

    for number, (street, waypoints) in ROUTES.items():

        path = drop_backtracking(
            fetch_path(waypoints),
            waypoints[0],
            waypoints[-1]
        )

        routes[str(number)] = {"street": street, "path": path}

        print(f"{number}: {street}, {len(path)} points")

    OUT.write_text(json.dumps(routes, ensure_ascii=False) + "\n")

    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()
