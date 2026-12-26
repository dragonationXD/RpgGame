import type Phaser from 'phaser';
import type { LimbPart, PermanentLosses } from '../core/types';
import type { CombatUnit } from '../systems/CombatSystem';

export type BattleAnimState =
  | 'idle'
  | 'step_forward'
  | 'attack'
  | 'cast'
  | 'hit'
  | 'defend'
  | 'dead';

function hexToNum(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}

function drawLimb(
  g: Phaser.GameObjects.Graphics,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  color: number,
  outline = 0x070a10,
): void {
  g.lineStyle(width + 3, outline, 0.9);
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.strokePath();

  g.lineStyle(width, color, 1);
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.strokePath();
}

/**
 * Renders a side-view Final Fantasy RPG battle unit anchored at (x, y) (feet center).
 * Heroes face LEFT (-1) toward enemies; enemies face RIGHT (+1) toward heroes.
 */
export function drawBattleUnit(
  g: Phaser.GameObjects.Graphics,
  unit: CombatUnit,
  x: number,
  y: number,
  timeMs: number,
  animState: BattleAnimState,
  permanentLosses?: PermanentLosses,
  prostheticLimbs: LimbPart[] = [],
): void {
  const isHero = unit.side === 'hero';
  const facing = isHero ? -1 : 1;
  const dead = !unit.alive || animState === 'dead';
  const flashWhite = animState === 'hit';

  const primary = flashWhite ? 0xffffff : hexToNum(unit.colors.primary);
  const secondary = flashWhite ? 0xf8d7da : hexToNum(unit.colors.secondary);
  const accent = flashWhite ? 0xffffff : hexToNum(unit.colors.accent);
  const skin = flashWhite ? 0xffffff : hexToNum(unit.colors.skin);
  const mask = flashWhite ? 0xffffff : hexToNum(unit.colors.mask);
  const energy = hexToNum(unit.colors.energy);

  const isDrone =
    unit.id === 'frost_drone' ||
    unit.id === 'arc_turret' ||
    unit.id === 'signal_phantom';

  // Ground shadow
  const shadowW = unit.isBoss ? 86 : 62;
  g.fillStyle(0x000000, dead ? 0.25 : 0.42);
  g.fillEllipse(x, y + 4, shadowW, 16);

  if (dead) {
    // Fallen defeated silhouette
    g.fillStyle(secondary, 0.55);
    g.fillRoundedRect(x - 38, y - 16, 76, 18, 6);
    g.fillStyle(primary, 0.55);
    g.fillRoundedRect(x - 20, y - 18, 40, 14, 5);
    g.fillStyle(skin, 0.55);
    g.fillCircle(x + facing * 34, y - 10, 11);
    return;
  }

  const bob = Math.sin(timeMs * 0.005 + x * 0.02) * (isDrone ? 7 : 3);
  const drawX =
    x +
    (animState === 'step_forward' ? facing * 32 : 0) +
    (animState === 'attack' ? facing * 64 : 0) +
    (animState === 'hit' ? -facing * 12 : 0);
  const drawY = y + (isDrone ? -28 + bob : 0);

  // Hovering drone / turret / phantom silhouettes
  if (isDrone) {
    g.fillStyle(energy, 0.22);
    g.fillCircle(drawX, drawY - 40, 38 + Math.sin(timeMs * 0.01) * 4);
    if (unit.id === 'arc_turret') {
      // Tripod legs
      drawLimb(g, drawX - 24, y - 2, drawX, drawY - 12, 6, secondary);
      drawLimb(g, drawX + 24, y - 2, drawX, drawY - 12, 6, secondary);
      g.fillStyle(primary, 1);
      g.lineStyle(2.5, 0x070a10, 0.9);
      g.fillRoundedRect(drawX - 24, drawY - 46, 48, 34, 8);
      g.strokeRoundedRect(drawX - 24, drawY - 46, 48, 34, 8);
      // Barrel
      g.fillStyle(accent, 1);
      g.fillRect(drawX + 18, drawY - 34, 24, 10);
      g.fillStyle(energy, 1);
      g.fillCircle(drawX, drawY - 29, 8);
    } else {
      // Floating core drone / phantom
      g.fillStyle(secondary, 1);
      g.lineStyle(2.5, accent, 0.9);
      g.fillCircle(drawX, drawY - 40, 26);
      g.strokeCircle(drawX, drawY - 40, 26);
      g.fillStyle(energy, 1);
      g.fillCircle(drawX + facing * 8, drawY - 42, 8);
      g.lineStyle(3, accent, 0.7);
      g.beginPath();
      g.moveTo(drawX - 26, drawY - 58);
      g.lineTo(drawX, drawY - 72);
      g.lineTo(drawX + 26, drawY - 58);
      g.strokePath();
    }
    drawUnitOverlays(g, unit, drawX, drawY - 42, 46, timeMs);
    return;
  }

  // Humanoid RPG sprite scaling
  const scale = unit.isBoss ? 1.16 : 0.96;
  const isAlex = unit.id === 'alex' && isHero;
  const lostLeftLeg = isAlex && Boolean(permanentLosses?.lostLimbs.includes('left_leg'));
  const lostRightLeg = isAlex && Boolean(permanentLosses?.lostLimbs.includes('right_leg'));
  const lostLeftArm = isAlex && Boolean(permanentLosses?.lostLimbs.includes('left_arm'));
  const lostRightArm = isAlex && Boolean(permanentLosses?.lostLimbs.includes('right_arm'));
  const metalLeftLeg = isAlex && prostheticLimbs.includes('left_leg');
  const metalRightLeg = isAlex && prostheticLimbs.includes('right_leg');
  const metalLeftArm = isAlex && prostheticLimbs.includes('left_arm');
  const metalRightArm = isAlex && prostheticLimbs.includes('right_arm');
  const lostEye =
    isAlex &&
    Boolean(
      permanentLosses?.lostEyes.includes('left_eye') ||
        permanentLosses?.lostEyes.includes('right_eye'),
    );

  const steel = flashWhite ? 0xffffff : 0x94a3b8;
  const joint = 0x57d6be;

  const hipY = drawY - 46 * scale + bob * 0.5;
  const shoulderY = hipY - 38 * scale;
  const headY = shoulderY - 17 * scale;

  // Back leg
  const bLegColor = metalLeftLeg ? steel : secondary;
  drawLimb(
    g,
    drawX - facing * 6 * scale,
    hipY,
    drawX - facing * (lostLeftLeg ? 9 : 14) * scale,
    lostLeftLeg ? hipY + 18 * scale : drawY - 4,
    11 * scale,
    bLegColor,
  );
  if (metalLeftLeg) {
    g.fillStyle(joint, 1);
    g.fillCircle(drawX - facing * 10 * scale, (hipY + drawY) / 2, 4 * scale);
  }

  // Front leg
  const fLegColor = metalRightLeg ? steel : secondary;
  drawLimb(
    g,
    drawX + facing * 6 * scale,
    hipY,
    drawX + facing * (lostRightLeg ? 9 : 15) * scale,
    lostRightLeg ? hipY + 18 * scale : drawY - 4,
    11 * scale,
    fLegColor,
  );
  if (metalRightLeg) {
    g.fillStyle(joint, 1);
    g.fillCircle(drawX + facing * 11 * scale, (hipY + drawY) / 2, 4 * scale);
  }

  // Back arm
  drawLimb(
    g,
    drawX - facing * 8 * scale,
    shoulderY + 5,
    drawX - facing * (lostLeftArm ? 13 : 20) * scale,
    lostLeftArm ? shoulderY + 14 : shoulderY + 26 * scale,
    9 * scale,
    metalLeftArm ? steel : primary,
  );

  // Torso armor / coat
  g.fillStyle(secondary, 1);
  g.lineStyle(2.5, 0x070a10, 0.92);
  g.fillRoundedRect(drawX - 18 * scale, shoulderY, 36 * scale, 40 * scale, 7);
  g.strokeRoundedRect(drawX - 18 * scale, shoulderY, 36 * scale, 40 * scale, 7);

  // Colored sash / vest
  g.fillStyle(primary, 1);
  g.fillRoundedRect(drawX - 11 * scale, shoulderY + 2, 22 * scale, 32 * scale, 5);
  g.fillStyle(accent, 1);
  g.fillRect(drawX - 18 * scale, hipY - 6 * scale, 36 * scale, 7 * scale);

  // Head
  g.fillStyle(skin, 1);
  g.lineStyle(2.2, 0x070a10, 0.92);
  g.fillCircle(drawX, headY, 14 * scale);
  g.strokeCircle(drawX, headY, 14 * scale);

  // Distinctive headgear per hero/boss
  if (unit.id === 'alex' && isHero) {
    g.fillStyle(mask, 1);
    g.beginPath();
    g.arc(drawX, headY - 3, 15 * scale, Math.PI, Math.PI * 2);
    g.closePath();
    g.fillPath();
    g.strokePath();
    g.fillRect(drawX - 15 * scale, headY - 4, 30 * scale + facing * 6, 4);
  } else if (unit.id === 'elena' && isHero) {
    // Mechanic visor goggles
    g.fillStyle(0x3f2a1d, 1);
    g.beginPath();
    g.arc(drawX, headY - 3, 15 * scale, Math.PI * 0.9, Math.PI * 2.1);
    g.closePath();
    g.fillPath();
    g.fillStyle(mask, 1);
    g.fillRoundedRect(drawX + facing * 4 - 8, headY - 7, 16, 7, 3);
  } else if (unit.id === 'marcus' && isHero) {
    // Investigator cap + scanner visor
    g.fillStyle(secondary, 1);
    g.beginPath();
    g.arc(drawX, headY - 4, 15 * scale, Math.PI, Math.PI * 2);
    g.closePath();
    g.fillPath();
    g.fillStyle(accent, 1);
    g.fillRect(drawX + facing * 2 - 4, headY - 4, 11, 5);
  } else if (unit.id === 'volt') {
    g.fillStyle(primary, 1);
    g.beginPath();
    g.moveTo(drawX - 30 * scale, headY - 6);
    g.lineTo(drawX, headY - 28 * scale);
    g.lineTo(drawX + 30 * scale, headY - 6);
    g.closePath();
    g.fillPath();
    g.strokePath();
  } else {
    g.fillStyle(secondary, 1);
    g.beginPath();
    g.arc(drawX, headY - 3, 15 * scale, Math.PI * 0.85, Math.PI * 2.15);
    g.closePath();
    g.fillPath();
    g.fillStyle(mask, 1);
    g.fillRoundedRect(drawX - 10 * scale, headY + 1, 20 * scale, 11 * scale, 3);
  }

  // Eye / eyepatch
  if (lostEye) {
    g.fillStyle(0x0b0e14, 1);
    g.fillRect(drawX + facing * 4 - 3, headY - 4, 8, 6);
  } else {
    g.fillStyle(isHero ? 0x111827 : energy, 1);
    g.fillRect(drawX + facing * 5 - 2, headY - 3, 4, 4);
  }

  // Front arm + weapon pose
  const reachX =
    animState === 'attack'
      ? facing * 34 * scale
      : animState === 'cast'
        ? facing * 28 * scale
        : facing * 20 * scale;
  const reachY =
    animState === 'cast' ? shoulderY - 8 * scale : shoulderY + 16 * scale;

  drawLimb(
    g,
    drawX + facing * 8 * scale,
    shoulderY + 6,
    drawX + (lostRightArm ? facing * 12 * scale : reachX),
    lostRightArm ? shoulderY + 14 : reachY,
    9.5 * scale,
    metalRightArm ? steel : primary,
  );
  if (metalRightArm) {
    g.fillStyle(joint, 1);
    g.fillCircle(drawX + reachX * 0.55, (shoulderY + reachY) / 2, 4 * scale);
  }

  // Weapon silhouette for heroes
  if (!lostRightArm) {
    const handX = drawX + reachX;
    const handY = reachY;
    if (isHero && unit.id === 'alex') {
      // Heavy Breaker Crowbar
      g.lineStyle(5, 0xcbd5e1, 1);
      g.beginPath();
      g.moveTo(handX, handY + 12);
      g.lineTo(handX + facing * 12, handY - 36);
      g.strokePath();
      g.lineStyle(4, accent, 1);
      g.beginPath();
      g.moveTo(handX + facing * 12, handY - 36);
      g.lineTo(handX + facing * 22, handY - 28);
      g.strokePath();
    } else if (isHero && unit.id === 'elena') {
      // Elemental Wrench / Emitter
      g.lineStyle(5, 0xfbbf24, 1);
      g.beginPath();
      g.moveTo(handX, handY);
      g.lineTo(handX + facing * 26, handY - 12);
      g.strokePath();
      g.fillStyle(0x38bdf8, 0.9);
      g.fillCircle(handX + facing * 28, handY - 13, 6);
    } else if (isHero && unit.id === 'marcus') {
      // Precision Tactical Rifle
      g.fillStyle(0x334155, 1);
      g.fillRect(
        facing === -1 ? handX - 38 : handX,
        handY - 5,
        38,
        7,
      );
      g.fillStyle(0x60a5fa, 1);
      g.fillCircle(handX + facing * 38, handY - 2, 3.5);
    } else if (!isHero) {
      // Enemy energy glow fist
      g.fillStyle(energy, 0.55);
      g.fillCircle(handX, handY, 10 * scale);
    }
  }

  // Casting aura
  if (animState === 'cast') {
    g.lineStyle(3, energy, 0.85);
    g.strokeCircle(drawX, shoulderY + 12, 48 + Math.sin(timeMs * 0.03) * 8);
  }

  drawUnitOverlays(g, unit, drawX, shoulderY + 12, 54 * scale, timeMs);
}

function drawUnitOverlays(
  g: Phaser.GameObjects.Graphics,
  unit: CombatUnit,
  cx: number,
  cy: number,
  radius: number,
  timeMs: number,
): void {
  // Defend shield dome
  if (unit.statuses.defending) {
    g.fillStyle(0x38bdf8, 0.16);
    g.lineStyle(3, 0x7dd3fc, 0.88);
    g.fillCircle(cx, cy, radius);
    g.strokeCircle(cx, cy, radius);
  }

  // Frozen crystalline ice block
  if (unit.statuses.frozen) {
    g.fillStyle(0x67e8f9, 0.45);
    g.lineStyle(3, 0xe0f2fe, 0.95);
    g.fillRoundedRect(cx - radius * 0.72, cy - radius * 0.95, radius * 1.44, radius * 1.9, 8);
    g.strokeRoundedRect(cx - radius * 0.72, cy - radius * 0.95, radius * 1.44, radius * 1.9, 8);
  }

  // Burn flame motes
  if (unit.statuses.burn) {
    for (let i = 0; i < 3; i += 1) {
      const ang = timeMs * 0.008 + i * 2.1;
      g.fillStyle(0xf97316, 0.85);
      g.fillCircle(cx + Math.cos(ang) * 26, cy - 18 + Math.sin(ang * 2) * 14, 5);
    }
  }

  // Armor Break cracked diamond marker
  if (unit.statuses.armor_break) {
    g.lineStyle(2.5, 0xf87171, 0.9);
    g.beginPath();
    g.moveTo(cx - 12, cy - radius - 8);
    g.lineTo(cx, cy - radius - 18);
    g.lineTo(cx + 12, cy - radius - 8);
    g.strokePath();
  }
}
