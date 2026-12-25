# Bilingual Localization (EN / ES)

All player-facing copy in *Last Trace / Último Rastro* is localized in **English (`en`)** and **Spanish (`es`)**, while all source code, identifiers, and documentation remain in **English**.

## Module Structure
- `src/i18n/en.ts`: Master English dictionary (`as const`).
- `src/i18n/es.ts`: Spanish dictionary typed as `Record<keyof typeof en, string>`, providing compile-time key enforcement.
- `src/i18n/I18nManager.ts`: Holds current locale (default `'es'`, persisted in `localStorage` under `last_trace_locale`), exposes `t(key, params?)`, `setLocale(locale)`, and `toggleLocale()`.

## Interpolation Syntax
Placeholders use single curly braces:

```ts
// en.ts
'toast.pickedUp': 'Picked up: {item} x{qty}'

// es.ts
'toast.pickedUp': 'Recogiste: {item} x{qty}'

// Usage
t('toast.pickedUp', { item: t(def.nameKey), qty: 2 });
```

## Runtime Switching
Pressing `L` or clicking the **`ES / EN`** toggle button on the Title screen, HUD, or Doctor Clinic:
1. Calls `I18nManager.toggleLocale()`.
2. Saves preference to `localStorage`.
3. Updates `document.documentElement.lang`.
4. Emits `EventBus.emit('locale:changed', nextLocale)`.
5. All active Phaser scenes and DOM UI modals immediately re-render in the new language with zero reload required.

## Key Naming Conventions
- `game.*` — Title screen, controls, language toggle
- `ui.*` — Shared button labels, vitals, HUD counters
- `zone.*` — World sector names
- `prompt.*` — Floating `[F]` / `[I]` interaction prompts
- `toast.*` — Transient feedback notifications
- `item.<id>.name` / `item.<id>.desc` — Item catalog
- `role.*`, `member.<id>.*`, `party.*` — 5-person squad & dossier
- `npc.<kind>.*`, `intel.*` — NPC dialogue, upgrades, shops, intel maps
- `case.*`, `person.<id>.*` — Missing person clues & alive/deceased dialogues
- `doctor.*` — Doctor POV minigame HUD, tools, instructions, grades

## Parity Enforcement
`tests/i18n.test.ts` verifies that `en` and `es` have **exact identical keys**, zero empty values, and working `{param}` interpolation.
