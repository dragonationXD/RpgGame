# Development & Extension Guide

## Prerequisites
- Node.js 20+ (verified on Node `v24.12.0`)
- npm 10+

> **Windows PowerShell Note**: If `npm` / `npx` scripts are blocked by execution policy (`PSSecurityException`), invoke `npm.cmd` and `npx.cmd` instead. Always chain commands with `;` rather than `&&` or `||` in PowerShell 5.1.

## Commands

| Command | Purpose |
| --- | --- |
| `npm.cmd install` | Install exact dependencies (`phaser@4.3.0`, `vite`, `typescript`, `vitest`) |
| `npm.cmd run dev` | Start local Vite dev server on `http://localhost:5173` |
| `npx.cmd tsc --noEmit` | Run strict TypeScript type check |
| `npm.cmd test` | Run headless Vitest test suite (`tests/**/*.test.ts`) |
| `npm.cmd run build` | Type-check and compile production bundle to `dist/` |
| `npm.cmd run preview` | Preview the built production bundle locally |

## Test Suite Overview (8 Files, 37 Tests)
- `tests/i18n.test.ts` (2 tests) — Verifies EN/ES key parity, non-empty values, interpolation, and locale toggling.
- `tests/allergy.test.ts` (5 tests) — Verifies 12 allergens across 4 categories, 4-category profile generation for **Exek** (`???`, age `15`), dual body+face triggers, and the **≤58% fatal blood threshold**.
- `tests/health.test.ts` (6 tests) — Verifies bleeding vs. non-bleeding injury profiles, amputated stump bleeding & prosthetic sealing, natural scarring faster at Base Camp/Apartment, latex-free `compression_wrap` selection, `medkit` staunch-all, and lethal hemorrhage at `≤58%`.
- `tests/inventory.test.ts` (4 tests) — Verifies stacking/removal, consumable caps & injury relief, equipment slots, healthy start, and sugar-driven cavities.
- `tests/investigation.test.ts` (4 tests) — Verifies exact 5-member squad roles, Mechanic upgrades, tier-2 gating, alive/deceased resolution, Level 1 Apartment start without Dr. Morales, 4 distinct field investigation zones, and deploy/return lifecycle.
- `tests/doctorMinigame.test.ts` (7 tests) — Verifies clinical pipelines (incl. `allergic_rash` & 5 facial conditions), infection→amputation rules, abort persistence, fatal vital mistakes, and total blindness.
- `tests/prosthetics.test.ts` (3 tests) — Verifies Dual Cybernetic Legs bundle, individual metal limb installs, labor efficiency gains, combat multipliers, and biological injury immunity.
- `tests/combat.test.ts` (6 tests) — Verifies Wait-mode ATB charging & Haste, elemental weaknesses/resistances & Libra Scan, AoE/buffs/healing, Defend & Frozen skip, Limit Breaks, and real inventory item deduction.

## Adding New Content

### Adding a New Item or Hemostatic Consumable
1. Add the entry to `ITEMS` in `src/data/items.ts` (set `staunchBleed: true` or `staunchAllBleeds: true` for bandages/medkits).
2. Add `item.<id>.name` and `item.<id>.desc` to both `src/i18n/en.ts` and `src/i18n/es.ts`.
3. Optionally add it to `WORLD_PICKUPS` (`src/data/worldMap.ts`) or merchant `shopOffers` (`src/data/npcs.ts`).
4. If the item triggers an allergy, add its `id` to `linkedItemIds` in `src/data/allergies.ts` (keep unique across allergens).

### Adding a New Allergen
1. Add the ID to `AllergenId` in `src/core/types.ts`.
2. Define its category, injuries, damage, stamina loss, color, and `linkedItemIds` in `src/data/allergies.ts`.
3. Add matching `allergen.<id>.name`, `.desc`, and `.triggers` keys in `en.ts` and `es.ts`.
4. Add a patch texture in `src/assets/TextureGenerator.ts` and optional map patches in `WORLD_ALLERGEN_PATCHES` (`src/data/worldMap.ts`).

### Adding a Wound Type or Bleeding Profile
1. Update `InjuryType` (and `MedicalTool` if needed) in `src/core/types.ts`.
2. Add its `{ bleedRatePerSec, scarDurationSec }` profile in `INJURY_BLEED_PROFILES` (`src/systems/HealthSystem.ts`).
3. Update `WOUND_STEP_PIPELINE` in `src/systems/DoctorMinigameSystem.ts` and render it in `DoctorMinigameScene.ts`.
4. Add `injury.<type>` keys in `en.ts` and `es.ts` and unit tests in `tests/doctorMinigame.test.ts` / `tests/health.test.ts`.

### Modifying Maps & Squad Positions
- **Apartment HQ**: Edit `buildApartmentTileGrid()` in `src/data/apartmentMap.ts` and `aptTileX`/`aptTileY` in `src/data/npcs.ts`.
- **Valley Map**: Edit `buildWorldTileGrid()` in `src/data/worldMap.ts` and field `tileX`/`tileY` in `src/data/npcs.ts`. Keep teammates outside enemy `patrolRadiusPx + 46px` engagement distance.

### Adding or Tuning ATB Combat Encounters
1. Edit hero/boss/drone definitions in `src/data/enemies.ts` (`COMBAT_HEROES`, `COMBAT_ENEMY_ARCHETYPES`, `ENEMY_ENCOUNTERS`, `WORLD_ENEMIES`).
2. Add matching bilingual keys (`hero.*`, `enemy.*`, `fighter.*`, `skill.*`) in `en.ts` and `es.ts`.
3. Run `tests/combat.test.ts` and `tests/i18n.test.ts`.

### Troubleshooting
- **Missing translation key warning**: Run `npm.cmd test` — `tests/i18n.test.ts` catches missing or blank EN/ES keys immediately.
- **No audio heard**: Modern browsers require a user gesture before unlocking Web Audio; `SoundManager` resumes `AudioContext` on first click/keypress.
