# Game Design Document — *Last Trace / Último Rastro*

## 1. Premise & Protagonist
A sudden structural collapse isolated five field workers across a rugged valley. You play as **Exek**:
- **Name**: `Exek`
- **Last Name**: `???` (unknown origins)
- **Age**: `15`
- **Role**: Physical Labor Specialist leading the **5-person rescue squad**

Your objective is to search every sector of the valley, gather clues and salvage, clear blocked routes with physical labor, engage patrolling wasteland rivals in strategic ATB combat, and confirm the fate of all **5 missing people** — some are **alive** waiting to be rescued, while others are **deceased** and must be respectfully documented and recovered.

## 2. Two-Level Gameplay Loop
1. **Level 1 — Prepare at the Squad Apartment HQ (`ApartmentScene`)**:
   - Interact (`I`) with all 4 teammates (**Valeria Cole**, **Elena Vance**, **Sofia Reyes**, **Viktor Hale**) in their respective rooms.
   - **Dr. Clara Morales is NOT in the apartment** — use the front exit door (`Salida → Clínica Dra. Morales`) to visit her Clinic in town for surgical treatment.
   - Speak with **Valeria Cole** (Field Investigator) by the Briefing Table to start/deploy to the Valley Mission.
2. **Level 2 — Explore & Investigate the Valley (`WorldScene`)**:
   - Your 4 teammates deploy to **4 different outer sectors** where they actively scan for leads and share **free field reports** that mark missing persons on your minimap.
   - **Dr. Morales does NOT join the mission.** Return via the **Squad Transport Van** at Base Camp to visit her Clinic in town or head back to the Apartment (all mission progress is preserved).
3. **Gather & Physical Labor (`F`)**:
   - Pick up salvage, rations, herbs, bandages, compression wraps, medkits, sugary snacks, and relics (`F`).
   - Clear rubble, fallen pines, jammed steel gates, and boulders using physical labor (`F`), spending stamina and risking injuries.
4. **Investigate & Locate (`I`)**:
   - Inspect forensic clues (`I`) to log notes and reveal target sectors on the minimap.
   - Reach each missing person (`I`) to rescue survivors or document/recover the remains and personal effects of the deceased.
5. **Strategic ATB Combat**:
   - Confronting patrolling rivals (`I` or proximity contact) launches a Final Fantasy–inspired Wait-mode ATB battle with **Exek**, **Elena Vance**, and **Valeria Cole**.
6. **Survive, Treat & Upgrade**:
   - Manage **Blood Volume (%)**, bleeding wounds, scarring, allergies, and sugar-induced cavities.
   - Upgrade your tool tier and install **Metal Prosthetics** (if limbs are amputated) with **Elena Vance**.

## 3. Locations & World Sectors

| Level / Sector | Grid / Location | Terrain & Props | Squadmate Investigating | Missing Person |
| --- | --- | --- | --- | --- |
| **Squad Apartment HQ** | `26×18` (Level 1) | 6 interior rooms, exit door to Dr. Morales' Clinic | All 4 teammates waiting to brief | — |
| **Base Camp Drop Zone** | Center (`60×45`) | Paved camp, tents, **Squad Transport Van** | Fast rest & scarring zone | Rescued survivors gather here |
| **Sunken Highway** | NW | Cracked asphalt, rubble, spark hazard | **Valeria Cole** *(Mateo lead)* | **Mateo Cruz** (Alive) |
| **Rusted Foundry** | NE | Industrial floor, jammed gate, steam vents | **Elena Vance** *(Hannah lead)* | **Dr. Hannah Lind** (Deceased) |
| **Whispering Pines** | SW | Forest trail, fallen pine logs | **Sofia Reyes** *(Lucas lead)* | **Lucas Bennett** (Alive) |
| **Dead Signal Ridge** | SE | Rocky ridge, boulders, spark hazard | **Viktor Hale** *(Nadia lead)* | **Nadia Okafor** (Deceased) |
| **Quarry Overlook** | N-NE | High ledge, Tier-2 boulder (`Reinforced Prybar` req.) | — | **Tomás Herrera** (Dynamic: Alive or Deceased) |

## 4. Health, Blood Volume (≤58% Fatal), Allergies & Survival
- **Healthy Start**: Exek begins completely healthy (`100% Blood`, `100 / 100 Stamina`, **zero starting injuries**).
- **Blood Volume (%) & Fatal Threshold**: Health is displayed as **Blood Volume (%)**. Dropping to **58% or lower** (`FATAL_BLOOD_THRESHOLD_PCT = 58`) is **immediately fatal** — `SoundManager.flatline()` plays and the non-dismissible `EXEK DECEASED` modal prompts a new expedition. This threshold is highlighted on the HUD bar, in Exek's Character Profile (`M`), and under the Status Blood bar.
- **Hemorrhage & Natural Scarring (`Cicatrización`)**:
  - Open wounds (`laceration`, `shrapnel`, `limb_infection`, `burn`, `scratch`, `face_burn`, `allergic_rash`) and **newly amputated limb stumps** (`1.10%/s`) continuously drain Blood (%) until **bandaged** or **naturally scarred over**.
  - Moving increases bleeding (`×1.15`) and slows clotting (`×0.65`). Resting still inside the Apartment or Base Camp accelerates clotting (`×1.65`) and gently regenerates Blood (`+0.35%/s`) once no active bleeds remain.
  - Bandage items: **Field Bandage** (`bandage`, latex, +20% Blood, stops 1 bleed), **Compression Wrap** (`compression_wrap`, **latex-free**, +12% Blood, stops 1 bleed), and **Trauma Medkit** (`medkit`, +45% Blood, stops **all** bleeds).
- **12-Allergen System**: Each expedition generates 4 confirmed allergies spanning all 4 categories (`environmental`, `contact`, `food`, `insect`). Matching ground patches or linked items inflict Blood loss, Stamina loss, and **both a body injury and a facial/eye injury**.
- **Sweets → Cavities**: Eating sugary snacks (`sweet_candy` +2, `chocolate_bar` +3, `energy_soda` +3) raises `sugarIntake`; reaching `6` causes a tooth `cavity` inside the mouth.
- **Vision Impairments**: `conjunctivitis` blurs the field canvas; losing **1 eye** darkens that peripheral side; losing **both eyes** causes **Total Blindness** (pitch-black canvas and minimap).
- **Surgical Consequences & Metal Prosthetics**: Vital surgical errors are **fatal**; eye/tooth errors cause permanent loss; limb mistakes **infect first**, then **amputate** on a second mistake. Elena Vance can replace missing limbs with titanium-steel prosthetics (sealing stump bleeds and granting speed, labor, and combat bonuses).

## 5. Missing Persons Roster
Every expedition guarantees a mix of **alive** rescues and **deceased** recoveries:
- **Mateo Cruz** — *Alive* (Sunken Highway)
- **Dr. Hannah Lind** — *Deceased* (Rusted Foundry; recovers `dog_tags_lind`)
- **Lucas Bennett** — *Alive* (Whispering Pines)
- **Nadia Okafor** — *Deceased* (Dead Signal Ridge; recovers `recorder_okafor`)
- **Tomás Herrera** — *Dynamic per new expedition* (`alive` or `deceased`; recovers `field_journal_herrera` if deceased)

## 6. Win & Defeat Conditions
- **Victory**: Resolve all **5 missing persons** (rescued alive or recovered deceased) to view the bilingual **Expedition Complete** report with counts and options to keep exploring or restart.
- **Defeat**:
  - **Critical Blood Loss (`≤ 58% Blood`)** from hazards, allergies, unchecked hemorrhage, or combat defeat.
  - **Fatal Surgical Error** on a vital wound in Dr. Clara Morales' Clinic.
