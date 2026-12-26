# Plan

## Product goal

Build a responsive chess tactics and vision-training app with independent practice modules, clear feedback, and per-module progress history.

## Status

The Vite + React + TypeScript app shell and four training modules are implemented. The checkmate trainer uses `chess.js` and `react-chessboard`; the vision modules add position-relationship, position-recall, and move-sequence exercises. See `REQUIREMENTS.md` for the implemented behavior by module.

## Implemented

- **Monorepo and API foundation:** The React/Vite frontend lives in `front-end`, an Express API lives in `back-end/api`, and shared response contracts live in `back-end/shared`. Root npm scripts start, build, lint, and test the workspaces. The API currently exposes a health endpoint with baseline security middleware.

- **App shell and navigation:** The header groups the three checkmate sets and the three vision exercises into menus, alongside a Guest account dropdown with placeholder Profile, Settings, and Sign out items. A shared training layout presents a board, status, streak, and module controls.
- **Checkmate training:** Mate-in-1/2/3 sets load from JSON. The engine validates moves against scripted SAN lines, plays scripted opponent replies, reports move status, supports retry and next-puzzle controls, and tracks per-set performance. Auto-advance and shuffle are optional.
- **Who’s Guarding Whom?:** A randomized four-piece position asks the user to identify every piece each piece guards. Correct submissions advance the board with a legal unobstructed move; an incorrect submission ends the round. A streak, feedback, and optional move list are provided.
- **Arrange What You Saw:** A randomized position is shown for a configurable preview, then the user rebuilds it from piece trays. Results score correctly placed pieces and are recorded in performance history. Selecting history shows the submitted board without a countdown; **Try this again** replays that position. After replaying a previous entry, **Next position** advances to an unsolved entry already in the history, or reports when none remain. Reveal animations render static pieces so they do not register duplicate drag-and-drop IDs alongside the tray pieces.
- **Replicate Moves:** Users select an opening, middlegame, or endgame position, choose a move count and playback speed, watch a move sequence, and reproduce it on the board. `chess.js` validates legal moves and the expected sequence. Retry, reset, new exercise, optional auto-advance, and performance history are available.
- **Testing and tooling:** Vitest and React Testing Library cover the app shell, checkmate engine and panel, Arrange What You Saw, and Replicate Moves. Oxlint and the TypeScript/Vite production build are configured.

## Follow-up work

- Expand and diversify the seeded checkmate puzzle datasets; validate every added solution line with `chess.js`.
- Decide whether streaks and performance histories should persist across page reloads; they currently live in React state.
- Add a show-solution or hint flow to checkmate training.
- Add focused automated tests for Who’s Guarding Whom? and additional interaction/accessibility coverage for drag-and-drop modules.
- Continue responsive and accessibility polish, especially for keyboard and touch interactions.
- Define authentication, authorization, and persistence requirements before adding protected API endpoints or a database.
