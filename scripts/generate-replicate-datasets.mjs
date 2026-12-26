import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { zstdDecompressSync } from "node:zlib";
import { Chess } from "chess.js";

const inputPath = process.argv[2];
if (!inputPath) {
  throw new Error("Usage: node scripts/generate-replicate-datasets.mjs <lichess-pgn.zst> [output-directory]");
}

const outputDirectory = resolve(
  process.argv[3] ?? "apps/web/public/data",
);
const OPENING_LIMIT = 10_000;
const POSITION_LIMIT = 5_000;
const PREFIX_PLIES = 12;
const STORED_PLIES = 20;
const START_FEN = new Chess().fen();
const SOURCE = "Lichess standard rated games, January 2013 (CC0)";

function decompressArchive(archive) {
  const chunks = [];
  let offset = 0;

  while (offset < archive.length) {
    if (archive.length - offset < 4) break;

    const magic = archive.readUInt32LE(offset);
    if ((magic & 0xfffffff0) === 0x184d2a50) {
      const frameSize = archive.readUInt32LE(offset + 4);
      offset += 8 + frameSize;
      continue;
    }

    const { buffer, engine } = zstdDecompressSync(archive.subarray(offset), {
      info: true,
    });
    if (engine.bytesWritten <= 0) {
      throw new Error(`Could not decode Zstandard frame at byte ${offset}`);
    }
    chunks.push(buffer);
    offset += engine.bytesWritten;
  }

  return Buffer.concat(chunks).toString("utf8");
}

function seededRandom(seed = 0x201301) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

const random = seededRandom();

function fenFingerprint(fen) {
  let first = 0x811c9dc5;
  let second = 0x27d4eb2d;
  for (let index = 0; index < fen.length; index += 1) {
    const character = fen.charCodeAt(index);
    first = Math.imul(first ^ character, 0x01000193);
    second = Math.imul(second ^ character, 0x5bd1e995);
  }
  return `${first >>> 0}:${second >>> 0}`;
}

function addToReservoir(reservoir, seen, entry, seenCount) {
  const fingerprint = fenFingerprint(entry.fen);
  if (seen.has(fingerprint)) return seenCount;
  seen.add(fingerprint);
  const nextCount = seenCount + 1;

  if (reservoir.length < POSITION_LIMIT) {
    reservoir.push(entry);
  } else {
    const candidateIndex = Math.floor(random() * nextCount);
    if (candidateIndex < POSITION_LIMIT) {
      reservoir[candidateIndex] = entry;
    }
  }

  return nextCount;
}

function isEndgame(chess) {
  const pieces = chess.board().flat().filter(Boolean);
  let queens = 0;
  let nonPawnMaterial = 0;

  for (const piece of pieces) {
    if (piece.type === "q") {
      queens += 1;
      nonPawnMaterial += 4;
    } else if (piece.type === "r") {
      nonPawnMaterial += 2;
    } else if (piece.type === "b" || piece.type === "n") {
      nonPawnMaterial += 1;
    }
  }

  return queens === 0 && nonPawnMaterial <= 8;
}

function writeJson(filename, contents) {
  writeFileSync(
    resolve(outputDirectory, filename),
    `${JSON.stringify(contents)}\n`,
  );
}

const pgn = decompressArchive(readFileSync(inputPath));
const gameChunks = pgn.split(/(?=^\[Event )/m).filter((game) => game.trim());
const openingGroups = new Map();
const middlePositions = [];
const endgamePositions = [];
const seenMiddle = new Set();
const seenEndgame = new Set();
let middleCount = 0;
let endgameCount = 0;
let parsedGames = 0;

for (const gamePgn of gameChunks) {
  const parsedGame = new Chess();
  try {
    parsedGame.loadPgn(gamePgn);
  } catch {
    continue;
  }

  const headers = parsedGame.header();
  const startFen = headers.FEN ?? START_FEN;
  let moves;
  try {
    moves = parsedGame.history({ verbose: true });
  } catch {
    continue;
  }
  if (moves.length < PREFIX_PLIES) continue;
  parsedGames += 1;
  if (parsedGames % 10_000 === 0) {
    console.log(`Processed ${parsedGames} games`);
  }

  const uciMoves = moves.map(
    (move) => `${move.from}${move.to}${move.promotion ?? ""}`,
  );

  if (moves.length >= STORED_PLIES) {
    const prefix = uciMoves.slice(0, PREFIX_PLIES).join(" ");
    const line = uciMoves.slice(0, STORED_PLIES);
    const lineKey = line.join(" ");
    let group = openingGroups.get(prefix);
    if (!group) {
      group = {
        games: 0,
        lines: new Map(),
        eco: headers.ECO ?? "",
        name: headers.Opening ?? "",
      };
      openingGroups.set(prefix, group);
    }
    group.games += 1;
    group.lines.set(lineKey, (group.lines.get(lineKey) ?? 0) + 1);
  }

  const position = new Chess(startFen);
  const firstPly = 16;
  const lastPly = moves.length - STORED_PLIES;
  for (let ply = 0; ply <= lastPly; ply += 1) {
    if (ply >= firstPly && ply <= 60) {
      const fen = position.fen();
      if (!isEndgame(position)) {
        middleCount = addToReservoir(
          middlePositions,
          seenMiddle,
          { fen, moves: uciMoves.slice(ply, ply + STORED_PLIES) },
          middleCount,
        );
      } else if (ply >= 30) {
        endgameCount = addToReservoir(
          endgamePositions,
          seenEndgame,
          { fen, moves: uciMoves.slice(ply, ply + STORED_PLIES) },
          endgameCount,
        );
      }
    }

    if (ply < moves.length) {
      const move = moves[ply];
      position.move({
        from: move.from,
        to: move.to,
        promotion: move.promotion,
      });
    }
  }
}

const openings = [...openingGroups.entries()]
  .map(([prefix, group]) => {
    const [line, games] = [...group.lines.entries()].sort(
      ([leftLine, leftCount], [rightLine, rightCount]) =>
        rightCount - leftCount || leftLine.localeCompare(rightLine),
    )[0];
    return {
      fen: START_FEN,
      moves: line.split(" "),
      games: group.games,
      continuationGames: games,
      prefix,
      eco: group.eco,
      name: group.name,
    };
  })
  .sort((left, right) => right.games - left.games || left.prefix.localeCompare(right.prefix))
  .slice(0, OPENING_LIMIT);

if (openings.length !== OPENING_LIMIT) {
  throw new Error(`Only found ${openings.length} distinct opening lines; expected ${OPENING_LIMIT}`);
}
if (middlePositions.length !== POSITION_LIMIT || endgamePositions.length !== POSITION_LIMIT) {
  throw new Error(
    `Insufficient unique positions: ${middlePositions.length} middlegame, ${endgamePositions.length} endgame`,
  );
}

mkdirSync(outputDirectory, { recursive: true });
writeJson("replicate-openings.json", {
  source: SOURCE,
  ranking: `${PREFIX_PLIES} half-move opening-prefix frequency`,
  entries: openings,
});
writeJson("replicate-positions.json", {
  source: SOURCE,
  middlegameCriteria: "At least 16 plies played; 20 plies of continuation; not classified as endgame",
  endgameCriteria: "At least 30 plies played; 20 plies of continuation; no queens and non-pawn material at most 8",
  middlegame: middlePositions,
  endgame: endgamePositions,
});

console.log(JSON.stringify({
  parsedGames,
  distinctOpeningLines: openings.length,
  middlegameCandidates: middleCount,
  endgameCandidates: endgameCount,
  outputDirectory,
}, null, 2));
