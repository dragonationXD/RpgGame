# Party, Specialist Roles & Metal Prosthetics

The expedition features a **5-person core squad** (Exek plus four specialist squadmates) alongside **Dr. Clara Morales**, who operates **exclusively out of her Clinic in town** (neither in the Apartment HQ nor on the Valley mission).

## The 5-Person Squad

| # | Name | Role ID | Apartment HQ Room | Valley Investigation Zone | Key Gameplay Function |
| --- | --- | --- | --- | --- | --- |
| 1 | **Exek** *(Player, Age 15, `???`)* | `physical_specialist` | Spawns in Foyer `(13, 12)` | Player-controlled | Clears rubble, logs, gates, and boulders (`F`); collects supplies; fights ATB battles; rescues/recovers missing persons (`I`). |
| 2 | **Elena Vance** | `mechanic` | Workshop `(5, 6)` | `rusted_foundry` `(39, 11)` *(Hannah lead)* | Upgrades physical labor tool (`Tier 1 → 2 → 3`), installs **Metal Prosthetics**, and joins ATB battles as Tech Mage. |
| 3 | **Valeria Cole** | `investigator` | Briefing Room `(13, 7)` | `sunken_highway` `(18, 16)` *(Mateo lead)* | Starts/deploys the Valley Mission from the Apartment, reviews clues, marks missing sectors, presents Victory report, and joins ATB battles. |
| 4 | **Sofia Reyes** | `supply_merchant` | Kitchen & Supplies `(20, 6)` | `whispering_pines` `(21, 30)` *(Lucas lead)* | Sells `bandage`, latex-free `compression_wrap`, `ration_bar`, `energy_tonic`, `medkit`, sugary snacks, and `work_gloves`. Buys `material` & `consumable` items. |
| 5 | **Viktor Hale** | `intel_merchant` | Radio & Intel Study `(20, 13)` | `dead_signal_ridge` `(39, 29)` *(Nadia lead)* | Sells `foreman_harness`, upgrade materials, and **Sector Intel Maps**. Buys `relic` items at a **+40% premium**. |

## Allied Town Specialist

| Name | Role ID | Location | Function |
| --- | --- | --- | --- |
| **Dr. Clara Morales** | `doctor` | **Town Clinic ONLY** *(Apartment Exit Door or Squad Van)* | Launches `DoctorMinigameScene` where the player treats Exek's wounds from the **doctor's perspective**. Does **not** appear in the Apartment or Valley. |

## Tool Upgrade Progression (`src/data/party.ts`)

| Tier | Tool (EN / ES) | Cost | Effect |
| --- | --- | --- | --- |
| Tier 1 | Crowbar / Palanca Simple | Starting tool | Clears basic rubble, logs, gates, and standard boulders. |
| Tier 2 | Reinforced Prybar / Barreta Reforzada | `60 cr` + 3 Scrap Metal + 1 Battery Cell | Unlocks Quarry Overlook boulder, `-12%` labor stamina cost, `-15%` injury risk, `1.12×` ATB power. |
| Tier 3 | Hydraulic Breaker / Martillo Hidráulico | `110 cr` + 4 Scrap Metal + 2 Battery Cells | `-24%` labor stamina cost, `-30%` injury risk, `1.24×` ATB power. |

## Elena Vance's Metal Prosthetics Workshop (`src/data/party.ts`)

If Exek loses any limb in Dr. Morales' operating room, Elena can forge and install titanium-steel replacements (available both in the Apartment Workshop and in the Valley):

| Offer | Price | Effects |
| --- | --- | --- |
| **Dual Cybernetic Legs Pack** *(both legs lost)* | `75 cr` | Replaces both missing legs at a discount, **seals bleeding stumps**, restores full mobility (`110%` speed), `+8%` ATB speed, biological leg injury immunity. |
| **Metal Left / Right Leg** | `45 cr` each | **Seals stump bleed**, restores mobility (`+5%` move speed per metal leg), `+4%` ATB speed, immune to biological leg injuries. |
| **Metal Left / Right Arm** | `45 cr` each | **Seals stump bleed**, removes `+35%` lost-arm labor stamina penalty, `-8%` labor time & stamina cost, `+6%` ATB power, immune to biological arm injuries. |

All installed prosthetics immediately appear on Exek's in-world sprite (`TextureGenerator.refreshPlayerTexture`), ATB battle sprite (`FighterRenderer`), HUD chips, and the 3-column Player Menu's full-body SVG (`M`).
