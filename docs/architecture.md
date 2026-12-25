# Architecture Overview

*Last Trace / Último Rastro* separates **pure headless RPG simulation**, **Phaser v4.3.0 rendering/scenes**, and **bilingual DOM UI overlays**, connected by a strongly-typed `EventBus` and a single `GameState` singleton.

## High-Level Component Diagram

```mermaid
flowchart TD
    Main["src/main.ts"] --> UIManager["src/ui/UIManager.ts"]
    Main --> PhaserGame["Phaser.Game (v4.3.0)"]

    subgraph Scenes["Phaser Scenes (src/scenes/)"]
        Boot["BootScene"] --> Title["TitleScene"]
        Title --> World["WorldScene"]
        Title -->|"Kombat Arena"| Combat["CombatScene"]
        World <-->|"pause / launch / resume"| Doctor["DoctorMinigameScene"]
        World <-->|"combat:start / combat:complete"| Combat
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
        Inv["InventorySystem"]
        Party["PartySystem"]
        Invest["InvestigationSystem"]
        Labor["PhysicalLaborSystem"]
        DocSys["DoctorMinigameSystem"]
        CombSys["CombatSystem"]
    end

    GameState --> Inv
    GameState --> Party
    GameState --> Invest
    GameState --> Labor
    Doctor --> DocSys
    Combat --> CombSys

    World <--> EventBus
    Doctor <--> EventBus
    UIManager <--> EventBus
    UIManager --> Hud["HudView / Minimap"]
    UIManager --> Modals["Inventory / Party / Dialogue Modals"]
    UIManager --> Toasts["ToastManager"]
```

## Layer Responsibilities

1. **Core (`src/core/`)**
   - `types.ts`: Shared TypeScript interfaces and union types across simulation, scenes, and UI.
   - `EventBus.ts`: Typed publish/subscribe bridge decoupling Phaser scenes from DOM modals and HUD updates.
   - `GameState.ts`: Single source of truth holding player stats, injuries, equipped items, world progress sets, and instances of the headless systems.
   - `SoundManager.ts`: Procedural Web Audio synthesizer that safely no-ops in Node/Vitest environments.

2. **Data (`src/data/`)**
   - Pure declarative catalogs for items, the 5-person squad, tool upgrade recipes, NPCs, missing persons, and the deterministic `60×45` tile world (`2880×2160` px).

3. **Headless Systems (`src/systems/`)**
   - Zero Phaser or DOM imports so every RPG rule can be unit-tested cleanly with Vitest:
     - `InventorySystem`
     - `PartySystem`
     - `InvestigationSystem`
     - `PhysicalLaborSystem`
     - `DoctorMinigameSystem`
     - `CombatSystem` (Mortal Kombat–inspired 2D fighting engine)

4. **Phaser v4.3.0 Scenes (`src/scenes/`)**
   - `BootScene`: Generates all textures into Phaser's texture manager via `TextureGenerator.generateAll(this)`.
   - `TitleScene`: Animated atmospheric entry screen with bilingual premise, live `ES/EN` toggle, and controls summary.
   - `WorldScene`: Renders tilemap, camp landmarks, NPCs, missing persons, pickups, clues, clearable obstacles, pulsing hazards, Arcade Physics colliders, and floating `[F]`/`[I]` prompts.
   - `DoctorMinigameScene`: Full-screen Doctor POV operating clinic launched while `WorldScene` is paused.
   - `CombatScene`: Side-view Mortal Kombat–inspired 2D fighting arena (launched from `WorldScene` or directly via the Title Screen's **Kombat Arena** fighter select). Uses `FighterRenderer.ts` for articulated poses, permanent-loss reflection, ice blocks, and X-Ray/Fatality sequences.

5. **DOM UI Layer (`src/ui/`)**
   - Renders crisp, accessible, bilingual HTML/CSS overlays over the canvas (`HudView`, `InventoryModal`, `PartyDossierModal`, `DialogueModal`, `ToastManager`).
   - `UIManager` owns global modal hotkeys (`E`, `P`, `Tab`, `L`, `Esc`) so keypresses are never double-handled.

## Scene Lifecycle Flow

```mermaid
stateDiagram-v2
    [*] --> BootScene
    BootScene --> TitleScene: Textures generated
    TitleScene --> WorldScene: Start Expedition
    WorldScene --> DoctorMinigameScene: doctor:start (WorldScene paused)
    DoctorMinigameScene --> WorldScene: doctor:complete (WorldScene resumed)
```

## Phaser v4.3.0 Specific Decisions
- **Pinned Exact Version**: `package.json` pins `"phaser": "4.3.0"`.
- **Procedural Textures**: Uses `scene.textures.createCanvas(key, width, height)` instead of removed Phaser 3 helpers (`Textures.generate` / `Create.GenerateTexture`).
- **Frame-Rate Independent Camera Lerp**: `WorldScene` relies on Phaser 4.3.0's delta-scaled `cameras.main.startFollow(this.player, true, 0.12, 0.12)`.
- **No Legacy Set Helpers**: `EventBus` uses native JavaScript `Set` and `Map`.
- **No Direct TweenChain.remove()**: Scenes use standard single-object tweens via `this.tweens.add()`.

## Data Flow Example: Resolving a Missing Person
1. Player walks near a missing person in `WorldScene` and presses `I`.
2. `WorldScene` emits `EventBus.emit('modal:open', { type: 'person', personId })`.
3. `UIManager` opens `DialogueModal.renderPerson(...)` and `WorldScene` blocks movement.
4. Player clicks **Rescue** (alive) or **Document & Recover** (deceased).
5. `GameState.investigation.resolvePerson(personId)` transitions status, awards credits and recovery item (if deceased), and emits `person:resolved` and `state:changed`.
6. `WorldScene` moves rescued survivors to Base Camp (or fades recovered sites); `HudView` updates the counter and minimap.
7. Once all 5 persons are resolved, the Expedition Complete victory summary triggers.
