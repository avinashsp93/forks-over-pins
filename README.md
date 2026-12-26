# Forks Over Pins

Forks Over Pins is a responsive chess tactics and visual-training application built with React, TypeScript, Vite, and Material UI.

## Training modules

- **Checkmate training:** Practice mate-in-1, mate-in-2, and mate-in-3 puzzles with move validation, scripted opponent replies, retry/progression controls, optional shuffle/auto-advance, and per-set history.
- **Who’s Guarding Whom?:** Identify which pieces attack one another, accounting for blockers, then practice with a changing board position.
- **Arrange What You Saw:** Memorize a chess position and reconstruct it from a piece tray, with scoring, reveal feedback, replay, and history.
- **Replicate Moves:** Watch a move sequence from an opening, middlegame, or endgame position, then reproduce it.

## Current development setup

The application currently runs as a Vite frontend:

```bash
npm install
npm run dev
```

Other scripts:

```bash
npm run build
npm run lint
npm test
```

## Project structure

The current frontend source is organized by feature and responsibility:

- `src/features/checkmates/` — checkmate training feature.
- `src/features/vision/` — vision-training feature and its modules.
- `src/components/shared/` — reusable UI components.
- `src/components/header/`, `chessboard/`, and `puzzle-panel/` — shared application components.
- `src/hooks/` — reusable React hooks.
- `src/navigation/` — URL-to-view mapping.
- `src/types/` — application data types.
- `src/data/` — active checkmate puzzle datasets.
- `public/data/` — on-demand Replicate Moves datasets.

See [Requirements](REQUIREMENTS.md), [Project Plan](PLAN.md), and [Asset Architecture](docs/ASSET-ARCHITECTURE.md) for more detail.

## Quality checks

Vitest and React Testing Library provide component and interaction tests. Oxlint is configured for linting, and the production build runs TypeScript project checks followed by Vite.
