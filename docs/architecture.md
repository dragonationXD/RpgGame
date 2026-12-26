# Architecture Overview

*Last Trace / Último Rastro* separates **pure headless RPG simulation**, **Phaser v4.3.0 rendering/scenes**, and **bilingual DOM UI overlays**, connected by a strongly-typed `EventBus` and a single `GameState` singleton.

## High-Level Component Diagram

```mermaid
flowchart TD
    Main["src/main.ts"] --> UIManager["src/ui/UIManager.ts"]
    Main --> PhaserGame["Phaser.Game (v4.3.0)"]

    subgraph Scenes["Phaser Scenes (src/scenes/)"]
        Boot["BootScene"] --> Title["TitleScene"]
        Title --> Apt["ApartmentScene (Level 1 HQ)"]
        Apt <-->|"mission:deploy / mission:return_apartment"| World["WorldScene (Level 2 Valley)"]
        Apt <-->|"doctor:start / doctor:complete"| Doctor["DoctorMinigameScene (Town Clinic)"]
        World <-->|"combat:start / combat:complete"| Combat["CombatScene (ATB Battle)"]
    end

    PhaserGame --> Scenes
    Boot --> TexGen["TextureGenerator (createCanvas)"]

    subgraph Core["Core State & Messaging (src/core/)"]
        EventBus["EventBus (Typed Pub/Sub)"]
        GameState["GameState Singleton"]
        Sound["SoundManager (Web Audio)"]
        I18n["I18nManager (en / es)"]
    end

    subgraph Systems["Headless Systems (src/systems/)"]
        Allergy["AllergySystem"]
        Health["HealthSystem"]
        Inv["InventorySystem"]
        Party["PartySystem"]
        Invest["InvestigationSystem"]
        Labor["PhysicalLaborSystem"]
        DocSys["DoctorMinigameSystem"]
        CombSys["CombatSystem"]
    end

    GameState --> Allergy
    GameState --> Health
    GameState --> Inv
    GameState --> Party
    GameState --> Invest
    GameState --> Labor
    Doctor --> DocSys
    Combat --> CombSys

    Apt <--> EventBus
    World <--> EventBus
    Doctor <--> EventBus
    Combat <--> EventBus
    UIManager <--> EventBus
    UIManager --> Hud["HudView / Minimap"]
    UIManager --> Modals["Inventory / Party / MedicalSheet / Dialogue Modals"]
    UIManager --> Toasts["ToastManager"]
```

## Layer Responsibilities

1. **Core (`src/core/`)**
   - `types.ts`: Shared TypeScript interfaces and union types across simulation, scenes, and UI (including `WoundBleedState`, `LimbBleedInstance`, `PlayerMedicalSheet`, `ModalState`, and ATB combat types).
   - `EventBus.ts`: Typed publish/subscribe bridge decoupling Phaser scenes from DOM modals and HUD updates (including `'mission:deploy'`, `'mission:return_apartment'`, `'doctor:start'`, `'doctor:complete'`, `'combat:start'`, `'combat:complete'`).
   - `GameState.ts`: Single source of truth holding **Blood Volume (%)** (`FATAL_BLOOD_THRESHOLD_PCT = 58`), `inApartment`, `missionStarted`, `openClinicOnApartmentEnter`, injuries, `limbBleeds`, permanent surgical losses, metal prosthetics, equipped items, world progress sets, and instances of the headless systems.
   - `SoundManager.ts`: Procedural Web Audio synthesizer (safely no-ops in Node/Vitest) covering UI clicks, pickups, rubble break, allergy alerts, ECG beeps, flatline, and ATB combat cues.

2. **Data (`src/data/`)**
   - Pure declarative catalogs:
     - `allergies.ts` — 12 allergens across 4 categories & unique item trigger links.
     - `items.ts` — Consumables (including hemostatic `bandage`, latex-free `compression_wrap`, `medkit`, sugary snacks), materials, relics, gear, and clues.
     - `party.ts` — 5-person squad (**Exek**, **Elena Vance**, **Valeria Cole**, **Sofia Reyes**, **Viktor Hale**), tool upgrade recipes, and metal prosthetic offers.
     - `npcs.ts` — `APARTMENT_NPCS` (4 squadmates in HQ), `FIELD_MISSION_NPCS` (4 squadmates in distinct Valley zones), and `npc_doctor` (**Dr. Clara Morales**, town Clinic only).
     - `missingPersons.ts` — 5 missing persons (mix of alive, deceased, and dynamic fate).
     - `enemies.ts` — 3-hero ATB squad, 5 bosses + support drones, encounter tables, and combat item effects.
     - `apartmentMap.ts` — Level 1 `26×18` Squad Apartment HQ grid, room layout, spawn & Clinic exit door.
     - `worldMap.ts` — Level 2 `60×45` Valley tilemap (`2880×2160` px), 6 zones, `SQUAD_VAN_TILE`, pickups, clues, obstacles, hazards, and allergen patches.

3. **Headless Systems (`src/systems/`)**
   - Zero Phaser or DOM imports so every RPG rule can be unit-tested cleanly with Vitest:
     - `AllergySystem` — 12-allergen randomized 4-category profile & item/patch checks.
     - `HealthSystem` — Continuous hemorrhage, movement/rest clotting multipliers, natural scarring (`cicatrización`), stump bleeding, and targeted/bulk bandaging.
     - `InventorySystem` — Stacking, consumables, hemostatic flags (`staunchBleed`, `staunchAllBleeds`), and equipment slots.
     - `PartySystem` — Tool tier progression, stamina/speed/risk multipliers (incl. lost arms/legs & metal prosthetics).
     - `InvestigationSystem` — Dynamic fate assignment, clue logging, sector reveal, and expedition completion.
     - `PhysicalLaborSystem` — Obstacle preview, tool-tier gating, stamina cost, loot, and injury chance.
     - `DoctorMinigameSystem` — Body/face surgical pipelines, 7 instruments, risk classification, infection→amputation progression, fatal errors, and grading.
     - `CombatSystem` — Final Fantasy–inspired Wait-mode ATB strategic RPG battle engine.

4. **Phaser v4.3.0 Scenes (`src/scenes/`)**
   - `BootScene`: Generates all textures via `TextureGenerator.generateAll(this)` → transitions to `TitleScene`.
   - `TitleScene`: Animated atmospheric entry screen with bilingual premise, 5-person squad preview, live `ES/EN` toggle, and controls summary.
   - `ApartmentScene`: Level 1 Squad Apartment HQ with furniture props, 4 interactive teammates (no Dr. Morales), **Clinic Exit Door** (launches Dr. Morales' dialogue + `DoctorMinigameScene`), **Valeria Cole** mission deployment trigger, passive healing/bleeding ticks, and live player sprite appearance syncing.
   - `WorldScene`: Level 2 Valley mission with tilemap, **Squad Transport Van**, 4 teammates actively investigating distinct zones, missing persons, pickups, clues, clearable obstacles, hazards, allergen patches, patrolling enemy bosses, blood droplet visuals, and floating `[F]`/`[I]` prompts.
   - `DoctorMinigameScene`: Full-screen Doctor POV operating clinic (body view + centered face close-up) launched while `ApartmentScene` is paused.
   - `CombatScene` (+ `FighterRenderer`): Side-view Final Fantasy–inspired ATB strategic battle scene with 3 heroes (**Exek**, **Elena Vance**, **Valeria Cole**), enemy bosses + drones, elemental effects, Limit Breaks, and classic blue-gradient menus.

5. **DOM UI Layer (`src/ui/`)**
   - Renders crisp, accessible, bilingual HTML/CSS overlays over the canvas:
     - `UIManager`: Central modal router, vision/blindness overlay sync, and global hotkeys (`E`, `P`, `Tab`, `M`, `L`, `Esc`).
     - `HudView`: Blood Volume (%) bar with 58% danger marker, Stamina bar, active bleeding alert pill + quick-bandage button, dynamic minimap (Apartment floorplan OR Valley map with squad & van markers).
     - `MedicalSheetModal`: 3-column Player Menu (**Allergy Alert Poster** | **Exek Identity Profile** | **Live Full-Body SVG & Vitals/Stats/Injuries** with inline bandaging).
     - `InventoryModal`: Category tabs, item usage (triggers hemostatic toast, sugar cavity check, allergen check, and fatal blood loss check), and gear equipping.
     - `PartyDossierModal`: 5-member squad roster & bonuses plus all 5 missing-person case dossiers.
     - `DialogueModal`: Apartment & Field NPC dialogues (with Valeria's mission deploy button and field investigation map markers), shops, Elena's tool upgrades & Metal Prosthetics Workshop, Dr. Morales' Clinic dialog, Squad Transport Van menu, clues, Victory report, and non-dismissible `blood_death` screen.
     - `ToastManager`: Non-blocking notification queue.

## Scene Lifecycle Flow

```mermaid
stateDiagram-v2
    [*] --> BootScene
    BootScene --> TitleScene: Textures generated
    TitleScene --> ApartmentScene: Start Expedition (Level 1)
    ApartmentScene --> DoctorMinigameScene: Clinic Door -> doctor:start
    DoctorMinigameScene --> ApartmentScene: doctor:complete (survive)
    DoctorMinigameScene --> ApartmentScene: fatal error -> resetNewGame
    ApartmentScene --> WorldScene: Valeria Cole -> mission:deploy
    WorldScene --> ApartmentScene: Squad Van -> mission:return_apartment
    WorldScene --> CombatScene: Enemy contact / I -> combat:start
    CombatScene --> WorldScene: combat:complete (survive / flee)
    CombatScene --> ApartmentScene: Fatal Blood Loss (<=58%) -> New Expedition
```

## Phaser v4.3.0 Specific Decisions
- **Pinned Exact Version**: `package.json` pins `"phaser": "4.3.0"`.
- **Procedural Textures**: Uses `scene.textures.createCanvas(key, width, height)` instead of removed Phaser 3 helpers (`Textures.generate` / `Create.GenerateTexture`).
- **Frame-Rate Independent Camera Lerp**: `ApartmentScene` and `WorldScene` use delta-scaled `cameras.main.startFollow(this.player, true, lerpX, lerpY)`.
- **Native Set/Map**: `EventBus` uses native JavaScript `Set` and `Map`.
- **No Direct `TweenChain.remove()`**: Scenes use single-object tweens via `this.tweens.add()`.

## Data Flow Example: Bleeding, Bandaging & Fatal 58% Check
1. Exek clears an obstacle or steps on a hazard in `WorldScene` and receives a `laceration` (`bleedState: 'bleeding'`, `0.75%/s`).
2. `HealthSystem.tick()` runs every frame during active field exploration (`ApartmentScene` / `WorldScene`), draining Blood (%), advancing `scarProgress`, and spawning crimson blood droplets on the map.
3. The player can either:
   - Click **`🩹 Bandage`** on the HUD or inside the 3-column Player Menu (`M`) → `GameState.bandageTarget()` prefers latex-free `compression_wrap` when allergic to latex, stops bleeding, and checks allergen exposure.
   - Rest still in the Apartment or Base Camp to accelerate natural scarring (`×1.65`).
4. If Blood Volume drops to **58% or lower** (`FATAL_BLOOD_THRESHOLD_PCT`), `SoundManager.flatline()` plays and `UIManager` locks into the `blood_death` modal until the player starts a new expedition.
