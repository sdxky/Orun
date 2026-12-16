"""
Serves the built PWA (frontend/dist) next to the API, as in the root Dockerfile
for Railway: one origin for the app, the API and WS /live. Off unless
FRONTEND_DIST points at a build, so `uvicorn main:app` alone stays API-only.
"""

import os
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

_dist = os.getenv("FRONTEND_DIST")

DIST = Path(_dist).resolve() if _dist else None

ENABLED = DIST is not None and (DIST / "index.html").is_file()

# API paths: an unknown one stays a 404 instead of getting the app's HTML.
API_PREFIXES = (
    "api/", "cv/", "stops/", "analytics/",
    "live", "health", "docs", "redoc", "openapi.json"
)

# index.html, sw.js and the manifest must be re-checked on every visit.
NO_CACHE = {"Cache-Control": "no-cache"}


class HashedAssets(StaticFiles):
    """Vite puts a content hash in every /assets name, so they never change."""

    async def get_response(self, path, scope):

        response = await super().get_response(path, scope)

        if response.status_code == 200:
            response.headers["Cache-Control"] = (
                "public, max-age=31536000, immutable"
            )

        return response


def page(path: str) -> FileResponse:
    """A file of the build, or index.html for app URLs such as /bus/2."""

    if path.startswith(API_PREFIXES):
        raise HTTPException(status_code=404, detail="Not found")

    file = (DIST / path).resolve()

    if path and file.is_file() and file.is_relative_to(DIST):
        return FileResponse(file, headers=NO_CACHE)

    return FileResponse(DIST / "index.html", headers=NO_CACHE)


def mount_frontend(app: FastAPI):
    """Call after every API route: the catch-all below must come last."""

    if not ENABLED:
        return

    app.mount(
        "/assets",
        HashedAssets(directory=DIST / "assets"),
        name="assets"
    )

    @app.get("/{path:path}", include_in_schema=False)
    def frontend(path: str):
        return page(path)
