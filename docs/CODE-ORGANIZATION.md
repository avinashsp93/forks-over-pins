# Code organization and naming conventions

## Monorepo boundaries

- `apps/web` contains the browser application, Vite configuration, frontend tests, and public assets.
- `apps/api` contains the Express HTTP service, middleware, routes, controllers, and services.
- `packages/shared` contains contracts and types intentionally shared by applications.
- Root-level `scripts` contains repository-wide developer utilities, such as the combined development launcher.
- `apps/web/scripts` contains frontend-specific tooling, including the Replicate dataset generator.
- Root-level `docs` contains architecture decisions and project documentation.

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

- The web and API applications may depend on `packages/shared`.
- Shared packages must not depend on either application.
- The API must not import browser-only modules or frontend implementation details.
- Feature-specific UI belongs under its feature folder; genuinely reusable UI belongs under `apps/web/src/components/shared`.

## API security baseline

- CORS uses an explicit origin allowlist; it is not authentication.
- Helmet supplies common HTTP security headers.
- API requests are rate-limited and JSON request bodies are size-limited.
- Environment configuration is validated at startup.
- Error responses do not expose stack traces or internal exception details.
- Add authentication and authorization when protected user-specific endpoints are introduced. Do not treat the public health endpoint as evidence that protected routes are secured.
