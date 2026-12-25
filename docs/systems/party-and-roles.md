# Party & Specialist Roles

The expedition features a **5-person core squad** (the player plus four specialist squadmates) alongside **Dr. Clara Morales**, the Base Camp field doctor.

## The 5-Person Squad

| # | Name | Role ID | Specialty | Key Gameplay Function |
| --- | --- | --- | --- | --- |
| 1 | **Alex Mercer** *(Player)* | `physical_specialist` | Physical Labor Specialist | Clears rubble, fallen logs, jammed gates, and boulders (`F`); collects supplies; locates and extracts missing persons (`I`). |
| 2 | **Elena Vance** | `mechanic` | Squad Mechanic | Upgrades physical labor tool from Tier 1 (`Crowbar`) → Tier 2 (`Reinforced Prybar`) → Tier 3 (`Hydraulic Breaker`). Passively lowers labor stamina cost and injury risk per tier. |
| 3 | **Marcus Cole** | `investigator` | Field Investigator | Reviews clues, reveals missing sector markers on the minimap, tracks official case dossiers, and presents the final expedition report. |
| 4 | **Sofia Reyes** | `supply_merchant` | Supply Merchant | Sells consumables (`bandage`, `ration_bar`, `energy_tonic`, `medkit`) and `work_gloves`. Buys raw `material` and `consumable` items at standard camp rates. |
| 5 | **Viktor Hale** | `intel_merchant` | Salvage & Intel Merchant | Sells `foreman_harness`, spare upgrade materials, and **Sector Intel Maps** that reveal missing persons on the minimap. Buys `relic` items at a **+40% premium**. |

## Allied Camp Specialist

| Name | Role ID | Function |
| --- | --- | --- |
| **Dr. Clara Morales** | `doctor` | Operates the Base Camp medical clinic. Launches `DoctorMinigameScene` where the player treats Alex's wounds from the **doctor's perspective**. |

## Tool Upgrade Progression (`src/data/party.ts`)

| Tier | Tool (EN / ES) | Cost | Effect |
| --- | --- | --- | --- |
| Tier 1 | Crowbar / Palanca Simple | Starting tool | Clears basic rubble, logs, gates, and standard boulders. |
| Tier 2 | Reinforced Prybar / Barreta Reforzada | 60 cr + 3 Scrap Metal + 1 Battery Cell | Unlocks Quarry Overlook boulder, -12% stamina cost, -15% injury risk. |
| Tier 3 | Hydraulic Breaker / Martillo Hidráulico | 110 cr + 4 Scrap Metal + 2 Battery Cells | -24% stamina cost, -30% injury risk compared to Tier 1. |
