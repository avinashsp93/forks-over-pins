# Forks Over Pins

Forks Over Pins is a responsive chess tactics and visual-training application built with React, TypeScript, Vite, Material UI, and an Express API foundation.

## Training modules

- **Checkmate training:** Practice mate-in-1, mate-in-2, and mate-in-3 puzzles with move validation, scripted opponent replies, retry/progression controls, optional shuffle/auto-advance, and per-set history.
- **Who’s Guarding Whom?:** Identify which pieces attack one another, accounting for blockers, then practice with a changing board position.
- **Arrange What You Saw:** Memorize a chess position and reconstruct it from a piece tray, with scoring, reveal feedback, replay, and history.
- **Replicate Moves:** Watch a move sequence from an opening, middlegame, or endgame position, then reproduce it.

## Development

Install dependencies from the repository root:

```bash
npm install
```

Run this once after pulling the monorepo restructuring so npm can refresh the workspace lockfile before starting either app.

Start the frontend and API together:

```bash
npm run dev
```

The web app runs at `http://localhost:5173`; the API listens at `http://localhost:4000`. The API health endpoint is `GET /api/health`.

Run either application independently:

```bash
npm run dev:web
npm run dev:api
```

Other root commands:

```bash
npm run build
npm run lint
npm test
npm run preview:web
```

The API reads optional settings from `back-end/api/.env`. Copy `back-end/api/.env.example` to that filename to customize the port or allowed browser origins.

## Monorepo layout

- `front-end/` — React/Vite application, tests, and public assets.
- `back-end/api/` — Express API, configuration, middleware, routes, controllers, and services.
- `back-end/shared/` — TypeScript contracts shared between applications.
- `scripts/` — repository-wide developer utilities.
- `docs/` — architecture decisions and project documentation.

See [Requirements](REQUIREMENTS.md), [Project Plan](PLAN.md), [Code Organization](docs/CODE-ORGANIZATION.md), [API Architecture](docs/API-ARCHITECTURE.md), and [Asset Architecture](docs/ASSET-ARCHITECTURE.md).

## API security scope

The initial API foundation includes an explicit CORS origin allowlist, Helmet security headers, rate limiting, request-body limits, startup configuration validation, and centralized error responses. These controls are a baseline, not user authentication or authorization. Protected endpoints must receive appropriate identity and access-control checks before they are introduced.
