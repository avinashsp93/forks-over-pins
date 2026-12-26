# Code organization and naming conventions

## Monorepo boundaries

- `front-end/` contains the React/Vite browser application, tests, and public assets.
- `back-end/api/` contains the Express HTTP service, configuration, middleware, routes, controllers, and services.
- `back-end/shared/` contains TypeScript contracts used by the API and intended for future cross-application use.
- Root-level `scripts/` contains repository-wide developer utilities, such as the combined development launcher.
- `front-end/scripts/` contains frontend-specific tooling, including the Replicate dataset generator.
- Root-level `docs/` contains architecture decisions and project documentation.

## Naming

- Directories use lowercase kebab-case: `puzzle-panel/`, `who-guards-whom/`.
- React components and their source files use PascalCase: `PuzzlePanel.tsx`.
- Component styles use the matching component filename: `PuzzlePanel.css`.
- Hooks use camelCase with the `use` prefix: `usePuzzleEngine.ts`.
- Utility modules use camelCase: `formatMoveHistory.ts`.
- Tests use the source filename plus `.test`: `PuzzlePanel.test.tsx`.
- Data filenames use lowercase kebab-case: `mate-in-1.json`.
- Environment variable names use uppercase snake case.

## Dependency direction

- The API may depend on `back-end/shared`; the shared package must not depend on the API.
- The web application must not import server-only modules.
- The API must not import browser-only modules or frontend implementation details.
- Feature-specific UI belongs under its feature folder; genuinely reusable UI belongs under `front-end/src/components/shared`.

## API security baseline

- CORS uses an explicit origin allowlist; it is not authentication.
- Helmet supplies common HTTP security headers.
- API requests are rate-limited and JSON request bodies are size-limited.
- Environment configuration is validated at startup.
- Error responses do not expose stack traces or internal exception details.
- Add authentication and authorization when protected user-specific endpoints are introduced. Do not treat the public health endpoint as evidence that protected routes are secured.
