import type {
  CombatFighterDef,
  EnemyFighterId,
  FighterId,
  WorldEnemyDef,
} from '../core/types';

export const ALEX_FIGHTER_DEF: CombatFighterDef = {
  id: 'alex',
  nameKey: 'fighter.alex.name',
  titleKey: 'fighter.alex.title',
  quoteKey: 'fighter.alex.quote',
  maxHp: 100,
  speed: 335,
  powerMultiplier: 1.0,
  difficulty: 1,
  specialMove: 'special_pull',
  signatureMove: 'special_proj',
  colors: {
    primary: '#34697a',
    secondary: '#1d2633',
    accent: '#57d6be',
    skin: '#f0c5a0',
    mask: '#f2b450',
    energy: '#57d6be',
  },
  spriteKey: 'player',
};

export const ENEMY_FIGHTERS: Record<EnemyFighterId, CombatFighterDef> = {
  scorch: {
    id: 'scorch',
    nameKey: 'fighter.scorch.name',
    titleKey: 'fighter.scorch.title',
    quoteKey: 'fighter.scorch.quote',
    maxHp: 100,
    speed: 315,
    powerMultiplier: 0.92,
    difficulty: 1,
    specialMove: 'special_pull',
    signatureMove: 'special_proj',
    colors: {
      primary: '#f5c542',
      secondary: '#1a1c24',
      accent: '#ff7b24',
      skin: '#e0b08a',
      mask: '#f5c542',
      energy: '#ff8a24',
    },
    spriteKey: 'enemy_scorch',
  },
  frostbite: {
    id: 'frostbite',
    nameKey: 'fighter.frostbite.name',
    titleKey: 'fighter.frostbite.title',
    quoteKey: 'fighter.frostbite.quote',
    maxHp: 105,
    speed: 325,
    powerMultiplier: 0.98,
    difficulty: 2,
    specialMove: 'special_freeze',
    signatureMove: 'special_dash',
    colors: {
      primary: '#38bdf8',
      secondary: '#132038',
      accent: '#a5f3fc',
      skin: '#d9c3b8',
      mask: '#0ea5e9',
      energy: '#67e8f9',
    },
    spriteKey: 'enemy_frostbite',
  },
  volt: {
    id: 'volt',
    nameKey: 'fighter.volt.name',
    titleKey: 'fighter.volt.title',
    quoteKey: 'fighter.volt.quote',
    maxHp: 110,
    speed: 345,
    powerMultiplier: 1.04,
    difficulty: 3,
    specialMove: 'special_bolt',
    signatureMove: 'special_dash',
    colors: {
      primary: '#e2e8f0',
      secondary: '#1e3a5f',
      accent: '#38e8ff',
      skin: '#e3bfa0',
      mask: '#cbd5e1',
      energy: '#5eead4',
    },
    spriteKey: 'enemy_volt',
  },
  ironjaw: {
    id: 'ironjaw',
    nameKey: 'fighter.ironjaw.name',
    titleKey: 'fighter.ironjaw.title',
    quoteKey: 'fighter.ironjaw.quote',
    maxHp: 120,
    speed: 295,
    powerMultiplier: 1.12,
    difficulty: 4,
    specialMove: 'special_dash',
    signatureMove: 'special_proj',
    colors: {
      primary: '#b91c1c',
      secondary: '#262b33',
      accent: '#ef4444',
      skin: '#c99778',
      mask: '#64748b',
      energy: '#f87171',
    },
    spriteKey: 'enemy_ironjaw',
  },
  shade: {
    id: 'shade',
    nameKey: 'fighter.shade.name',
    titleKey: 'fighter.shade.title',
    quoteKey: 'fighter.shade.quote',
    maxHp: 115,
    speed: 365,
    powerMultiplier: 1.15,
    difficulty: 5,
    specialMove: 'special_shadow',
    signatureMove: 'special_proj',
    colors: {
      primary: '#6d28d9',
      secondary: '#0f101a',
      accent: '#c084fc',
      skin: '#8b7fa3',
      mask: '#181826',
      energy: '#a855f7',
    },
    spriteKey: 'enemy_shade',
  },
};

export const ENEMY_LIST: EnemyFighterId[] = [
  'scorch',
  'frostbite',
  'volt',
  'ironjaw',
  'shade',
];

export const WORLD_ENEMIES: WorldEnemyDef[] = [
  {
    id: 'scorch',
    zoneId: 'sunken_highway',
    tileX: 19,
    tileY: 22,
    patrolRadiusPx: 64,
    rewardCredits: 35,
    loot: [
      { itemId: 'scrap_metal', quantity: 2 },
      { itemId: 'bandage', quantity: 1 },
    ],
  },
  {
    id: 'frostbite',
    zoneId: 'whispering_pines',
    tileX: 17,
    tileY: 30,
    patrolRadiusPx: 68,
    rewardCredits: 45,
    loot: [
      { itemId: 'med_herb', quantity: 2 },
      { itemId: 'energy_tonic', quantity: 1 },
    ],
  },
  {
    id: 'volt',
    zoneId: 'rusted_foundry',
    tileX: 41,
    tileY: 15,
    patrolRadiusPx: 64,
    rewardCredits: 55,
    loot: [
      { itemId: 'battery_cell', quantity: 2 },
      { itemId: 'scrap_metal', quantity: 2 },
    ],
  },
  {
    id: 'ironjaw',
    zoneId: 'quarry_overlook',
    tileX: 44,
    tileY: 5,
    patrolRadiusPx: 60,
    rewardCredits: 65,
    loot: [
      { itemId: 'old_compass', quantity: 1 },
      { itemId: 'medkit', quantity: 1 },
    ],
  },
  {
    id: 'shade',
    zoneId: 'dead_signal_ridge',
    tileX: 43,
    tileY: 33,
    patrolRadiusPx: 68,
    rewardCredits: 75,
    loot: [
      { itemId: 'encrypted_drive', quantity: 1 },
      { itemId: 'energy_tonic', quantity: 1 },
    ],
  },
];

export function getFighterDef(id: FighterId): CombatFighterDef {
  if (id === 'alex') return ALEX_FIGHTER_DEF;
  return ENEMY_FIGHTERS[id];
}

export function getWorldEnemyDef(id: EnemyFighterId): WorldEnemyDef | undefined {
  return WORLD_ENEMIES.find((e) => e.id === id);
}
