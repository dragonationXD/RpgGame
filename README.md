# Last Trace / Último Rastro

A bilingual (**English / Spanish**) top-down search-and-rescue RPG built with **Phaser v4.3.0**, **TypeScript**, and **Vite**.

Lead a **5-person squad** across a fractured valley to locate **5 missing people** who may be **alive or deceased**. Perform heavy physical labor to clear rubble and blocked paths, trade supplies and relics with your two squad merchants, analyze clues with your investigator, upgrade tools with your mechanic, and enter **Dr. Clara Morales' Clinic** to treat your own wounds from the **doctor's perspective**.

## Quickstart

```powershell
# Install dependencies (Phaser v4.3.0)
npm.cmd install

# Start development server
npm.cmd run dev

# Run type-check, tests, and production build
npx.cmd tsc --noEmit
npm.cmd test
npm.cmd run build
```

## Controls

| Key | Action (EN) | Acción (ES) |
| --- | --- | --- |
| `WASD` / Arrows | Move | Moverse |
| `E` | Open / close Inventory | Abrir / cerrar Inventario |
| `F` | Pick up item / Physical labor | Recoger objeto / Trabajo físico |
| `I` | Interact with NPC / Person / Clue | Interactuar con NPC / Persona / Pista |
| `P` / `Tab` | Open Squad & Missing Persons Dossier | Abrir Equipo y Expedientes |
| `L` | Switch language (EN ↔ ES) | Cambiar idioma (ES ↔ EN) |
| `Esc` | Close active modal | Cerrar ventana activa |
| `1–4` | Select surgical tool (Doctor Minigame) | Elegir instrumento (Minijuego Doctora) |

## Documentation

Full architecture and system documentation is located in [`docs/README.md`](docs/README.md).
Agent and contributor instructions are in [`AGENTS.md`](AGENTS.md).
