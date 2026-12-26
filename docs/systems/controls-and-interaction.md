# Controls & Interaction

## Exploration & Global Keybinding Reference

| Key | Handler | Action |
| --- | --- | --- |
| `WASD` / `Arrow Keys` | `ApartmentScene` & `WorldScene` | 8-directional movement (normalized diagonal speed) |
| `E` | `UIManager` | Toggle Inventory modal |
| `F` | `WorldScene` | Pick up nearby item (`72px`) OR clear nearby obstacle via physical labor (`78px`) |
| `I` | `ApartmentScene` & `WorldScene` | Interact with NPC (`92px`), Clinic Exit Door (`88px`), Squad Van (`96px`), missing person (`92px`), clue (`76px`), or enemy patrol (`98px`) |
| `P` / `Tab` | `UIManager` | Toggle Squad & Missing Persons Dossier modal |
| `M` | `UIManager` | Toggle 3-column Player Menu (Allergy Poster, Exek Profile, Full-Body Status & Bandaging) |
| `L` | `UIManager` / `TitleScene` / `DoctorMinigameScene` / `CombatScene` | Toggle English (`en`) / Spanish (`es`) live |
| `Esc` | `UIManager` | Close active modal *(disabled during `blood_death` screen)* |

## Doctor Minigame Controls (`DoctorMinigameScene`)
| Input | Action |
| --- | --- |
| `1`–`7` or Click Tray | Select Forceps, Antiseptic, Suture, Bandage, Eye Drops, Dental Tool, or Cold Pack |
| Click & Hold on Wound | Extract shrapnel, scrub antiseptic, bandage, instill eye drops, drill cavity, or apply cold compress |
| Click Stitch Nodes | Complete the 3 sequential suture points on lacerations |
| Click Face / `Backspace` | Zoom into centered face close-up / return to full-body view |
| `L` | Toggle EN/ES live inside clinic |

## ATB Strategic Combat Controls (`CombatScene`)
| Input | Action |
| --- | --- |
| `W` / `S` or `↑` / `↓` | Navigate command menu, skill list, item list, or targets |
| `Enter` / `Space` / Mouse Click | Confirm action or select target directly on the battlefield |
| `Esc` / `Backspace` | Step back from submenu or flee battle |
| `L` | Toggle EN/ES live during battle |

## Mouse Actions in HUD & Player Menu
- **HUD Quick-Bandage (`🩹 Bandage`)**: Appears beside the pulsing `BLEEDING` pill when Exek is bleeding and carries `bandage`, `compression_wrap`, or `medkit`.
- **Player Menu Inline Bandage (`M`)**: Target a specific bleeding wound or amputated stump directly with its own `🩹 Bandage` button (automatically prefers latex-free `compression_wrap` when allergic to latex).

## Input Isolation Rules
- Global UI hotkeys (`E`, `P`, `Tab`, `M`, `Esc`, `L`) are centralized in `src/ui/UIManager.ts` so keypresses never double-toggle.
- Opening any modal emits `modal:open`, which sets `modalBlocked = true`, cancels active labor animations, pauses field bleeding ticks, and zeroes Arcade Physics velocity.
- During the **`blood_death`** modal (`≤ 58% Blood`), only **`L`** (language toggle) and the **`New Expedition`** restart button are active.
- Entering `DoctorMinigameScene` pauses `ApartmentScene`; entering `CombatScene` pauses `WorldScene`. Both hide the world HUD until completion.
