# Apartment HQ (Level 1) & Valley World Zones (Level 2)

The game is split across **two explorable top-down levels** plus **Dr. Clara Morales' Clinic** in town.

## 1. Level 1 — Squad Apartment HQ (`src/data/apartmentMap.ts`, `src/scenes/ApartmentScene.ts`)

Every new expedition begins inside the **`26×18` tile (`1248×864 px`) Squad Apartment HQ**. All 4 teammates are present and interactive before deployment. **Dr. Clara Morales is NOT inside the apartment** — she operates exclusively out of her own Clinic in town.

### Apartment Room Layout & NPCs

| Room | Coordinates | Furniture Props | Resident NPC |
| --- | --- | --- | --- |
| **Living & Briefing Room** | Center (`x: 10..15, y: 1..10`) | Rug, Briefing Table (Valley map & red string), Sofa | **Valeria Cole** `(13, 7)` — *Start Mission* |
| **Workshop** | Top-Left (`x: 1..8, y: 1..8`) | Steel Workbench & tools | **Elena Vance** `(5, 6)` — *Tool Upgrades & Prosthetics* |
| **Kitchen & Supplies** | Top-Right (`x: 17..24, y: 1..8`) | Supply Pantry & medbox | **Sofia Reyes** `(20, 6)` — *Supplies & Trade* |
| **Bunk Room** | Bottom-Left (`x: 1..8, y: 9..16`) | Two bunk beds | Rest atmosphere |
| **Entrance Foyer** | Bottom-Center (`x: 10..15, y: 12..16`) | Front Exit Door `(13, 16)` | **Exit → Dr. Morales' Clinic** |
| **Radio & Intel Study** | Bottom-Right (`x: 17..24, y: 9..16`) | Monitor & radio transceiver | **Viktor Hale** `(20, 13)` — *Intel Maps & Relics* |

### Apartment Interactions & Clinic Flow
- **Deploy to Valley Mission**: Interact (`I`) with **Valeria Cole** (marked with a golden pulsing ring & `★`) and click **`🚀 Start Valley Mission`**. Emits `'mission:deploy'`, calls `GameState.deployToValley()`, and loads `WorldScene`.
- **Visit Dr. Morales' Clinic**: Interact (`I`) with the **front exit door** at `(13, 16)` to open Dr. Morales' clinical consultation dialog and launch `DoctorMinigameScene` (`ApartmentScene` pauses while surgery runs and resumes afterward).
- **Safe Rest**: Standing still inside the Apartment accelerates wound scarring (`×1.65`) and gently regenerates Blood (`+0.35%/s`) when no active bleeds remain.
- **Minimap**: `HudView` automatically switches the minimap to a live **Apartment Floorplan** showing walls, rooms, cyan teammate dots (gold for Valeria), the red Clinic exit door marker, and Exek's position.

## 2. Level 2 — Valley Search-and-Rescue (`src/data/worldMap.ts`, `src/scenes/WorldScene.ts`)

A deterministic **`60×45` tile (`2880×2160 px`)** valley with 6 zones connected by radiating roads.

### Squad Deployment & Field Investigation Reports
During the mission, **Dr. Clara Morales does NOT appear in the Valley** (the medical tent was replaced by the **Squad Transport Van** at `(29, 20)`). The 4 teammates disperse across **4 distinct outer sectors** with pulsing scan rings (`🔍 Investigating`). Speaking (`I`) with any teammate in the field shows their **Field Investigation Report** and offers a free button to **mark that missing person's sector on your minimap**:

| Teammate | Field Zone | Tile `(x, y)` | Missing Person Lead Shared |
| --- | --- | --- | --- |
| **Valeria Cole** | `sunken_highway` (NW) | `(18, 16)` | **Mateo Cruz** |
| **Elena Vance** | `rusted_foundry` (NE) | `(39, 11)` | **Dr. Hannah Lind** |
| **Sofia Reyes** | `whispering_pines` (SW) | `(21, 30)` | **Lucas Bennett** |
| **Viktor Hale** | `dead_signal_ridge` (SE) | `(39, 29)` | **Nadia Okafor** |

> All teammate coordinates are kept safely outside every enemy boss's `patrolRadiusPx + 46px` engagement distance.

### Returning via Squad Transport Van (`SQUAD_VAN_TILE = (29, 20)`)
Interact (`I`) with the parked **Squad Transport Van** at Base Camp to open the travel menu (`type: 'transport_van'`):
- **`🏥 Go to Dr. Morales' Clinic`**: Returns to `ApartmentScene` and automatically opens Dr. Morales' Clinic consultation dialog (`openClinicOnApartmentEnter = true`).
- **`🏠 Return to Squad Apartment`**: Returns to `ApartmentScene` at `(13, 14)` while preserving **all** expedition progress, cleared obstacles, clues, defeated enemies, and rescued/recovered targets.

### Minimap Indicators (Valley Mode)
- **White dot (teal border)**: Exek
- **Gold square**: Squad Transport Van `(29, 20)`
- **Cyan dots**: 4 investigating teammates across outer zones
- **Crimson dots (yellow outline)**: Undefeated patrolling enemy bosses
- **Amber ring / green dot / purple dot**: Revealed missing person sector / rescued survivor at camp / recovered deceased site
- *(Blacked out entirely if Exek suffers Total Blindness from losing both eyes.)*
