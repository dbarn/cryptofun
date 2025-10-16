# Infrastructure, Deployment, and Observability Overview

This document captures the baseline infrastructure, deployment pipeline, and observability expectations for the platform. It covers production hosting requirements, managed services, secrets handling, and the tooling that supports day-to-day operations.

## 1. Architectural Overview

The application is composed of the following deployable units:

| Component | Responsibility | Deployment Target |
| --- | --- | --- |
| **Backend API** | FastAPI service serving HTTP traffic, metrics, and health checks | Container image deployed to Kubernetes (preferred) or ECS/Fargate |
| **Worker** | Celery workers processing asynchronous jobs via Redis | Container image deployed as a scalable worker Deployment |
| **Database** | PostgreSQL 15 for relational data | Managed service (AWS RDS / GCP Cloud SQL / Azure Database for PostgreSQL) |
| **Cache / Queue** | Redis 7 used for caching and Celery broker | Managed service (AWS ElastiCache / GCP Memorystore / Azure Cache for Redis) |
| **Mobile App** | React Native client (Expo-compatible) | Distributed through App Store / Play Store with CI-produced bundles |

All backend and worker services build from the same Dockerfile using distinct build targets. The containers expose standard ports (8000 for HTTP, Celery via Redis queues) and expect configuration exclusively through environment variables.

## 2. Cloud Infrastructure Requirements

### Compute
- **Recommended**: Kubernetes cluster (EKS/GKE/AKS) with separate Deployments for the API and worker workloads.
- **Alternative**: AWS ECS on Fargate with distinct services for API and worker.
- **Ingress**: Managed load balancer terminating TLS (AWS ALB / GCP Load Balancer) routing to the API service. Health checks should target `/healthz`.

### Storage & Databases
- **PostgreSQL** 15 with automated backups, point-in-time recovery, high availability in production.
- **Redis** 7 with Multi-AZ support for queue durability and cache availability.

### Networking & Security
- Private subnets for services, public subnets for load balancers only.
- Security groups / firewall rules allowing API ingress on port 443 and internal traffic between API ↔ PostgreSQL/Redis.
- Secrets injected at runtime via the platform’s secret manager (e.g., AWS Secrets Manager or SSM Parameter Store) and mounted into Pods/Tasks as environment variables.

### Observability Stack
- **Metrics**: Scrape `/metrics` endpoint with Prometheus. Visualize using Grafana dashboards.
- **Logs**: Ship structured JSON logs to centralized logging (CloudWatch Logs, GCP Logging, ELK, or OpenSearch).
- **Tracing & Errors**: Sentry ingesting both backend and mobile telemetry. Optional OpenTelemetry exporter can be added later.

### Mobile Distribution
- Store signing keys (Android keystore, iOS certificates) securely in the CI secret store.
- Use Expo EAS or fastlane-based pipelines to produce store-ready binaries. Generated artifacts should be uploaded to a secure storage bucket prior to submission.

## 3. Environment Variable & Secrets Strategy

| Environment | Source | Notes |
| --- | --- | --- |
| **Local development** | `.env` file copied from `.env.example`; never committed. Loaded via `dotenv`. | Use `docker-compose` for dependencies. |
| **CI** | GitHub Actions encrypted secrets. | Provides runtime credentials for tests, migrations, artifact signing. |
| **Production** | Managed secret store (AWS SSM / Secrets Manager, GCP Secret Manager, Azure Key Vault). | Mounted as environment variables at deploy time. |

**Guidelines**
- Store no secrets in source control.
- Version non-sensitive configuration (feature flags, default TTLs) in code or config maps.
- Rotate credentials regularly; integrate with IAM roles/service accounts whenever possible.
- Maintain parity between staging and production by mirroring variable names and only varying values.

## 4. Deployment Workflow

1. **Build**: CI constructs Docker images for backend API (`backend` target) and worker (`worker` target). Images are tagged with the commit SHA and pushed to the registry (ECR/GCR/ACR).
2. **Test & Lint**: Automated during CI. Backend runs `ruff` and `pytest`. Mobile runs linting, Jest tests, and produces a build artifact.
3. **Database Migrations**: Run Alembic migrations (`alembic upgrade head`) inside a migration job prior to rolling out new backend/worker versions.
4. **Deploy**: On success, CD tool (e.g., ArgoCD, Flux, GitHub Actions CD job) updates the deployment manifests/terraform applying new image tags.
5. **Verification**: Health (`/healthz`) and readiness (`/readyz`) endpoints drive rollout monitoring. Metrics and logs feed dashboards for regression detection.

## 5. Observability Practices

### Logging
- All backend and worker logs are structured JSON via `structlog`, including request metadata (`request_id`, `method`, `path`, `status_code`).
- Request IDs are propagated in the `X-Request-ID` header allowing correlation across services and clients.

### Metrics
- Prometheus counters and histograms track HTTP request throughput and latency (`backend_request_count`, `backend_request_latency_seconds`).
- Gauges expose health of PostgreSQL (`backend_database_up`) and Redis (`backend_redis_up`).
- Build info metric (`backend_build_info`) publishes release metadata for dashboards.

### Tracing & Error Monitoring
- Sentry captures unhandled exceptions and performance traces from FastAPI and Celery workers.
- Mobile client initializes Sentry on app startup, capturing crashes, handled errors, and breadcrumbs.
- Sentry DSNs and environment labels are provided per environment.

### Health & Readiness
- `/healthz` checks critical dependencies (Postgres, Redis when enabled) and returns HTTP 503 on degradation.
- `/readyz` reports application readiness for orchestrator probes.
- Workers expose health through Celery task `app.tasks.health_check` (invokable via beat or monitoring job).

## 6. Credential Management for Push & Mobile

- **Push Notifications**: Store APNs keys and Firebase Server Keys as secrets. Expose them to the backend worker responsible for sending notifications.
- **Mobile Store Credentials**: Keep Apple App Store Connect API keys and Google Play Service Account JSON in CI secrets. Access only within dedicated build jobs.
- **Certificates & Keystores**: Encrypt and store keystores in secure storage (AWS Secrets Manager binary secrets or GitHub Actions encrypted files). Rotate on schedule.

## 7. Future Enhancements

- Adopt Infrastructure as Code (Terraform or Pulumi) to codify the above infrastructure and ensure repeatable environments.
- Layer in OpenTelemetry collectors for richer distributed tracing, exporting to Sentry, Tempo, or X-Ray.
- Expand worker pool autoscaling based on queue depth metrics exposed by Redis.
- Introduce canary deployments leveraging metrics-based analysis (e.g., Argo Rollouts) before global rollouts.

This document should evolve alongside system architecture. Update it whenever dependencies, hosting platforms, or operational procedures change.
