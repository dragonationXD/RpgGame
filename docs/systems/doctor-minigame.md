# Doctor POV Healing Minigame

When the player speaks (`I`) with **Dr. Clara Morales** at Base Camp and selects **Enter Clinic**, `WorldScene` pauses and launches **`DoctorMinigameScene`** — an interactive top-down surgical minigame played from the **doctor's perspective** treating Alex Mercer lying on the operating table.

## Two-View Examination (Body & Centered Face Zoom-In)
- **Body View**: Shows Alex's torso and limbs with active body wounds (`shrapnel`, `laceration`, `burn`, `contusion`). Clicking Alex's pulsing **head/face hotspot** smoothly zooms into the centered close-up face view.
- **Centered Face Close-Up View**: Detailed face showing eyes, nose, cheeks, forehead, jaw, chin, and open mouth with teeth. Click **`← Back to Body`** or press `Backspace` to return to the body view.

## Pure State Machine
All rules live in `src/systems/DoctorMinigameSystem.ts` (tested in `tests/doctorMinigame.test.ts`).

## Wound Types & Clinical Step Pipelines

### Body Wounds
| Injury Type | Required Tool Sequence | Notes |
| --- | --- | --- |
| `shrapnel` | `forceps` → `antiseptic` → `bandage` | Must extract embedded metal shard first. |
| `laceration` | `antiseptic` → `suture` → `bandage` | Must disinfect before stitching 3 nodes. |
| `burn` | `antiseptic` → `bandage` | Disinfect and apply sterile gauze. |
| `contusion` | `antiseptic` → `bandage` | Disinfect and wrap cleanly. |

### Facial Wounds (Inside Face Close-Up)
| Injury Type | Location | Required Tool Sequence |
| --- | --- | --- |
| `conjunctivitis` | Eyes (`left_eye` / `right_eye`) | `eyedrops` |
| `cavity` | Mouth / Teeth (`mouth`) | `dental_drill` |
| `scratch` | Anywhere on face skin | `antiseptic` → `bandage` |
| `face_burn` | Anywhere on face skin | `cold_compress` → `antiseptic` |
| `bruise` | Anywhere on face skin | `cold_compress` |

> If the player visits Dr. Morales while healthy with zero active injuries, the system generates **1 body practice wound (`laceration`) and 3 facial practice wounds (`conjunctivitis`, `cavity`, `bruise`)**.

## Surgical Tray Instruments (`1–7` or click tray)

1. **`[1]` Forceps**: Hold over shrapnel wound to extract shard.
2. **`[2]` Antiseptic**: Hold over wound to disinfect.
3. **`[3]` Suture**: Click the **3 sequential glowing stitch nodes** across a laceration.
4. **`[4]` Bandage**: Hold over wound to apply sterile gauze.
5. **`[5]` Eye Drops**: Hold over an eye with conjunctivitis to soothe inflammation.
6. **`[6]` Dental Tool**: Hold over a tooth cavity inside the mouth to clean and seal.
7. **`[7]` Cold Pack**: Hold over a facial burn or bruise to reduce swelling and heat.

## Zero-Tolerance Fatal Mistakes & ECG Flatline
- The surgical tray displays the warning **`⚠ 1 MISTAKE = FATAL`**.
- Using a **wrong instrument** on any wound (body or face) or clicking an out-of-order stitch node immediately:
  - Sets `stability = 0` and `patientDied = true`.
  - Triggers a **flatline** on the ECG monitor (`0 BPM`) and plays `SoundManager.flatline()`.
  - Displays the **`PATIENT DECEASED`** overlay identifying the wrong vs. required instrument.
  - Clicking **`Start New Expedition`** resets the run with a fresh Allergy Medical Sheet.

## Completion Rewards (Zero Mistakes)
- Completing all body and face wounds without any error awards **Grade `S`**, restores **100% missing HP** (min 20 if damaged), restores **+60 Stamina**, and cures all treated injuries.
