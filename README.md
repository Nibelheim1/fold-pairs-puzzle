# Fold Pairs · 一折成双

A mobile-first HTML5 puzzle game about folding a blanket to pair matching socks. A short swipe folds one row or column; a longer swipe folds two. The player must reason about overlaps, obstacles, empty cells and the order of moves. The art is a deliberately tactile, cozy laundry-room world with knitted objects.

| Home | Interactive level |
| --- | --- |
| ![Home screen](screenshots/home.png) | ![First puzzle](screenshots/gameplay.png) |

These are actual captures from a fresh, offline headless Chromium session at 414 × 736 CSS pixels, not concept mockups.

## What is built

- **557 playable puzzles:** 192 campaign puzzles across eight chapters, plus 365 challenge puzzles. Campaign stars use the minimum-move solution, not a fixed timer.
- **Independent rule engine:** legality, folds, blocked cells, swaps and shortest-path search are separated from canvas rendering and gesture handling.
- **Long-term progression:** daily puzzles, collection rewards, unlockable patterns, achievements, undo and free hints.
- **Local-first runtime:** all production artwork and scripts are served locally; the game can build to an offline HTML file. Optional TapTap host integration is separate from the gameplay engine.
- **Defensive host bridge:** tests cover ad close/timeout/duplicate callbacks, consent, stale save choices, local-storage failure, foreground transitions and cloud-save conflicts. Ads and cloud sync are not required to play.

## Run locally

Requires Python 3.8+ and Node.js for the included tests; the game itself uses a modern browser with Canvas support.

```sh
python build.py
python -m http.server 8000 --directory dist/web
```

Open http://localhost:8000 and press Enter or select the large start button. Swipe in the desired fold direction, or press the arrow keys. Shift + arrow performs a long fold; Z undoes; H provides a hint. The generated release folder also includes a standalone offline HTML file and the H5 packaging candidate.

## Quality checks

Executed against this exact exported source snapshot on 2026-12-24:

```sh
node qa/verify-levels.cjs
node qa/platform.test.cjs
```

| Test | Result |
| --- | ---: |
| Story and challenge puzzles independently verified | 557 |
| Reachable states examined | 23,267 |
| Candidate actions checked | 209,403 |
| Simulated host integration scenarios passed | 21 |
| Offline browser smoke test | Launch, start a real puzzle, 0 uncaught errors and 0 failed requests |

See the fresh reports in `qa/`. The host integration tests use mocks, not real advertisements or live account/cloud services. The offline browser test proves launch and navigation in desktop Chromium; it does not certify mobile hardware or platform publication.

## Repository layout

- `src/engine.js`, `src/levels.js`: rules, solving and puzzle data
- `src/game.js`: canvas layout, input, progression and UI
- `src/platform.js`, `src/publisher.js`: optional host integration and configuration; publisher values remain blank
- `src/audio.js`: existing project audio implementation
- `art/`: compressed game artwork
- `qa/`: independent puzzle and simulated host tests with reports

For future development, useful tasks for an AI coding partner include making gesture regressions reproducible, stress-testing save recovery and reducing mobile rendering costs. These are development directions, not claims that Grok was used for the existing implementation.

## Scope

This is a review snapshot of a real game project, not a new product release. No account secrets, user saves, live advertising credentials, developer history or private production assets are included. Platform names describe compatibility only. This repository does not grant a blanket license to redistribute the code or artwork.

