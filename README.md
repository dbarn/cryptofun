# Workspace Monorepo

A Yarn workspaces-based monorepo that hosts the foundational code for backend, mobile, and shared packages. It provides aligned tooling across workspaces with TypeScript, ESLint, Prettier, Husky, and commit linting out of the box.

## Project structure

```
.
├── backend/             # NestJS API scaffold
├── mobile/              # Expo (React Native) application scaffold
├── packages/
│   └── shared/          # Reusable TypeScript utilities shared across packages
├── .husky/              # Git hooks (pre-commit + commit-msg)
├── tsconfig.base.json   # Base TypeScript configuration shared by the workspaces
├── package.json         # Workspace root configuration and shared dev tooling
└── README.md
```

### Backend (`@project/backend`)
- NestJS starter with a simple health endpoint.
- Uses the shared logging and environment helpers for consistency.
- Ready-to-extend module/service/controller structure.

### Mobile (`@project/mobile`)
- Expo project entry with a simple welcome screen that demonstrates using shared utilities.
- Configured with Expo Babel preset and JSDOM-based Vitest setup.

### Shared utilities (`@project/shared`)
- Environment loader powered by `dotenv` and `zod` schema validation.
- Lightweight logger abstraction with log levels and contextual logging.
- Application error helpers for consistent error creation and logging across packages.

## Tooling

- **TypeScript** – shared configuration via `tsconfig.base.json` with per-package overrides.
- **ESLint + Prettier** – unified linting and formatting rules.
- **Vitest** – lightweight testing across packages (Node + JSDOM environments).
- **Husky + lint-staged** – enforces formatting on staged files and commit message conventions.
- **Commitlint** – conventional commit message validation.

## Getting started

1. Ensure you have **Node.js 18+** and **Yarn (Classic)** available.
2. Install dependencies:
   ```bash
   yarn install
   ```
3. Run package-level scripts:
   ```bash
   # Backend
   yarn workspace @project/backend lint
   yarn workspace @project/backend test
   yarn workspace @project/backend build

   # Mobile
   yarn workspace @project/mobile lint
   yarn workspace @project/mobile test
   yarn workspace @project/mobile build

   # Shared utilities
   yarn workspace @project/shared lint
   yarn workspace @project/shared test
   yarn workspace @project/shared build
   ```
4. Run root-level scripts:
   ```bash
   yarn lint   # Runs lint in every workspace
   yarn test   # Runs Vitest in every workspace
   yarn build  # Builds distributable assets for every workspace
   ```

## Environment configuration

The shared package exposes an `env` object and helper functions backed by `dotenv` and validated with `zod`.

1. Create environment files in the workspace root or individual packages (e.g. `.env`).
2. Define variables such as:
   ```dotenv
   NODE_ENV=development
   PORT=4000
   LOG_LEVEL=debug
   ```
3. Consume in code:
   ```ts
   import { env, loadEnv } from '@project/shared';

   console.log(env.PORT);           // Validated and typed
   const custom = loadEnv({ overrides: { PORT: 8080 } });
   ```

The loader automatically avoids using `dotenv` when running outside of a Node.js environment so it can safely be imported from React Native or web code. For non-Node runtimes you can inject configuration by assigning values to `globalThis.__env` before importing the helpers.

## Logging & error handling

`@project/shared` exports:

- `createLogger(context?, options?)`: obtain a contextual logger with leveled output.
- `logger`: a default root logger instance.
- `AppError`: rich error class with optional `statusCode` and `details` metadata.
- `handleError(error, logger?)`: normalize unknown errors and log them consistently.

Example usage:

```ts
import { AppError, createLogger, handleError } from '@project/shared';

const logger = createLogger('Example');

try {
  throw new AppError('Something went wrong', { statusCode: 400 });
} catch (error) {
  handleError(error, logger);
}
```

## Commit workflow

- Pre-commit hook automatically formats staged files via Prettier.
- Commit messages are validated against the Conventional Commits specification.
- Run `yarn prepare` after installing dependencies to ensure Husky hooks are set up (Yarn automatically runs this during install).

You're now ready to extend the backend API, mobile client, and shared utilities within a single cohesive repository.
