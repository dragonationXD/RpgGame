# Doctor POV Healing Minigame

When the player speaks (`I`) with **Dr. Clara Morales** at Base Camp and selects **Enter Clinic**, `WorldScene` pauses and launches **`DoctorMinigameScene`** — an interactive top-down surgical minigame played from the **doctor's perspective** treating Alex Mercer lying on the operating table.

## Pure State Machine
All rules live in `src/systems/DoctorMinigameSystem.ts` (tested in `tests/doctorMinigame.test.ts`).

## Wound Types & Clinical Step Pipelines

| Injury Type | Required Tool Sequence | Notes |
| --- | --- | --- |
| `shrapnel` | `forceps` → `antiseptic` → `bandage` | Must extract embedded metal shard first. |
| `laceration` | `antiseptic` → `suture` → `bandage` | Must disinfect before stitching 3 nodes. |
| `burn` | `antiseptic` → `bandage` | Disinfect and apply sterile gauze. |
| `contusion` | `antiseptic` → `bandage` | Disinfect and wrap cleanly. |

> If the player visits Dr. Morales while completely healthy with zero active injuries, the system generates **2 practice wounds** (`shrapnel` and `laceration`) for a preventive checkup.

## Interactive Tool Mechanics (`1–4` or click tray)

1. **`[1]` Forceps**: Hold left mouse button on the wound ring to extract shrapnel (radial progress fills).
2. **`[2]` Antiseptic**: Hold left mouse button over the wound to disinfect it cleanly.
3. **`[3]` Suture**: Click the **3 sequential glowing stitch nodes** across a laceration to close the cut.
4. **`[4]` Bandage**: Hold left mouse button over the wound to apply sterile gauze.

## Patient Stability, ECG & Feedback
- Patient **Stability** starts at `100%`.
- Using the wrong instrument on a wound:
  - Deducts **`12%`** stability (`MISTAKE_STABILITY_PENALTY`).
  - Increments mistake counter.
  - Triggers a red camera flash, shake, error tone, **ECG spike**, and bilingual clinical hint naming the expected tool.
- If stability reaches `0%`, the session triggers **Emergency Stabilization** (small partial heal, injuries remain untreated).

## Grading & Rewards

| Grade | Criteria | Missing HP Restored | Stamina Restored | Injuries Cured |
| --- | --- | --- | --- | --- |
| **S** | `stability >= 90` and `0` mistakes | 100% (min 20 if damaged) | +60 | All treated injuries |
| **A** | `stability >= 72` | 90% | +45 | All treated injuries |
| **B** | `stability >= 45` | 78% | +30 | All treated injuries |
| **C** | `stability < 45` (completed) | 65% | +30 | All treated injuries |
| **Abort** | Exited early via Abort button | 0 | 0 | None |
