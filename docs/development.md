# Development & Extension Guide

## Prerequisites
- Node.js 20+ (verified on Node `v24.12.0`)
- npm 10+

> **Windows PowerShell Note**: If `npm` / `npx` scripts are blocked by execution policy (`PSSecurityException`), invoke `npm.cmd` and `npx.cmd` instead.

## Commands

| Command | Purpose |
| --- | --- |
| `npm.cmd install` | Install exact dependencies (`phaser@4.3.0`, `vite`, `typescript`, `vitest`) |
| `npm.cmd run dev` | Start local Vite dev server on `http://localhost:5173` |
| `npx.cmd tsc --noEmit` | Run strict TypeScript type check |
| `npm.cmd test` | Run headless Vitest test suite (`tests/**/*.test.ts`) |
| `npm.cmd run build` | Type-check and compile production bundle to `dist/` |
| `npm.cmd run preview` | Preview the built production bundle locally |

## Test Suite Overview
- `tests/i18n.test.ts` — Verifies EN/ES key parity, non-empty strings, interpolation, and locale toggling.
- `tests/inventory.test.ts` — Verifies item stacking/removal, consumable caps & injury relief, and equipment slots.
- `tests/investigation.test.ts` — Verifies the exact 5-person squad roles, Mechanic tool upgrades, labor reductions, tier-2 gating, alive/deceased resolution, and completion detection.
- `tests/doctorMinigame.test.ts` — Verifies wound pipelines, tool validation, stitch sequence, stability penalties, S-grade healing rewards, and emergency failure state.

## Adding New Content

### Adding a New Item
1. Add the entry to `ITEMS` in `src/data/items.ts`.
2. Add `item.<id>.name` and `item.<id>.desc` to both `src/i18n/en.ts` and `src/i18n/es.ts`.
3. Optionally reference it in `WORLD_PICKUPS` (`src/data/worldMap.ts`) or merchant `shopOffers` (`src/data/npcs.ts`).

### Adding a New Obstacle
1. Append to `WORLD_OBSTACLES` in `src/data/worldMap.ts`.
2. Ensure its tile is walkable (`forceWalkable` runs automatically in `buildWorldTileGrid()`).
3. Define `minToolTier` (`1`, `2`, or `3`) and salvage `loot`.

### Modifying the World Map
Edit `buildWorldTileGrid()` in `src/data/worldMap.ts`. Critical spawn points, NPCs, pickups, clues, obstacles, and missing persons are automatically forced walkable.

### Troubleshooting
- **Missing translation key warning**: Run `npm.cmd test` — `tests/i18n.test.ts` catches missing or blank EN/ES keys immediately.
- **No audio heard**: Modern browsers require a user click/keypress before unlocking Web Audio; `SoundManager` resumes `AudioContext` on first interaction.
