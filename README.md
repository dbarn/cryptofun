# Project Infrastructure & Observability Starter

This repository contains the foundational infrastructure required to run the backend API, asynchronous workers, mobile application tooling, and observability plumbing.

## Getting Started

### Prerequisites
- Docker & Docker Compose
- Python 3.11+
- Node.js 18+

### Local Environment

1. Copy the example environment file and adjust values as needed:
   ```bash
   cp .env.example .env
   ```
   Update `env/backend.env` with any local overrides (database passwords, Sentry DSN, etc.).

2. Start the stack:
   ```bash
   docker compose up --build
   ```
   This launches Postgres, Redis, the FastAPI backend, and Celery workers. The backend is accessible on http://localhost:8000.

3. Apply database migrations (optional when not using the migrations profile by default):
   ```bash
   docker compose run --rm migrations
   ```

4. Run backend tests locally:
   ```bash
   pip install -r backend/requirements.txt
   pytest backend/tests
   ```

### Observability Endpoints
- **Health**: `GET /healthz`
- **Readiness**: `GET /readyz`
- **Metrics**: `GET /metrics` (Prometheus format)

Structured logs are emitted in JSON with request IDs to simplify log aggregation and tracing.

## Mobile Client

The `mobile/` directory contains a lightweight React Native-compatible starter with Sentry initialization. CI builds produce distributable bundles (placeholder artifacts for now) and run lint/tests.

## CI/CD Workflows

GitHub Actions workflows provide:
- Backend linting (`ruff`) and testing (`pytest`).
- Database migrations executed against a Postgres service container via Alembic.
- Mobile linting, tests, and artifact generation.
- Docker image builds for backend (`backend` target) and worker (`worker` target).

Refer to [`docs/infrastructure.md`](docs/infrastructure.md) for infrastructure requirements and operational guidelines.
