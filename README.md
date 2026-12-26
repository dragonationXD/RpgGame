# Last Trace / Último Rastro

A bilingual (**English / Spanish**) top-down search-and-rescue RPG built with **Phaser v4.3.0**, **TypeScript 5.8 (strict)**, **Vite 6**, and **Vitest 3**.

Play as **Exek** (`Last Name: ???`, `Age: 15`), physical labor specialist leading a **5-person squad** (**Exek**, **Valeria Cole**, **Elena Vance**, **Sofia Reyes**, and **Viktor Hale**) to locate **5 missing people** who may be **alive or deceased**.

## Key Features

- **Level 1 — Squad Apartment HQ (`ApartmentScene`)**: Start inside a 6-room apartment with your 4 teammates (no doctor inside). Interact with everyone, visit **Dr. Clara Morales' Clinic** in town via the front exit door, and talk to **Valeria Cole (Investigator)** to launch the Valley mission.
- **Level 2 — Valley Search-and-Rescue (`WorldScene`)**: Explore a `60×45` tile valley across 6 zones. Your 4 teammates scatter into **4 distinct zones** to investigate and share free minimap leads. Use the **Squad Transport Van** at the drop zone to return to the Apartment or visit Dr. Morales' Clinic in town.
- **Blood Volume (%), Hemorrhage & Natural Scarring**: Health is tracked as **Blood Volume (%)**; dropping to **58% or lower is fatal**. Open wounds and amputated limb stumps bleed continuously until **bandaged** (`bandage`, latex-free `compression_wrap`, `medkit`) or **naturally scarred over** (resting accelerates clotting).
- **12-Allergen System & 3-Column Player Menu (`M`)**: View a pinned **Allergy Alert Poster** (left), **Exek's Identity Profile** (center: `Name: Exek`, `Last Name: ???`, `Age: 15`), and a **Live Full-Body SVG + Vitals/Stats/Injuries Panel** (right) with inline per-wound bandaging.
- **Doctor POV Surgical Minigame (`1–7` + Face Zoom)**: Treat Exek's body wounds and zoomed-in face/eyes/mouth from **Dr. Clara Morales'** perspective. Vital errors are **fatal**; eye/tooth errors cause permanent loss (both eyes lost = total blindness); limb mistakes **infect first**, then **amputate** on a second mistake.
- **Metal Prosthetics Workshop**: If Exek loses arms or legs in surgery, **Elena Vance** forges titanium-steel replacements (plus a discounted **Dual Cybernetic Legs** bundle) that seal bleeding stumps, restore mobility/labor/combat bonuses, and confer injury immunity.
- **Final Fantasy–Inspired ATB Strategic Combat**: Battle 5 patrolling Valley bosses (with support drones) using a 3-hero party (**Exek**, **Elena Vance**, **Valeria Cole**), Wait-mode ATB gauges, elemental weaknesses/resistances, `Libra Scan`, Limit Breaks, and real inventory consumables.
- **Live Bilingual UI (`EN ↔ ES`)**: Press `L` anywhere to toggle English and Spanish instantaneously with parity enforced by `tests/i18n.test.ts`.

## Quickstart

```powershell
# Install dependencies (Phaser v4.3.0 pinned exact)
npm.cmd install

# Start development server (http://localhost:5173)
npm.cmd run dev

# Run strict type-check, unit tests (8 files / 37 tests), and production build
npx.cmd tsc --noEmit
npm.cmd test
npm.cmd run build
```

> On Windows PowerShell 5.1, use `npm.cmd` / `npx.cmd` and chain commands with `;` (not `&&`).

## Controls

| Key | Action (EN) | Acción (ES) |
| --- | --- | --- |
| `WASD` / Arrows | Move (`ApartmentScene` & `WorldScene`) | Moverse |
| `E` | Open / close Inventory | Abrir / cerrar Inventario |
| `F` | Pick up item / Physical labor | Recoger objeto / Trabajo físico |
| `I` | Interact (NPC, Clinic Door, Squad Van, Person, Clue, Enemy) | Interactuar (NPC, Puerta Clínica, Camioneta, Persona, Pista, Enemigo) |
| `P` / `Tab` | Open Squad & Missing Persons Dossier | Abrir Equipo y Expedientes |
| `M` | Open 3-column Player Menu (Allergies, Exek, Full Body) | Abrir Menú del Jugador (Alergias, Exek, Cuerpo Completo) |
| `L` | Switch language (`EN ↔ ES`) | Cambiar idioma (`ES ↔ EN`) |
| `Esc` | Close active modal | Cerrar ventana activa |
| `1–7` | Select surgical tool (Doctor Minigame) | Elegir instrumento (Minijuego Doctora) |
| `Click Face` / `Backspace` | Zoom into face / return to body (Doctor Minigame) | Acercar cara / volver al cuerpo (Minijuego Doctora) |
| `W/S`, `Enter`/`Space`, `Click`, `Esc` | Navigate & confirm ATB Combat menus | Navegar y confirmar menús de combate ATB |

## Documentation

Full architecture, design, and per-system documentation lives in [`docs/README.md`](docs/README.md).
Agent and contributor guidelines are in [`AGENTS.md`](AGENTS.md).
