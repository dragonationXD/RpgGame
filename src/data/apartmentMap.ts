import { APARTMENT_NPCS } from './npcs';
import { TILE_SIZE } from './worldMap';

export const APT_WIDTH = 26;
export const APT_HEIGHT = 18;
export const APT_WIDTH_PX = APT_WIDTH * TILE_SIZE;
export const APT_HEIGHT_PX = APT_HEIGHT * TILE_SIZE;

export const APT_SPAWN_TILE = { x: 13, y: 12 };
export const APT_RETURN_TILE = { x: 13, y: 14 };
export const APT_CLINIC_DOOR_TILE = { x: 13, y: 16 };

export type AptTileType = 'apt_wall' | 'apt_wood' | 'apt_rug' | 'apt_tile';

export function isAptSolidTile(tile: AptTileType): boolean {
  return tile === 'apt_wall';
}

export function buildApartmentTileGrid(): AptTileType[][] {
  const grid: AptTileType[][] = Array.from({ length: APT_HEIGHT }, () =>
    Array.from({ length: APT_WIDTH }, () => 'apt_wood' as AptTileType),
  );

  const fillRect = (x0: number, y0: number, x1: number, y1: number, type: AptTileType) => {
    for (let y = Math.max(0, y0); y <= Math.min(APT_HEIGHT - 1, y1); y += 1) {
      for (let x = Math.max(0, x0); x <= Math.min(APT_WIDTH - 1, x1); x += 1) {
        grid[y][x] = type;
      }
    }
  };

  // Perimeter apartment walls
  fillRect(0, 0, APT_WIDTH - 1, 0, 'apt_wall');
  fillRect(0, APT_HEIGHT - 1, APT_WIDTH - 1, APT_HEIGHT - 1, 'apt_wall');
  fillRect(0, 0, 0, APT_HEIGHT - 1, 'apt_wall');
  fillRect(APT_WIDTH - 1, 0, APT_WIDTH - 1, APT_HEIGHT - 1, 'apt_wall');

  // Room floors
  // Top-center Living & Briefing Room rug
  fillRect(10, 3, 15, 8, 'apt_rug');
  // Top-right Kitchen & Supply Pantry tile
  fillRect(17, 1, 24, 8, 'apt_tile');
  // Bottom-center Entrance Foyer tile
  fillRect(10, 12, 15, 16, 'apt_tile');

  // Interior partition walls with wide (3-tile) doorways
  // Left column vertical divider (x = 9)
  fillRect(9, 1, 9, 16, 'apt_wall');
  fillRect(9, 4, 9, 6, 'apt_wood'); // Door to Workshop
  fillRect(9, 11, 9, 13, 'apt_wood'); // Door to Bunk Room

  // Right column vertical divider (x = 16)
  fillRect(16, 1, 16, 16, 'apt_wall');
  fillRect(16, 4, 16, 6, 'apt_tile'); // Door to Kitchen & Pantry
  fillRect(16, 11, 16, 13, 'apt_wood'); // Door to Radio & Intel Study

  // Horizontal divider between Workshop & Bunks (y = 8)
  fillRect(1, 8, 8, 8, 'apt_wall');
  fillRect(3, 8, 5, 8, 'apt_wood');

  // Horizontal divider between Kitchen & Intel Study (y = 8)
  fillRect(17, 8, 24, 8, 'apt_wall');
  fillRect(19, 8, 21, 8, 'apt_tile');

  // Guarantee critical tiles remain walkable
  const forceOpen = (x: number, y: number, fallback: AptTileType = 'apt_wood') => {
    if (y > 0 && y < APT_HEIGHT - 1 && x > 0 && x < APT_WIDTH - 1 && grid[y][x] === 'apt_wall') {
      grid[y][x] = fallback;
    }
  };

  forceOpen(APT_SPAWN_TILE.x, APT_SPAWN_TILE.y, 'apt_tile');
  forceOpen(APT_RETURN_TILE.x, APT_RETURN_TILE.y, 'apt_tile');
  forceOpen(APT_CLINIC_DOOR_TILE.x, APT_CLINIC_DOOR_TILE.y, 'apt_tile');
  for (const npc of APARTMENT_NPCS) {
    if (npc.aptTileX !== undefined && npc.aptTileY !== undefined) {
      forceOpen(npc.aptTileX, npc.aptTileY);
    }
  }

  return grid;
}
