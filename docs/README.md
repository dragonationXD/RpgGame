# Documentation Index — *Last Trace / Último Rastro*

Complete architecture, game design, system specifications, and contributor documentation for the Phaser v4.3.0 bilingual RPG.

## Contents

1. [Architecture Overview](architecture.md) — Scene graph (`ApartmentScene`, `WorldScene`, `DoctorMinigameScene`, `CombatScene`), `EventBus`, `GameState`, all 8 headless systems, procedural textures, and Phaser v4.3.0 technical decisions.
2. [Game Design Document](game-design.md) — Premise (**Exek**, `???`, age 15), two-level gameplay loop, all zones & investigating squadmates, survival/blood/allergy rules, missing persons roster, and victory/death conditions.
3. [Apartment HQ & World Zones](systems/apartment-and-world-zones.md) — Level 1 Squad Apartment (`26×18`), Dr. Morales' town Clinic access, Valeria Cole mission deployment, Level 2 Valley map (`60×45`), scattered squad investigation reports, and Squad Transport Van travel.
4. [Health, Blood Loss (≤58% Fatal) & Allergies](systems/health-blood-and-allergies.md) — Blood Volume (%) engine, `HealthSystem` hemorrhage & natural scarring (`cicatrización`), latex-free `compression_wrap`, 12 allergens across 4 categories, and the 3-column Player Menu (`M`).
5. [Party, Specialist Roles & Prosthetics](systems/party-and-roles.md) — The 5-person squad (**Exek**, **Elena Vance**, **Valeria Cole**, **Sofia Reyes**, **Viktor Hale**), Dr. Clara Morales at her Clinic, tool upgrade tiers, and Elena's Metal Prosthetics Workshop.
6. [Doctor POV Surgical Minigame](systems/doctor-minigame.md) — Two-view surgical clinic (body + centered face close-up), 7 surgical instruments, wound step pipelines, infection→amputation rules, fatal vital errors, and dynamic sprite updates.
7. [Final Fantasy–Inspired ATB Strategic Combat](systems/combat-atb.md) — 3-hero ATB squad, Wait-mode gauges, elemental weaknesses/resistances, `Libra Scan`, Limit Breaks, real inventory item usage, and all 5 Valley bosses + support adds.
8. [Controls & Interaction](systems/controls-and-interaction.md) — Complete keybinding reference across every scene & modal, proximity targeting radii, quick-bandage, and input isolation contract.
9. [Bilingual Localization (EN/ES)](systems/localization.md) — Dictionary architecture, runtime `L` toggling, parameter interpolation, key namespaces, and `tests/i18n.test.ts` parity enforcement.
10. [Development & Extension Guide](development.md) — Commands, Windows PowerShell notes, all 8 Vitest suites (`37` tests), and how to extend items, allergens, bleeding profiles, obstacles, missing persons, and combat encounters.
