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
| `allergic_rash` | `cold_compress` → `antiseptic` | Soothes whole-body allergic hives and disinfects irritated skin. |
| `limb_infection` | `antiseptic` → `bandage` | Infected extremity caused by a surgical mistake; treat cleanly to avoid amputation. |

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
7. **`[7]` Cold Pack**: Hold over a facial burn, bruise, or allergic rash to reduce swelling and heat.

## Anatomical Surgical Error Consequences
The header warns **`⚠ VITAL=FATAL | LIMB: INFECT→AMPUTATE`** and each clipboard entry displays its risk tag (`[FATAL]`, `[EYE]`, `[TOOTH]`, `[INFECT]`, `[AMPUTATE]`):

| Wound Location | Mistake Consequence | Gameplay Impact |
| --- | --- | --- |
| **Vital (`chest`, `rib`, facial skin)** | **Instant Death (Fatal)** | ECG flatlines (`0 BPM`), `PATIENT DECEASED` screen, new expedition reset. |
| **Eye (`left_eye` / `right_eye`)** | **Permanent Eye Loss** | Patient survives; eyepatch/scar drawn on face; permanent peripheral darkness on that side (**both lost = pitch-black total blindness & blinded minimap**). |
| **Tooth (`cavity`)** | **Permanent Tooth Loss** | Patient survives; visible black gap appears in the mouth inside clinic view; tracked in Medical Sheet. |
| **Limb — 1st Mistake** | **Limb Infection (`limb_infection`)** | Does **not** amputate yet; wound turns infected (`antiseptic` → `bandage` to save it). Infected leg slows speed to 85%. Persists if surgery is aborted. |
| **Infected Limb — 2nd Mistake** | **Permanent Limb Loss** | Patient survives; amputation bandage drawn on body; **lost arm**: +35% labor stamina cost & +45% clear time; **lost leg**: 68% speed (42% if both lost). |

## Completion & Exit Persistence
- **Exiting surgery (complete OR aborted early)** always saves Alex's physical state: any lost limbs, lost eyes, lost teeth, new limb infections, and already-treated wounds persist immediately in `GameState`.
- **Dynamic world sprite**: `TextureGenerator.refreshPlayerTexture(...)` redraws Alex's in-world character sprite (`player_dynamic`) to visually display missing legs (bandaged stump + crutch if 1 leg missing), missing arms (bandaged shoulder stump), and missing eyes (eyepatch).
- Completing all body and face wounds without any error awards **Grade `S`**, restores **100% missing HP** (min 20 if damaged), restores **+60 Stamina**, and cures all treated injuries.
