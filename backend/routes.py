"""
Route geometry: polylines along real streets from routes.json (built by
scripts/build_routes.py), positions along them, and stops.

A bus drives a route to its end and back, so its position is a distance along
that loop: 0 .. length is there, length .. 2 * length is back.
"""

import json
from bisect import bisect_right
from math import radians, sin, cos, asin, sqrt
from pathlib import Path

# Simulated speed, also used for arrival estimates.
AVERAGE_SPEED_KMH = 20
SPEED_MS = AVERAGE_SPEED_KMH / 3.6

STOP_SPACING_M = 400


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


class Route:

    def __init__(self, number, street, path):

        self.number = number
        self.street = street
        self.path = [tuple(point) for point in path]

        # Distance from the start to each point of the path.
        self.cumulative = [0.0]

        for first, second in zip(self.path, self.path[1:]):
            self.cumulative.append(
                self.cumulative[-1] + distance_meters(*first, *second)
            )

        self.length = self.cumulative[-1]
        self.loop_length = 2 * self.length

    def to_path_distance(self, loop_distance):
        """Distance from the start of the path for a distance along the loop."""

        loop_distance %= self.loop_length

        if loop_distance <= self.length:
            return loop_distance

        return self.loop_length - loop_distance

    def position(self, loop_distance):
        """(lat, lon) of a bus that has driven loop_distance along the loop."""

        distance = self.to_path_distance(loop_distance)

        index = min(
            bisect_right(self.cumulative, distance) - 1,
            len(self.path) - 2
        )

        segment = self.cumulative[index + 1] - self.cumulative[index]
        share = (distance - self.cumulative[index]) / segment if segment else 0

        (lat1, lon1), (lat2, lon2) = self.path[index], self.path[index + 1]

        return (
            round(lat1 + (lat2 - lat1) * share, 6),
            round(lon1 + (lon2 - lon1) * share, 6)
        )

    def loop_distances(self, path_distance):
        """Where on the loop a point of the path is passed: there and back."""

        if path_distance in (0, self.length):
            return [path_distance]

        return [path_distance, self.loop_length - path_distance]

    def meters_until(self, from_loop_distance, to_path_distance):
        """How far a bus at from_loop_distance drives to reach a path point."""

        return min(
            (target - from_loop_distance) % self.loop_length
            for target in self.loop_distances(to_path_distance)
        )


def load_routes():

    data = json.loads(
        Path(__file__).with_name("routes.json").read_text()
    )

    return {
        int(number): Route(int(number), route["street"], route["path"])
        for number, route in data.items()
    }


routes = load_routes()


def build_stops():
    """A stop every STOP_SPACING_M along each route, ends included."""

    stops = []

    for route in routes.values():

        count = max(1, round(route.length / STOP_SPACING_M))

        for index in range(count + 1):

            path_distance = route.length * index / count
            lat, lon = route.position(path_distance)

            stops.append({
                "id": route.number * 100 + index,
                "name": f"Stop {route.number}-{index + 1}",
                "route_number": route.number,
                "street": route.street,
                "latitude": lat,
                "longitude": lon,
                "path_distance": round(path_distance, 1)
            })

    return stops


stops = build_stops()
