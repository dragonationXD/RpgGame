# Game Design Document — *Last Trace / Último Rastro*

## 1. Premise
A sudden structural collapse isolated five field workers across a rugged valley. You play as **Alex Mercer**, the **physical labor specialist** leading a **5-person expedition squad** stationed at **Base Camp**. Your mission is to search every sector, gather clues and salvage, clear blocked routes, and confirm the fate of all **5 missing people** — some are **alive** waiting to be rescued, while others are **deceased** and must be respectfully documented and recovered.

## 2. Core Gameplay Loop
1. **Prepare at Base Camp**: Check active injuries with **Dr. Clara Morales**, buy supplies/gloves from **Sofia Reyes**, trade relics and buy sector maps from **Viktor Hale**, review leads with **Marcus Cole**, and upgrade labor tools with **Elena Vance**.
2. **Explore the Valley**: Navigate outward along roads linking 5 outer sectors.
3. **Gather & Labor (`F`)**: Pick up salvage, rations, herbs, medkits, and relics (`F`). Clear rubble, fallen pines, jammed steel gates, and boulders using physical labor (`F`), spending stamina and risking minor injuries.
4. **Investigate & Locate (`I`)**: Inspect forensic clues (`I`) to log notes and reveal target zones on the minimap. Reach each missing person (`I`) to rescue survivors or recover the remains and personal effects of the deceased.
5. **Return & Recover**: Haul back salvage, sell relics, upgrade your tool tier (required for heavy quarry boulders), and undergo treatment in **Dr. Clara Morales' Doctor POV minigame** to cure deep injuries.

## 3. World Sectors (`60 × 45` tiles, `48px` per tile)

| Sector | Location | Terrain | Primary Threat / Obstacle | Missing Person |
| --- | --- | --- | --- | --- |
| **Base Camp** | Center | Paved camp & tents | Safe zone (fast stamina regen) | Squad NPCs + Dr. Morales |
| **Sunken Highway** | NW | Cracked asphalt & walls | Highway rubble, spark hazard | **Mateo Cruz** (Alive) |
| **Rusted Foundry** | NE | Industrial floor & walls | Jammed steel gate, steam vents | **Dr. Hannah Lind** (Deceased) |
| **Whispering Pines** | SW | Forest & pines | Fallen pine logs | **Lucas Bennett** (Alive) |
| **Dead Signal Ridge** | SE | Rocky ridge | Collapsed boulders, spark hazard | **Nadia Okafor** (Deceased) |
| **Quarry Overlook** | N-NE | High rock ledge | Tier-2 boulder (`Reinforced Prybar` req.) | **Tomás Herrera** (Dynamic: Alive or Deceased) |

## 4. Injury, Allergy & Survival Mechanics
- The player begins every expedition with a **Patient Medical & Allergy Sheet** (`M` key, auto-shown on start) listing their blood type and **3 randomized confirmed allergies** drawn from 5 valley allergens (`pine_pollen`, `rust_dust`, `toxic_spores`, `latex`, `chemical_fumes`).
- **Whole-body allergic reactions**: Stepping into a matching allergen patch in the world OR picking up/using/equipping a linked item deals HP damage, drains stamina, and inflicts **BOTH a body injury** (e.g. `allergic_rash`, `burn`, `contusion`) **AND a facial/eye injury** (e.g. `conjunctivitis`, `scratch`, `face_burn`, `bruise`).
- **Conjunctivitis vision blur**: Having active `conjunctivitis` blurs the field canvas and adds watery red peripheral irritation (keeps the Doctor clinic crisp so surgery remains playable).
- The player begins with `72 / 100 HP`, `100 / 100 Stamina`, and starting injuries across both regions (`shrapnel` on `left_arm`, `laceration` on `chest`, `conjunctivitis` on `left_eye`, `cavity` on `mouth`).
- **Physical labor** consumes stamina (reduced by Mechanic tool upgrades; **+35% penalty per lost arm**) and carries an injury risk (reduced by tool tier and equipped **Reinforced Work Gloves**).
- **Environmental hazards** (pulsing steam vents and electrical sparks) deal HP damage and can inflict `burn`, `shrapnel`, or `laceration` injuries.
- **Surgical consequences**: In **Dr. Clara Morales' operating room**, wrong-tool mistakes on **vital wounds** (`chest`, `rib`, facial skin) are **FATAL**; mistakes on an **eye** lose that eye (peripheral darkness), on a **tooth** lose a tooth, and on a **limb** (`left_arm`, `right_arm`, `left_leg`, `right_leg`) amputate that limb permanently (slower movement for lost legs, higher labor stamina/duration for lost arms).
- **Emergency extraction**: If field HP drops to `0`, the squad extracts Alex back to Base Camp with `30 HP` and `50 Stamina`.
- **Stamina regeneration**: Passive recovery occurs while standing still (faster inside Base Camp).

## 5. Missing Persons Roster
Every expedition guarantees a meaningful mix of **alive** rescues and **deceased** recoveries:
- **Mateo Cruz** — *Alive* (Sunken Highway)
- **Dr. Hannah Lind** — *Deceased* (Rusted Foundry; recovers `dog_tags_lind`)
- **Lucas Bennett** — *Alive* (Whispering Pines)
- **Nadia Okafor** — *Deceased* (Dead Signal Ridge; recovers `recorder_okafor`)
- **Tomás Herrera** — *Randomized per new expedition* (`alive` or `deceased`; recovers `field_journal_herrera` if deceased)

## 6. Win Condition
Resolve all **5 missing persons** (rescued alive or recovered deceased). The game displays the bilingual **Expedition Complete** report with counts and allows either continuing to explore or starting a fresh expedition.
