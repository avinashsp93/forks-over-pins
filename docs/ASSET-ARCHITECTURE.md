# Asset and Media Architecture Audit

**Audited branch:** `refactor/application-architecture`  
**Audit date:** 2026-12-25

## Findings

The application source and public assets now live under `front-end`; the API foundation lives under `back-end/api`, and shared contracts live under `back-end/shared`. The recursive Git tree was complete (not truncated).

| Asset | Current size | Current use | Decision |
|---|---:|---|---|
| `front-end/public/chess-theme-background.jpg` | 67,952 bytes | Referenced by `front-end/src/index.css` as the page background | Keep in frontend public assets |
| `front-end/public/forks-over-pins-dark-mode.svg` | 1,243 bytes | Header brand image | Keep in frontend public assets |
| `front-end/public/forks-over-pins-light-mode.svg` | 1,202 bytes | Header identity logo | Keep in frontend public assets |
| `front-end/public/forks-over-pins-logo.svg` | 774 bytes | Browser favicon in `index.html` | Keep in frontend public assets |
| `front-end/public/data/replicate-openings.json` | 3,759,681 bytes (~3.59 MiB) | Loaded on demand by Replicate Moves | Keep as a static public dataset for now |
| `front-end/public/data/replicate-positions.json` | 2,172,603 bytes (~2.07 MiB) | Loaded on demand by Replicate Moves | Keep as a static public dataset for now |
| `chess-puzzles.pdf` | 5,456,704 bytes (~5.20 MiB) | No runtime reference found in the inspected application files | Retain for now; confirm with the repository owner before removing or relocating |
| `raw-data-json/mate_in_1.json` | 11,603 bytes | No runtime import found in the inspected application files | Retain as source/reference data pending provenance confirmation |
| `raw-data-json/mate_in_2.json` | 46,218 bytes | No runtime import found in the inspected application files | Retain as source/reference data pending provenance confirmation |
| `raw-data-json/mate_in_3.json` | 108,135 bytes | No runtime import found in the inspected application files | Retain as source/reference data pending provenance confirmation |
| `front-end/src/data/mate-in-1.json` | 14,042 bytes | Imported by the checkmate puzzle engine | Keep; bundled with the frontend |
| `front-end/src/data/mate-in-2.json` | 46,997 bytes | Imported by the checkmate puzzle engine | Keep; bundled with the frontend |
| `front-end/src/data/mate-in-3.json` | 117,571 bytes | Imported by the checkmate puzzle engine | Keep; bundled with the frontend |

No PNG, GIF, WebP, video, or standalone font assets were found in the tracked repository. Chess piece artwork is supplied by the existing chessboard library.

## Runtime loading and data ownership

- The checkmate datasets are imported directly from `front-end/src/data` by `usePuzzleEngine` (`mate-in-1.json`, `mate-in-2.json`, and `mate-in-3.json`); Vite includes them in the frontend build.
- Replicate Moves requests one of the two JSON files from `front-end/public/data` only when that module needs it. The existing loader validates the payload and caches successful in-flight/completed requests in memory.
- The raw checkmate JSON files and the app's `front-end/src/data` JSON files are not byte-identical and have different record counts. They must not be treated as safe duplicates or deleted without understanding their provenance.
- The dataset-generation script writes the Replicate Moves datasets into `front-end/public/data` by default. It documents Lichess standard rated games, January 2013 (CC0), as the source.

## Architecture decisions

### Keep public chess datasets in the frontend

The repository now has an Express API foundation for future server-side capabilities. It currently exposes only a health endpoint and does not proxy public chess datasets. Add authentication, authorization, persistence, or protected asset delivery only alongside real features that require them.

### Keep small brand and presentation assets local

The background and three SVG brand assets are small, directly used by the UI, and appropriate for Vite's `public` directory. They do not need an API or separate storage service.

### Keep Replicate Moves data as static assets for now

The combined size of the two datasets is about 5.66 MiB. They are fetched on demand rather than imported into the initial JavaScript module graph. Static hosting/CDN delivery is a suitable fit at this scale. Confirm that the production host enables Brotli or gzip compression and sensible cache headers. If the datasets grow substantially or need independent versioning, evaluate object storage/CDN delivery; retain the same URL/data contract or add a small manifest before changing the loader.

### Do not delete or relocate the PDF and raw puzzle data yet

The PDF is relatively large and no runtime use was found in the inspected application files. The raw puzzle JSON files are also not imported by the app, but they differ from the active datasets. They may be source material or working artifacts. Keep them in place until the repository owner confirms whether they are needed. If they are retained as project documentation/source data, consider moving them to a clearly named `docs/` or `data-source/` location in a separate, explicitly approved cleanup.

## Follow-up recommendations

1. Confirm the intended purpose and ownership of `chess-puzzles.pdf` and `raw-data-json/` before any cleanup.
2. Verify production static-host compression and deep-link fallback configuration at deployment time.
3. Consider versioned dataset filenames or a manifest only when dataset updates need independent cache invalidation.
4. Extend the API only when a real server-side capability is defined (accounts, persistence, uploads, protected data, or dynamic dataset administration).

The active checkmate datasets were renamed to kebab-case filenames and moved with the frontend into `front-end`; their JSON contents and runtime behavior were not changed. The unreferenced raw source datasets and PDF remain untouched.