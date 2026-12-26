# Requirements and implemented behavior

This document describes the features currently implemented in Forks Over Pins.

## Develop

- No feature requests are currently pending.

## Shared app

- **Navigation:** The header provides checkmate-set selection (mate in 1, 2, or 3), a vision-training menu for the other three modules, and a Guest account dropdown with Profile, Settings, and Sign out placeholders. Account actions are not connected to authentication or routes.
- **Training layout:** Each module is presented in a shared layout with its board, status, streak where applicable, and controls.
- **Progress lifetime:** Training state and history are held in React state. They remain available while switching modules in the current app session, but are not persisted across a page reload.

## Checkmate training

- **Puzzle sets:** Three selectable JSON puzzle sets: `mate_in_1`, `mate_in_2`, and `mate_in_3`.
- **Move validation:** `chess.js` checks legality. A move is checked against the expected SAN in the stored solution; incorrect and illegal moves do not mutate the puzzle position.
- **Scripted opponent:** For multi-ply solutions, the opponent reply is played automatically from the stored line.
- **Feedback and move list:** Move status is reflected in the feedback and board styling; played SAN moves are displayed with move numbering and side-to-move orientation.
- **Retry and progression:** Retry resets the current puzzle. Next puzzle advances through the active set; optional shuffle avoids immediately repeating the current puzzle.
- **Automatic progression:** When enabled, the app advances after a solved or failed puzzle. When disabled, the player advances manually after solving.
- **Performance history:** Outcomes are tracked independently for each set, shown as solved, missed, or in-progress entries. Selecting an entry returns to that puzzle.
- **Progress counter and orientation:** The panel shows the active puzzle number and total; the board orientation follows the starting FEN's side to move.

## Who’s Guarding Whom?

- **Random position:** Each round places one queen, rook, bishop, and knight on distinct random squares.
- **Guard identification:** The player selects which other pieces each piece attacks, based on chess movement and blockers, then submits all answers together.
- **Round outcome:** A wrong answer ends the round and displays the mismatches. A correct answer increments the streak, moves one piece along a random unobstructed legal move, and presents the new relationships.
- **Move feedback:** The latest move is shown in the status area; the move list can be shown or hidden.
- **Restart:** After a failed round, Start again creates a new random position and resets the streak.

## Arrange What You Saw

- **Position setup:** The player chooses 1–12 pieces and a 1–60 second preview duration. The module generates a random position using unique piece types.
- **Recall interaction:** After the position is hidden, pieces can be dragged from the trays onto the board. Placed pieces can be repositioned or dragged off the board before submitting.
- **Scoring and feedback:** The score counts pieces placed on their exact original squares. Correct and incorrect placements are highlighted; incorrect results can reveal the original position.
- **Streak and next position:** A perfect result increments the streak; a missed result resets it. A fresh run can start another random position, and optional auto-advance starts another round after a result.
- **Performance history:** Each exercise stores its target, settings, outcome, and submitted answer. Selecting an entry displays the submitted board in read-only mode without starting the countdown. **Try this again** starts the same position over with its preview timer.
- **History progression:** After solving a replayed history entry, **Next position** selects the next unsolved entry in the existing timeline (wrapping to earlier entries if needed). It does not add a new history entry; if all entries are solved, the module reports that no unsolved positions remain.
- **Drag-and-drop reliability:** Reveal-animation pieces are rendered as static artwork, not draggable tray pieces, to avoid duplicate drag IDs.

## Replicate Moves

- **Exercise settings:** Choose an opening, middlegame, or endgame starting position; set a sequence length from 3–10 moves; and choose fast, normal, or slow playback. Editing the starting position or move count does not reroll the prepared line; changed settings take effect when **Start** is pressed.
- **Sequence preview:** A validated dataset supplies the position and moves. The module animates the line on the board and highlights the move being previewed.
- **Move recall:** The player reproduces the moves in order. `chess.js` validates legal moves, and the module checks each move against the stored sequence.
- **Feedback and controls:** Correct moves advance the sequence. An incorrect or illegal move ends the attempt, shows the sequence, and allows retry from the initial position. The player can also reset during recall or request a new exercise.
- **Auto-advance and history:** Optional auto-advance loads another exercise after success or failure. Selecting a history entry replays that exercise's preview sequence.

## Tests and checks

- Vitest and React Testing Library cover the app shell, checkmate engine and panel, Arrange What You Saw, and Replicate Moves.
- `npm run lint` runs Oxlint.
- `npm run build` runs the TypeScript project build and Vite production build.


## API foundation

- The Express service is located in `back-end/api` and exposes a public `GET /api/health` endpoint.
- CORS uses an explicit configured origin allowlist; Helmet adds common security headers; API requests are rate-limited; JSON request bodies are capped at 10 KB.
- API configuration validates the port and allowed origins at startup. Error and not-found responses use stable JSON shapes without exposing internal exception details.
- Shared API response contracts live in `back-end/shared`.
- The current API has no authentication, authorization, database, or protected user data. These must be designed before user-specific endpoints are introduced.
- During local development, the Vite server proxies `/api` requests to the Express service. Root `npm run dev` starts both workspaces.
