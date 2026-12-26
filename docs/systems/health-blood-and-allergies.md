# Health, Blood Volume (≤58% Fatal), Hemorrhage & Allergies

*Last Trace / Último Rastro* models player survival around **Blood Volume (%)** instead of abstract hit points, combining continuous hemorrhage, natural scarring (`cicatrización`), targeted bandaging, sugar-induced cavities, and a **12-allergen** clinical hazard system.

## 1. Blood Volume (%) & Fatal 58% Threshold
- Constant: `FATAL_BLOOD_THRESHOLD_PCT = 58` (`src/core/GameState.ts`).
- Exek starts at **`100%` Blood Volume**.
- Whenever **any** source drops Blood Volume to **58% or lower** (`GameState.isBloodLossFatal()`):
  - `SoundManager.flatline()` plays and the camera flashes crimson.
  - `UIManager` opens the non-dismissible **`EXEK DECEASED` / `EXEK HA FALLECIDO`** modal (`type: 'blood_death'`), locking `Esc`/`E`/`P`/`M`/`Tab` (only `L` language toggle remains active) until the player starts a new expedition.
- Fatal sources checked against `≤ 58%`:
  - Environmental hazards (`damagePlayer`)
  - Allergic reactions (ground patches, picking up, using, or equipping linked items)
  - Unchecked hemorrhage / bleeding limb stumps (`tickFieldHealth`)
  - ATB combat defeat or lethal damage on victory/retreat (`applyCombatResult`)
- **UI Visibility**: The HUD Blood bar and the 3-column Player Menu (`M`) display a striped red danger zone from `0%` to `58%`, a gold threshold line at `58%`, a critical pulse when Blood drops to `≤ 68%`, and explicit text warnings in Exek's Character Profile and Status panel.

## 2. Hemorrhage & Natural Scarring (`src/systems/HealthSystem.ts`)

Every new injury receives a bleed profile via `HealthSystem.attachInjuryBleed(injury)`. Severity `2` injuries multiply the base bleed rate by `1.25×`.

### Injury Bleed & Scarring Table

| Injury Type | Base Bleed Rate (%/s) | Scar Duration (s) | Default State |
| --- | --- | --- | --- |
| **Amputated Limb Stump** (`limbBleeds`) | `1.10%/s` | `38s` | `bleeding` |
| `laceration` | `0.75%/s` | `26s` | `bleeding` |
| `shrapnel` | `0.65%/s` | `30s` | `bleeding` |
| `limb_infection` | `0.50%/s` | `34s` | `bleeding` |
| `burn` | `0.35%/s` | `22s` | `bleeding` |
| `scratch` | `0.35%/s` | `16s` | `bleeding` |
| `face_burn` | `0.30%/s` | `20s` | `bleeding` |
| `allergic_rash` | `0.18%/s` | `15s` | `bleeding` |
| `contusion`, `bruise`, `conjunctivitis`, `cavity` | `0%/s` | `0s` | `none` |

### Movement vs. Rest Multipliers
- **Moving** (`isMoving === true`): Bleed drain **`×1.15`**, clotting speed **`×0.65`**.
- **Standing in the field**: Bleed drain `×1.0`, clotting speed `×1.0`.
- **Resting inside Apartment HQ or Base Camp**: Bleed drain `×1.0`, clotting speed **`×1.65`**. When **zero** active bleeds remain, Blood slowly regenerates at **`+0.35%/s`** up to `100%`.
- **World feedback**: Active bleeding spawns fading dark-crimson blood droplets behind Exek every `0.55s` during active exploration (pauses cleanly in modals, surgery, and combat).
- **Sealing a stump**: Losing a limb in surgery spawns a bleeding stump (`1.10%/s`). It stops bleeding when **bandaged**, **naturally scarred**, or **replaced with a Metal Prosthetic** from Elena Vance.

## 3. Hemostatic Items & Targeted Bandaging

| Item ID | Name (EN / ES) | Blood Restored | Bleeding Effect | Allergen Link |
| --- | --- | --- | --- | --- |
| `bandage` | Field Bandage / Venda de Campo | `+20%` | Stops 1 wound or stump | **Latex** |
| `compression_wrap` | Compression Wrap / Venda Compresiva | `+12%` | Stops 1 wound or stump | **None (Latex-Free)** |
| `medkit` | Trauma Medkit / Botiquín de Trauma | `+45%` | Stops **all** active bleeds + eases 1 burn/contusion | None |

- **`GameState.bandageTarget(target?)`**: Automatically prioritizes latex-free `compression_wrap` over `bandage` whenever Exek is allergic to `latex`.
- **Quick-Bandage (HUD)**: Appears beside the pulsing `BLEEDING -X.XX%/s` pill whenever active bleeding exists and the player carries a hemostatic item.
- **Inline Bandaging (`M`)**: Each bleeding wound and stump row in the Player Menu displays a **Scarring Progress Bar (`%`)** and a direct **`🩹 Bandage`** button.

## 4. The 12-Allergen System (`src/data/allergies.ts`, `src/systems/AllergySystem.ts`)

Each new game picks **4 distinct allergens** — one from each of the 4 categories first (`DEFAULT_ALLERGY_COUNT = 4`) — so every expedition presents a unique medical hazard profile.

| Allergen ID | Category | Linked Item Triggers | Dual Injuries (Body + Face) | Blood / ST Loss |
| --- | --- | --- | --- | --- |
| `pine_pollen` | Environmental | `med_herb` | `allergic_rash` + `conjunctivitis` | `-12%` / `-8 ST` |
| `rust_dust` | Environmental | `scrap_metal` | `allergic_rash` + `scratch` | `-12%` / `-8 ST` |
| `toxic_spores` | Environmental | *(patches only)* | `contusion` + `bruise` | `-14%` / `-10 ST` |
| `chemical_fumes` | Environmental | `battery_cell` | `allergic_rash` + `conjunctivitis` | `-14%` / `-10 ST` |
| `mold_mildew` | Environmental | *(patches only)* | `allergic_rash` + `conjunctivitis` | `-13%` / `-11 ST` |
| `latex` | Contact | `bandage`, `work_gloves` | `burn` + `face_burn` | `-12%` / `-8 ST` |
| `sawdust_resin` | Contact | `timber_plank` | `laceration` + `scratch` | `-11%` / `-8 ST` |
| `nickel_alloy` | Contact | `silver_watch`, `foreman_harness` | `burn` + `face_burn` | `-12%` / `-7 ST` |
| `cocoa_allergy` | Food & Drink | `chocolate_bar` | `allergic_rash` + `bruise` | `-11%` / `-9 ST` |
| `food_dye` | Food & Drink | `sweet_candy`, `energy_soda` | `allergic_rash` + `scratch` | `-10%` / `-8 ST` |
| `caffeine_sensitivity` | Food & Drink | `energy_tonic` | `contusion` + `conjunctivitis` | `-13%` / `-12 ST` |
| `wasp_venom` | Insect / Venom | *(patches only)* | `contusion` + `bruise` | `-16%` / `-12 ST` |

## 5. 3-Column Player Menu (`src/ui/MedicalSheetModal.ts`, key `M`)

Automatically shown once at expedition start and toggleable anytime with **`M`**:

1. **Left Column — Allergy Alert Poster (`.allergy-poster`)**: Vintage pinned-paper clinical hazard poster with crimson header band, blood-type ink stamp, all 4 confirmed allergies (category, injuries, description, items to avoid), and surgical error warning.
2. **Center Column — Exek Identity Profile (`.character-profile-panel`)**: Live SVG portrait (reflects missing eyes & conjunctivitis), identity card (**Name: `Exek`** left, **Last Name: `???`** right, **Age: `15`** below, Blood Type), biography, expedition assignment (role, zone, tool tier, cases resolved), and highlighted clinical notes (including the **58% fatal blood threshold** and bleeding/scarring note).
3. **Right Column — Full-Body Status & Statistics (`.player-status-panel`)**:
   - Interactive telemetry **Full-Body SVG** reflecting pulsing bleeding markers + droplets, white gauze bandages, scar marks, infected limb halos, amputated stumps, titanium-steel prosthetics, eyepatches, conjunctivitis, dental cavities/tooth loss, and equipped gloves/harness.
   - Live bars for **Blood (%) with 58% marker**, **Stamina**, and **Sugar Risk** (`CAVITY_SUGAR_THRESHOLD = 6`).
   - Live combat stats (`ATK`, `DEF`, `SPD`, `SP`) matching `CombatSystem` formulas, field metrics (`Move Speed`, `Labor Stamina`, `Injury Risk`, `Vision`, `Credits`), active **Hemorrhage status**, per-wound/stump bandaging list, permanent losses, and equipped gear.
