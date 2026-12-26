# AGENTS.md — *Last Trace / Último Rastro*

Guide for AI coding agents and human contributors working on this Phaser v4.3.0 bilingual RPG.

## 1. Project Overview
- **Title**: *Last Trace / Último Rastro*
- **Engine**: **Phaser v4.3.0** (pinned exact in `package.json`)
- **Stack**: TypeScript 5.8 (strict), Vite 6, Vitest 3, HTML/CSS DOM overlay UI
- **Genre**: Top-down search-and-rescue expedition RPG
- **Core Premise**: Play as **Exek** (`Last Name: ???`, `Age: 15`), leading a **5-person squad** (Exek as Physical Labor Specialist, **Elena Vance** as Mechanic, **Valeria Cole** as Field Investigator, **Sofia Reyes** as Supply Merchant, **Viktor Hale** as Salvage & Intel Merchant) to locate **5 missing people** who may be **alive or deceased**. Level 1 begins inside the **Squad Apartment HQ** (`ApartmentScene`); talk to **Valeria Cole** to deploy into the **Valley Mission** (`WorldScene`), where the 4 teammates scatter across distinct zones to investigate and share leads. **Dr. Clara Morales** is NOT in the apartment or field mission — visit her town Clinic via the Apartment exit door or the Valley Squad Transport Van to enter the **Doctor POV surgical minigame**. Health is tracked as **Blood Volume (%)**; dropping to **58% or lower is fatal**, and open wounds or amputated limbs bleed continuously until bandaged or naturally scarred over.

## 2. Language Policy (MANDATORY)
- **Code**: ALL source code, filenames, types, variables, function names, comments, commit messages, and tests MUST be written in **English**.
- **Player-Facing Text**: ALL UI labels, dialogues, prompts, toasts, item names/descriptions, case dossiers, and Doctor Minigame instructions MUST be **bilingual (`en` and `es`)** via `I18nManager` / `t(key, params)`.
- **Never hardcode player-facing strings** inside Phaser scenes or DOM modals. Always add matching keys to BOTH `src/i18n/en.ts` and `src/i18n/es.ts`. The parity test (`tests/i18n.test.ts`) enforces identical keys and non-empty values.

## 3. Environment & Commands (Windows PowerShell)
Because PowerShell execution policy may block `npm.ps1` / `npx.ps1`, always prefer `npm.cmd` and `npx.cmd` on Windows PowerShell:

```powershell
# Install dependencies
npm.cmd install

# Start Vite dev server (http://localhost:5173)
npm.cmd run dev

# Type-check only
npx.cmd tsc --noEmit

# Run Vitest unit tests
npm.cmd test

# Production build (runs tsc --noEmit && vite build)
npm.cmd run build
```

> Do NOT use `&&` or `||` in Windows PowerShell 5.1. Chain commands with `;`.

## 4. Phaser v4.3.0 Guidelines
- Pin `"phaser": "4.3.0"` in `package.json`.
- Avoid removed Phaser 3 APIs:
  - Do NOT use `Textures.generate`, `Create.GenerateTexture`, or `TextureManager.generate`.
  - Generate procedural textures using `scene.textures.createCanvas(key, w, h)` (see `src/assets/TextureGenerator.ts`).
  - Do NOT call `TweenChain.remove()` to delete a child tween; Phaser 4 renamed it to `TweenChain.removeTween()`.
  - Remember Arcade Physics body collections use native JS `Set` (use `.forEach()`, not `iterateLocal`).
  - Camera `startFollow` lerp values are frame-rate independent in Phaser 4.3.0.

## 5. Architecture & Directory Map
```text
f:\RPG_Game
├── AGENTS.md                     # Agent & contributor rules (this file)
├── README.md                     # Project quickstart
├── index.html                    # Mounts #game-container and #ui-root
├── package.json                  # Exact Phaser 4.3.0 pin & scripts
├── tsconfig.json                 # Strict TypeScript config
├── vite.config.ts                # Vite bundler config
├── vitest.config.ts              # Vitest test runner config
├── docs/                         # Full architecture & design documentation
├── src/
│   ├── main.ts                   # Entry point (UIManager + Phaser.Game)
│   ├── config/gameConfig.ts      # Phaser 4.3.0 GameConfig
│   ├── styles/main.css           # HUD, modal, and toast styling
│   ├── core/
│   │   ├── types.ts              # Shared domain interfaces & union types
│   │   ├── EventBus.ts           # Typed pub/sub bus (Phaser <-> DOM UI)
│   │   ├── GameState.ts          # Single source of truth state singleton
│   │   └── SoundManager.ts       # Procedural Web Audio synthesizer
│   ├── i18n/
│   │   ├── en.ts                 # English dictionary
│   │   ├── es.ts                 # Spanish dictionary
│   │   └── I18nManager.ts        # Locale manager & t() helper
│   ├── data/
│   │   ├── allergies.ts          # 12 diverse allergens across 4 categories & item trigger links
│   │   ├── items.ts              # Consumables, materials, relics, gear, clues
│   │   ├── party.ts              # 5-person squad & tool upgrade recipes
│   │   ├── npcs.ts               # Base Camp NPCs & shop/intel catalogs
│   │   ├── missingPersons.ts     # 5 missing people (alive/deceased/dynamic)
│   │   ├── enemies.ts            # 3-hero FF squad, 5 bosses + adds, encounters & combat items
│   │   ├── apartmentMap.ts       # Level 1 Squad Apartment HQ (26x18 tilemap & Clinic exit)
│   │   └── worldMap.ts           # 60x45 tilemap, zones, pickups, obstacles, hazards, allergens
│   ├── systems/                  # Pure, unit-testable headless RPG logic
│   │   ├── AllergySystem.ts
│   │   ├── HealthSystem.ts       # Hemorrhage, natural scarring & bandaging engine
│   │   ├── InventorySystem.ts
│   │   ├── PartySystem.ts
│   │   ├── InvestigationSystem.ts
│   │   ├── PhysicalLaborSystem.ts
│   │   ├── DoctorMinigameSystem.ts
│   │   └── CombatSystem.ts       # Final Fantasy-inspired ATB strategic RPG engine
│   ├── assets/
│   │   └── TextureGenerator.ts   # Procedural Canvas texture generator (incl. face close-up & rivals)
│   ├── scenes/
│   │   ├── BootScene.ts          # Generates textures -> TitleScene
│   │   ├── TitleScene.ts         # Bilingual title & start screen
│   │   ├── ApartmentScene.ts     # Level 1 HQ: squad interactions, Valeria deploys mission, Clinic door
│   │   ├── WorldScene.ts         # Valley mission: squad investigates zones, Dr. Morales stays at Clinic
│   │   ├── DoctorMinigameScene.ts# Doctor POV surgical minigame (body + face zoom, fatal errors)
│   │   ├── FighterRenderer.ts    # Side-view RPG hero, boss & drone renderer
│   │   └── CombatScene.ts        # Final Fantasy-inspired ATB battle scene & menus
│   └── ui/
│       ├── UIManager.ts          # Modal router & global hotkeys (E, P, M, L, Esc)
│       ├── HudView.ts            # Vitals, injuries, minimap, action strip
│       ├── InventoryModal.ts     # Inventory UI (E)
│       ├── MedicalSheetModal.ts  # 3-column Player Menu: Allergy Poster | Exek Profile | Full-Body Status (M)
│       ├── PartyDossierModal.ts  # 5-member squad & cases UI (P)
│       ├── DialogueModal.ts      # NPCs, shops, mechanic, person resolution
│       └── ToastManager.ts       # Non-blocking notification toasts
└── tests/
    ├── allergy.test.ts
    ├── health.test.ts
    ├── i18n.test.ts
    ├── inventory.test.ts
    ├── investigation.test.ts
    ├── doctorMinigame.test.ts
    ├── prosthetics.test.ts
    └── combat.test.ts
```

## 6. Keybinding & Input Isolation Contract
- `WASD` / `Arrow Keys`: Move (handled by `ApartmentScene` and `WorldScene`).
- `F`: Pick up nearby item OR clear nearby obstacle via physical labor (`WorldScene`).
- `I`: Interact with nearby NPC, Clinic Exit Door (`ApartmentScene`), Squad Transport Van (`WorldScene`), missing person, clue, or enemy patrol (`WorldScene`).
- `E`: Toggle Inventory modal (**centralized in `UIManager`**).
- `P` / `Tab`: Toggle Squad & Cases Dossier modal (**centralized in `UIManager`**).
- `M`: Toggle 3-column Player Menu (Allergy Poster | Exek Profile | Full-Body Status) modal (**centralized in `UIManager`**).
- `L`: Toggle EN/ES language live (`UIManager`, `TitleScene`, `DoctorMinigameScene`, `CombatScene`).
- `Esc`: Close active modal (`UIManager`; locked during `blood_death` modal).
- `1–7`: Select surgical instrument inside `DoctorMinigameScene`.
- `Click Face` / `Backspace`: Zoom into Exek's centered face view / return to body view inside `DoctorMinigameScene`.
- **CombatScene (Final Fantasy ATB Strategic Battles)**: `W/S` or `↑/↓` Navigate command/target menu, `Enter`/`Space` or `Mouse Click` Confirm action or pick target directly on battlefield, `Esc`/`Backspace` Back / Flee, `L` Language toggle.
- Never attach duplicate global `E`/`P`/`M`/`Esc` listeners inside Phaser scenes. Whenever a modal opens, `ApartmentScene` / `WorldScene` set `modalBlocked = true` and zero player velocity.

## 7. Extending the Game
- **Add an item**: Define it in `src/data/items.ts`, add `item.<id>.name` & `item.<id>.desc` in both `en.ts` and `es.ts`, optionally add to a merchant in `src/data/npcs.ts` or `WORLD_PICKUPS` in `src/data/worldMap.ts`.
- **Add a missing person**: Add a `MissingPersonDefinition` in `src/data/missingPersons.ts`, add bilingual `person.<id>.*` keys to both `en.ts` and `es.ts`, ensure walkable coordinates in `src/data/worldMap.ts`.
- **Add a wound type or medical step**: Update `InjuryType` / `MedicalTool` in `src/core/types.ts`, update `WOUND_STEP_PIPELINE` in `src/systems/DoctorMinigameSystem.ts`, render it in `DoctorMinigameScene.ts`, and add matching tests.

## 8. Verification Checklist Before Finishing
1. `npx.cmd tsc --noEmit` exits `0`.
2. `npm.cmd test` passes all unit tests (including EN/ES key parity).
3. `npm.cmd run build` exits `0` and generates `dist/`.
4. Keep `docs/` and `AGENTS.md` updated whenever architecture, controls, or systems change.
5. **Commit changes**: After verifying everything passes, stage the relevant changes and create a Git commit with a clear, concise **English** commit message (do NOT push to a remote unless the user explicitly asks).
