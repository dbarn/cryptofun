# Mobile Observability Starter

This directory contains a lightweight TypeScript setup that demonstrates how the mobile client integrates observability primitives:

- **Sentry** for crash/error capture and performance tracing (`src/telemetry.ts`).
- **Structured logging** via JSON console logs (`src/logger.ts`).
- **CI Artifact** generation that simulates producing a distributable build (`scripts/create-artifact.js`).

## Usage

```bash
cd mobile
SENTRY_SKIP_AUTO_SETUP=1 npm install
npm run lint
npm test
npm run build
npm run artifact
```

> The `SENTRY_SKIP_AUTO_SETUP` flag avoids running the native auto-linker during installation, which is sufficient for this template project.

Artifacts are written to `mobile/artifacts/` and automatically uploaded during CI runs.

Environment variables such as `MOBILE_SENTRY_DSN` and `MOBILE_ENVIRONMENT` should be provided through your secrets manager in production. For local development you can export them before launching Expo or the native bundler.
