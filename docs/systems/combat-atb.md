# Final Fantasy–Inspired ATB Strategic Combat

When Exek approaches (`< 46px`) or interacts (`I`) with a patrolling rival in `WorldScene`, the game pauses the Valley map and launches **`CombatScene`** — a side-view **Wait-mode Active Time Battle (ATB)** strategic RPG driven by the pure headless engine **`CombatSystem`** (`src/systems/CombatSystem.ts`).

## 1. The 3-Hero Battle Squad (`src/data/enemies.ts`)

| Hero (Display Name) | Internal ID | Role | HP | SP | ATK | DEF | SPD | Limit Break |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Exek** | `alex` | Vanguard | `100` *(uses live Blood)* | `26` | `22` | `12` | `16` | **Overdrive Demolition** (`2.6×` physical, ignores DEF) |
| **Elena Vance** | `elena` | Tech Mage | `85` | `44` | `20` | `10` | `18` | **Overclock Surge** (`2.0×` shock AoE + `+30 HP` squad heal) |
| **Valeria Cole** | `marcus` | Investigator | `90` | `36` | `19` | `11` | `21` | **Tactical Barrage** (`2.35×` guaranteed crit + Scan) |

> **Field Condition Scaling on Exek**:
> - Power multiplier: `1.0` (Tier 1) / `1.12` (Tier 2) / `1.24` (Tier 3) **`+ 0.06` per Metal Arm**.
> - Speed multiplier: `max(0.72, 1.0 - 0.14 × lostLegs + 0.04 × metalLegs)`.

### Key Hero Skills
- **Exek**: `Heavy Breaker` (inflicts `armor_break`, +35% dmg taken), `Seismic Slam` (AoE physical).
- **Elena Vance**: `Thermal Torch` (`fire`, may `burn`), `Cryo Coolant` (`cryo`, may `frozen`), `Arc Discharge` (`shock`), `Med-Spray` (`+36 HP` to all allies).
- **Valeria Cole**: `Libra Scan` (reveals HP, weaknesses, resistances & grants +20% dmg), `Precision Shot` (ignores DEF, +45% crit), `Flashbang` (delays enemy ATB by 35, may `blind`), `Rally Squad` (grants `haste` & `atk_up` to all allies).

## 2. Core ATB Rules
- **Wait Mode**: When any hero's ATB reaches `100%`, charging pauses across the entire battlefield so players can plan commands calmly.
- **Elemental Weaknesses & Resistances**:
  - **Weakness (`WEAK!`)**: **`1.6×` damage** + delays enemy ATB gauge.
  - **Resistance (`RES`)**: **`0.5×` damage**.
- **Defend Stance**: Grants `defending` (damage reduction) and restores **`+5 SP`**.
- **Limit Break**: Charges up to `MAX_LIMIT` (`100`) as heroes take damage; unlocks the special golden command at 100%.
- **Status Effects**: `defending`, `haste` (faster ATB fill), `atk_up`, `armor_break`, `blind`, `burn` (`6%` max HP tick), `frozen` (skips next turn).
- **Real Inventory Items**: Heroes can consume `bandage` (`+35 HP`), `medkit` (`+75 HP` + cleanse), `ration_bar` (`+22 SP`), and `energy_tonic` (`+40 SP` + `haste`) directly from Exek's expedition inventory; consumed quantities are deducted in `GameState.applyCombatResult()`.

## 3. Patrolling Valley Bosses & Encounters

| Boss | Add Unit | Zone | Boss HP / ATK / DEF / SPD | Weak To | Resists | Rewards |
| --- | --- | --- | --- | --- | --- | --- |
| **Scorch** | Ember Scout (`68 HP`) | Sunken Highway | `135 / 19 / 10 / 14` | `cryo` | `fire` | `35 cr`, Scrap ×2, Bandage ×1 |
| **Frostbite** | Frost Drone (`74 HP`) | Whispering Pines | `155 / 21 / 11 / 15` | `fire` | `cryo` | `45 cr`, Med Herb ×2, Energy Tonic ×1 |
| **Volt** | Arc Turret (`82 HP`) | Rusted Foundry | `175 / 23 / 12 / 17` | `physical` | `shock` | `55 cr`, Battery ×2, Scrap ×2 |
| **Ironjaw** | Scrap Bruiser (`96 HP`) | Quarry Overlook | `210 / 25 / 15 / 13` | `shock` | `physical` | `65 cr`, Brass Compass ×1, Medkit ×1 |
| **Shade** | Signal Phantom (`88 HP`) | Dead Signal Ridge | `195 / 26 / 13 / 19` | `fire`, `shock` | `cryo` | `75 cr`, Encrypted Drive ×1, Energy Tonic ×1 |

## 4. Battle Outcome & Blood Volume Integration
- **Victory**: Awards credits and loot, marks the boss defeated in `GameState.defeatedEnemyIds`, persists Exek's remaining HP ratio as **Blood (%)**, adds sustained injuries (which may bleed!), and checks the **≤58% fatal threshold**.
- **Flee**: Costs `-12% Blood` and `-15 Stamina`; if Blood drops to `≤58%`, triggers fatal blood loss.
- **Defeat**: Sets Exek's Blood to `≤58%`, adds `bruise` + `contusion`, and returns `{ died: true }` so `WorldScene` displays the fatal `EXEK DECEASED` modal.
