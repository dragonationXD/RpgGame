# Controls & Interaction

## Keybinding Reference

| Key | Handler | Action |
| --- | --- | --- |
| `WASD` / `Arrow Keys` | `WorldScene` | 8-directional movement (normalized diagonal speed) |
| `E` | `UIManager` | Toggle Inventory modal |
| `F` | `WorldScene` | Pick up nearby item (`72px`) OR clear nearby obstacle (`78px`) |
| `I` | `WorldScene` | Interact with nearby NPC (`92px`), missing person (`92px`), or clue (`76px`) |
| `P` / `Tab` | `UIManager` | Toggle Squad & Missing Persons Dossier modal |
| `M` | `UIManager` | Toggle 3-column Player Menu (Allergy Poster, Exek Profile, Full-Body Status) modal |
| `L` | `UIManager` / `TitleScene` / `DoctorMinigameScene` | Toggle English (`en`) / Spanish (`es`) live |
| `Esc` | `UIManager` | Close active modal |
| `1`–`7` | `DoctorMinigameScene` | Select Forceps, Antiseptic, Suture, Bandage, Eye Drops, Dental Tool, or Cold Pack |
| `Click Face` / `Backspace` | `DoctorMinigameScene` | Zoom into centered face close-up / return to body view |

## Proximity Targeting
Every frame while in `WorldScene`, the engine finds:
- Closest valid **`F` target**: world pickup (`72px` radius) or clearable obstacle (`78px` radius).
- Closest valid **`I` target**: Base Camp NPC (`92px`), missing person (`92px`), or forensic clue (`76px`).

A floating bilingual prompt pill renders above the single closest actionable target so controls remain unmistakable.

## Physical Labor Interaction (`F`)
1. Pressing `F` next to an obstacle checks `PhysicalLaborSystem.previewObstacle(...)`.
2. If the tool tier is too low or stamina is insufficient, a warning toast explains why.
3. Otherwise, a brief `0.55s` progress bar plays above the obstacle, locking movement.
4. On completion: stamina is deducted, obstacle collider is removed, dust particles & camera shake trigger, salvage loot is granted, and an injury chance is rolled.

## Input Isolation Rules
- Global UI hotkeys (`E`, `P`, `Tab`, `Esc`, `L`) are centralized in `src/ui/UIManager.ts` during gameplay so a single keypress never double-toggles.
- Opening any modal emits `modal:open`, which sets `WorldScene.modalBlocked = true`, cancels active labor animations, and zeroes Arcade Physics velocity.
- Entering `DoctorMinigameScene` pauses `WorldScene` completely and hides the world HUD until `doctor:complete` fires.
