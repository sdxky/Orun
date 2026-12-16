# One image for Railway: builds the PWA, then the FastAPI backend serves it next to
# the API on the same origin (no CORS, no VITE_API_URL). backend/Dockerfile is the
# backend alone.

FROM node:22-alpine AS frontend

WORKDIR /app/frontend

COPY frontend/package.json frontend/package-lock.json ./
# Nothing in the build needs install scripts (esbuild/rolldown ship prebuilt binaries).
RUN npm ci --ignore-scripts

COPY frontend/ ./
RUN npm run build


FROM python:3.12-slim

WORKDIR /app

COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ .
COPY --from=frontend /app/frontend/dist ./static

ENV FRONTEND_DIST=/app/static

EXPOSE 8000

# Railway sets PORT. One process: all state lives in its memory.
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
