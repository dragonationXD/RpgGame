import type {
  AllergenPatchDef,
  ClueNodeDef,
  HazardDef,
  ObstacleDef,
  WorldPickupDef,
  ZoneDef,
  ZoneId,
} from '../core/types';
import { MISSING_PERSONS } from './missingPersons';
import { WORLD_ENEMIES } from './enemies';
import { FIELD_MISSION_NPCS } from './npcs';

export const MAP_WIDTH = 60;
export const MAP_HEIGHT = 45;
export const TILE_SIZE = 48;
export const WORLD_WIDTH_PX = MAP_WIDTH * TILE_SIZE;
export const WORLD_HEIGHT_PX = MAP_HEIGHT * TILE_SIZE;

export const PLAYER_SPAWN_TILE = { x: 29, y: 22 };
export const SQUAD_VAN_TILE = { x: 29, y: 20 };

/** Tile texture codes stored in the deterministic map grid. */
export type TileType =
  | 'grass'
  | 'camp'
  | 'road'
  | 'foundry'
  | 'rock'
  | 'wall'
  | 'tree'
  | 'water';

export const ZONES: ZoneDef[] = [
  {
    id: 'base_camp',
    nameKey: 'zone.base_camp',
    minTileX: 22,
    minTileY: 17,
    maxTileX: 36,
    maxTileY: 28,
    mapColor: '#3f5a4a',
  },
  {
    id: 'sunken_highway',
    nameKey: 'zone.sunken_highway',
    minTileX: 1,
    minTileY: 1,
    maxTileX: 21,
    maxTileY: 19,
    mapColor: '#4a4f57',
  },
  {
    id: 'quarry_overlook',
    nameKey: 'zone.quarry_overlook',
    minTileX: 37,
    minTileY: 1,
    maxTileX: 58,
    maxTileY: 8,
    mapColor: '#665b4e',
  },
  {
    id: 'rusted_foundry',
    nameKey: 'zone.rusted_foundry',
    minTileX: 37,
    minTileY: 9,
    maxTileX: 58,
    maxTileY: 22,
    mapColor: '#5d473e',
  },
  {
    id: 'whispering_pines',
    nameKey: 'zone.whispering_pines',
    minTileX: 1,
    minTileY: 25,
    maxTileX: 22,
    maxTileY: 43,
    mapColor: '#2d4e39',
  },
  {
    id: 'dead_signal_ridge',
    nameKey: 'zone.dead_signal_ridge',
    minTileX: 37,
    minTileY: 27,
    maxTileX: 58,
    maxTileY: 43,
    mapColor: '#4f4a5c',
  },
];

export const WORLD_OBSTACLES: ObstacleDef[] = [
  {
    id: 'obs_hw_rubble_1',
    kind: 'rubble',
    tileX: 14,
    tileY: 12,
    nameKey: 'obstacle.rubble',
    baseStaminaCost: 22,
    baseInjuryChance: 0.28,
    minToolTier: 1,
    loot: [
      { itemId: 'scrap_metal', quantity: 2 },
      { itemId: 'battery_cell', quantity: 1 },
    ],
  },
  {
    id: 'obs_hw_rubble_2',
    kind: 'rubble',
    tileX: 10,
    tileY: 10,
    nameKey: 'obstacle.rubble',
    baseStaminaCost: 18,
    baseInjuryChance: 0.22,
    minToolTier: 1,
    loot: [{ itemId: 'scrap_metal', quantity: 1 }],
  },
  {
    id: 'obs_pine_log_1',
    kind: 'log',
    tileX: 15,
    tileY: 32,
    nameKey: 'obstacle.log',
    baseStaminaCost: 20,
    baseInjuryChance: 0.24,
    minToolTier: 1,
    loot: [
      { itemId: 'timber_plank', quantity: 2 },
      { itemId: 'med_herb', quantity: 1 },
    ],
  },
  {
    id: 'obs_pine_log_2',
    kind: 'log',
    tileX: 12,
    tileY: 35,
    nameKey: 'obstacle.log',
    baseStaminaCost: 18,
    baseInjuryChance: 0.2,
    minToolTier: 1,
    loot: [{ itemId: 'timber_plank', quantity: 1 }],
  },
  {
    id: 'obs_foundry_gate',
    kind: 'gate',
    tileX: 44,
    tileY: 15,
    nameKey: 'obstacle.gate',
    baseStaminaCost: 26,
    baseInjuryChance: 0.34,
    minToolTier: 1,
    loot: [
      { itemId: 'scrap_metal', quantity: 2 },
      { itemId: 'battery_cell', quantity: 1 },
    ],
  },
  {
    id: 'obs_foundry_rubble',
    kind: 'rubble',
    tileX: 46,
    tileY: 11,
    nameKey: 'obstacle.rubble',
    baseStaminaCost: 22,
    baseInjuryChance: 0.26,
    minToolTier: 1,
    loot: [{ itemId: 'scrap_metal', quantity: 2 }],
  },
  {
    id: 'obs_ridge_boulder_1',
    kind: 'boulder',
    tileX: 45,
    tileY: 33,
    nameKey: 'obstacle.boulder',
    baseStaminaCost: 28,
    baseInjuryChance: 0.32,
    minToolTier: 1,
    loot: [
      { itemId: 'scrap_metal', quantity: 1 },
      { itemId: 'old_compass', quantity: 1 },
    ],
  },
  {
    id: 'obs_quarry_boulder',
    kind: 'boulder',
    tileX: 48,
    tileY: 5,
    nameKey: 'obstacle.boulder',
    baseStaminaCost: 30,
    baseInjuryChance: 0.35,
    minToolTier: 2,
    loot: [
      { itemId: 'battery_cell', quantity: 1 },
      { itemId: 'encrypted_drive', quantity: 1 },
    ],
  },
];

export const WORLD_HAZARDS: HazardDef[] = [
  {
    id: 'haz_foundry_steam_1',
    kind: 'steam',
    tileX: 45,
    tileY: 13,
    damage: 14,
    injuryType: 'burn',
    intervalMs: 2800,
    phaseOffsetMs: 0,
  },
  {
    id: 'haz_foundry_steam_2',
    kind: 'steam',
    tileX: 49,
    tileY: 16,
    damage: 14,
    injuryType: 'burn',
    intervalMs: 3200,
    phaseOffsetMs: 1100,
  },
  {
    id: 'haz_hw_spark',
    kind: 'spark',
    tileX: 11,
    tileY: 13,
    damage: 12,
    injuryType: 'shrapnel',
    intervalMs: 2600,
    phaseOffsetMs: 500,
  },
  {
    id: 'haz_ridge_spark',
    kind: 'spark',
    tileX: 47,
    tileY: 35,
    damage: 12,
    injuryType: 'laceration',
    intervalMs: 3000,
    phaseOffsetMs: 900,
  },
];

export const WORLD_ALLERGEN_PATCHES: AllergenPatchDef[] = [
  // Accessible near Base Camp outskirts so players can test allergic reactions immediately
  { id: 'alg_camp_pollen', allergenId: 'pine_pollen', tileX: 23, tileY: 23 },
  { id: 'alg_camp_latex', allergenId: 'latex', tileX: 35, tileY: 19 },
  { id: 'alg_camp_rust', allergenId: 'rust_dust', tileX: 33, tileY: 27 },
  { id: 'alg_camp_sawdust', allergenId: 'sawdust_resin', tileX: 25, tileY: 19 },
  { id: 'alg_camp_mold', allergenId: 'mold_mildew', tileX: 35, tileY: 24 },

  // Sunken Highway (NW)
  { id: 'alg_hw_rust', allergenId: 'rust_dust', tileX: 17, tileY: 13 },
  { id: 'alg_hw_fumes', allergenId: 'chemical_fumes', tileX: 9, tileY: 11 },
  { id: 'alg_hw_mold', allergenId: 'mold_mildew', tileX: 13, tileY: 14 },
  { id: 'alg_hw_cocoa', allergenId: 'cocoa_allergy', tileX: 17, tileY: 9 },

  // Rusted Foundry (NE)
  { id: 'alg_fd_fumes', allergenId: 'chemical_fumes', tileX: 42, tileY: 14 },
  { id: 'alg_fd_rust', allergenId: 'rust_dust', tileX: 50, tileY: 14 },
  { id: 'alg_fd_nickel', allergenId: 'nickel_alloy', tileX: 47, tileY: 17 },
  { id: 'alg_fd_caffeine', allergenId: 'caffeine_sensitivity', tileX: 52, tileY: 16 },

  // Whispering Pines (SW)
  { id: 'alg_wp_pollen', allergenId: 'pine_pollen', tileX: 16, tileY: 33 },
  { id: 'alg_wp_spores', allergenId: 'toxic_spores', tileX: 9, tileY: 32 },
  { id: 'alg_wp_sawdust', allergenId: 'sawdust_resin', tileX: 13, tileY: 30 },
  { id: 'alg_wp_wasp', allergenId: 'wasp_venom', tileX: 10, tileY: 38 },

  // Dead Signal Ridge (SE)
  { id: 'alg_ds_spores', allergenId: 'toxic_spores', tileX: 44, tileY: 34 },
  { id: 'alg_ds_latex', allergenId: 'latex', tileX: 51, tileY: 33 },
  { id: 'alg_ds_mold', allergenId: 'mold_mildew', tileX: 48, tileY: 37 },
  { id: 'alg_ds_dye', allergenId: 'food_dye', tileX: 41, tileY: 36 },

  // Quarry Overlook (N-NE)
  { id: 'alg_qo_nickel', allergenId: 'nickel_alloy', tileX: 46, tileY: 4 },
  { id: 'alg_qo_wasp', allergenId: 'wasp_venom', tileX: 52, tileY: 5 },
];

export const WORLD_PICKUPS: WorldPickupDef[] = [
  // Near Base Camp outskirts (immediate F pickup discovery!)
  { id: 'pk_camp_1', itemId: 'scrap_metal', quantity: 2, tileX: 23, tileY: 19, spriteKey: 'pickup_scrap' },
  { id: 'pk_camp_2', itemId: 'ration_bar', quantity: 1, tileX: 35, tileY: 22, spriteKey: 'pickup_med' },
  { id: 'pk_camp_3', itemId: 'bandage', quantity: 1, tileX: 27, tileY: 27, spriteKey: 'pickup_med' },
  { id: 'pk_camp_4', itemId: 'med_herb', quantity: 2, tileX: 21, tileY: 23, spriteKey: 'pickup_generic' },
  { id: 'pk_camp_sweet', itemId: 'sweet_candy', quantity: 2, tileX: 28, tileY: 24, spriteKey: 'pickup_generic' },

  // Sunken Highway (NW)
  { id: 'pk_hw_1', itemId: 'scrap_metal', quantity: 2, tileX: 19, tileY: 15, spriteKey: 'pickup_scrap' },
  { id: 'pk_hw_2', itemId: 'battery_cell', quantity: 1, tileX: 12, tileY: 8, spriteKey: 'pickup_scrap' },
  { id: 'pk_hw_3', itemId: 'silver_watch', quantity: 1, tileX: 6, tileY: 12, spriteKey: 'pickup_relic' },
  { id: 'pk_hw_4', itemId: 'energy_tonic', quantity: 1, tileX: 16, tileY: 6, spriteKey: 'pickup_med' },
  { id: 'pk_hw_sweet', itemId: 'chocolate_bar', quantity: 1, tileX: 15, tileY: 11, spriteKey: 'pickup_generic' },

  // Rusted Foundry (NE)
  { id: 'pk_fd_1', itemId: 'scrap_metal', quantity: 3, tileX: 39, tileY: 15, spriteKey: 'pickup_scrap' },
  { id: 'pk_fd_2', itemId: 'battery_cell', quantity: 2, tileX: 52, tileY: 12, spriteKey: 'pickup_scrap' },
  { id: 'pk_fd_3', itemId: 'encrypted_drive', quantity: 1, tileX: 54, tileY: 18, spriteKey: 'pickup_relic' },
  { id: 'pk_fd_4', itemId: 'medkit', quantity: 1, tileX: 42, tileY: 19, spriteKey: 'pickup_med' },

  // Whispering Pines (SW)
  { id: 'pk_wp_1', itemId: 'timber_plank', quantity: 2, tileX: 19, tileY: 29, spriteKey: 'pickup_generic' },
  { id: 'pk_wp_2', itemId: 'med_herb', quantity: 3, tileX: 11, tileY: 29, spriteKey: 'pickup_generic' },
  { id: 'pk_wp_3', itemId: 'old_compass', quantity: 1, tileX: 6, tileY: 39, spriteKey: 'pickup_relic' },
  { id: 'pk_wp_4', itemId: 'ration_bar', quantity: 2, tileX: 14, tileY: 39, spriteKey: 'pickup_med' },
  { id: 'pk_wp_sweet', itemId: 'energy_soda', quantity: 1, tileX: 18, tileY: 33, spriteKey: 'pickup_generic' },

  // Dead Signal Ridge (SE)
  { id: 'pk_ds_1', itemId: 'scrap_metal', quantity: 2, tileX: 39, tileY: 31, spriteKey: 'pickup_scrap' },
  { id: 'pk_ds_2', itemId: 'battery_cell', quantity: 1, tileX: 53, tileY: 31, spriteKey: 'pickup_scrap' },
  { id: 'pk_ds_3', itemId: 'silver_watch', quantity: 1, tileX: 43, tileY: 39, spriteKey: 'pickup_relic' },
  { id: 'pk_ds_4', itemId: 'energy_tonic', quantity: 1, tileX: 54, tileY: 40, spriteKey: 'pickup_med' },

  // Quarry Overlook (N-NE)
  { id: 'pk_qo_1', itemId: 'old_compass', quantity: 1, tileX: 41, tileY: 4, spriteKey: 'pickup_relic' },
  { id: 'pk_qo_2', itemId: 'medkit', quantity: 1, tileX: 55, tileY: 5, spriteKey: 'pickup_med' },
];

export const CLUE_NODES: ClueNodeDef[] = MISSING_PERSONS.map((p) => ({
  id: `clue_${p.id}`,
  personId: p.id,
  tileX: p.clueTileX,
  tileY: p.clueTileY,
  itemId: p.clueItemId,
}));

export function tileToWorldCenter(tileX: number, tileY: number): { x: number; y: number } {
  return {
    x: tileX * TILE_SIZE + TILE_SIZE / 2,
    y: tileY * TILE_SIZE + TILE_SIZE / 2,
  };
}

export function worldToTile(worldX: number, worldY: number): { tileX: number; tileY: number } {
  return {
    tileX: Math.max(0, Math.min(MAP_WIDTH - 1, Math.floor(worldX / TILE_SIZE))),
    tileY: Math.max(0, Math.min(MAP_HEIGHT - 1, Math.floor(worldY / TILE_SIZE))),
  };
}

export function getZoneAtTile(tileX: number, tileY: number): ZoneId {
  for (const zone of ZONES) {
    if (
      tileX >= zone.minTileX &&
      tileX <= zone.maxTileX &&
      tileY >= zone.minTileY &&
      tileY <= zone.maxTileY
    ) {
      return zone.id;
    }
  }
  return 'base_camp';
}

export function isSolidTile(tile: TileType): boolean {
  return tile === 'wall' || tile === 'tree' || tile === 'water';
}

export function buildWorldTileGrid(): TileType[][] {
  const grid: TileType[][] = Array.from({ length: MAP_HEIGHT }, () =>
    Array.from({ length: MAP_WIDTH }, () => 'grass' as TileType),
  );

  const fillRect = (x0: number, y0: number, x1: number, y1: number, type: TileType) => {
    for (let y = Math.max(0, y0); y <= Math.min(MAP_HEIGHT - 1, y1); y += 1) {
      for (let x = Math.max(0, x0); x <= Math.min(MAP_WIDTH - 1, x1); x += 1) {
        grid[y][x] = type;
      }
    }
  };

  // Perimeter border
  fillRect(0, 0, MAP_WIDTH - 1, 0, 'wall');
  fillRect(0, MAP_HEIGHT - 1, MAP_WIDTH - 1, MAP_HEIGHT - 1, 'wall');
  fillRect(0, 0, 0, MAP_HEIGHT - 1, 'wall');
  fillRect(MAP_WIDTH - 1, 0, MAP_WIDTH - 1, MAP_HEIGHT - 1, 'wall');

  // Zone terrain bases
  fillRect(22, 17, 36, 28, 'camp');
  fillRect(2, 2, 21, 18, 'road');
  fillRect(38, 10, 57, 21, 'foundry');
  fillRect(38, 28, 57, 42, 'rock');
  fillRect(38, 2, 57, 8, 'rock');

  // Roads radiating out from Base Camp
  fillRect(28, 10, 30, 17, 'road');
  fillRect(28, 28, 30, 35, 'road');
  fillRect(14, 21, 22, 23, 'road');
  fillRect(36, 21, 41, 23, 'road');
  fillRect(18, 14, 28, 17, 'road');
  fillRect(31, 14, 42, 16, 'road');
  fillRect(15, 28, 28, 32, 'road');
  fillRect(31, 28, 43, 33, 'road');
  fillRect(41, 6, 45, 11, 'rock');

  // Sunken Highway broken walls
  fillRect(3, 5, 18, 5, 'wall');
  fillRect(3, 15, 12, 15, 'wall');
  grid[5][8] = 'road';
  grid[5][14] = 'road';
  grid[15][6] = 'road';

  // Rusted Foundry perimeter ruins
  fillRect(40, 10, 55, 10, 'wall');
  fillRect(40, 20, 55, 20, 'wall');
  fillRect(44, 10, 44, 14, 'wall');
  fillRect(44, 16, 44, 20, 'wall');
  grid[10][44] = 'foundry';
  grid[10][45] = 'foundry';
  grid[10][46] = 'foundry';
  grid[20][41] = 'foundry';
  grid[20][42] = 'foundry';

  // Whispering Pines trees (preserving clear trail to Lucas at 10,36)
  const treeSpots: Array<[number, number]> = [
    [3, 27], [4, 27], [6, 28], [8, 27], [13, 27], [16, 28],
    [3, 32], [5, 34], [7, 38], [4, 40], [9, 41], [13, 41],
    [18, 36], [20, 38], [19, 41], [21, 33], [16, 36],
  ];
  for (const [tx, ty] of treeSpots) {
    grid[ty][tx] = 'tree';
  }

  // Small water pond west of camp
  fillRect(4, 20, 8, 23, 'water');

  // Dead Signal Ridge rocks & relay walls
  fillRect(42, 30, 44, 30, 'wall');
  fillRect(50, 30, 54, 30, 'wall');
  fillRect(52, 35, 53, 35, 'wall');

  // Decorative camp corner walls/barricades
  fillRect(22, 17, 24, 17, 'wall');
  fillRect(34, 17, 36, 17, 'wall');
  fillRect(22, 28, 24, 28, 'wall');
  fillRect(34, 28, 36, 28, 'wall');

  // Quarry ridge narrows
  fillRect(38, 8, 42, 8, 'wall');
  fillRect(46, 8, 57, 8, 'wall');

  // Guarantee critical tiles (spawn, NPCs, pickups, clues, obstacles, persons) are walkable
  const forceWalkable = (x: number, y: number) => {
    if (y > 0 && y < MAP_HEIGHT - 1 && x > 0 && x < MAP_WIDTH - 1) {
      if (isSolidTile(grid[y][x])) {
        grid[y][x] = x >= 22 && x <= 36 && y >= 17 && y <= 28 ? 'camp' : 'road';
      }
    }
  };

  forceWalkable(PLAYER_SPAWN_TILE.x, PLAYER_SPAWN_TILE.y);
  forceWalkable(SQUAD_VAN_TILE.x, SQUAD_VAN_TILE.y);
  for (const npc of FIELD_MISSION_NPCS) forceWalkable(npc.tileX, npc.tileY);
  for (const obs of WORLD_OBSTACLES) forceWalkable(obs.tileX, obs.tileY);
  for (const pk of WORLD_PICKUPS) forceWalkable(pk.tileX, pk.tileY);
  for (const clue of CLUE_NODES) forceWalkable(clue.tileX, clue.tileY);
  for (const person of MISSING_PERSONS) forceWalkable(person.tileX, person.tileY);
  for (const patch of WORLD_ALLERGEN_PATCHES) forceWalkable(patch.tileX, patch.tileY);
  for (const enemy of WORLD_ENEMIES) forceWalkable(enemy.tileX, enemy.tileY);

  return grid;
}

/** Coordinates where rescued survivors appear safely inside Base Camp. */
export const RESCUED_CAMP_SLOTS: Array<{ tileX: number; tileY: number }> = [
  { tileX: 28, tileY: 19 },
  { tileX: 30, tileY: 19 },
  { tileX: 27, tileY: 22 },
  { tileX: 31, tileY: 22 },
  { tileX: 29, tileY: 27 },
];
