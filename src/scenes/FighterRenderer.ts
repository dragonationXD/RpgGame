import type Phaser from 'phaser';
import type { CombatFighterDef, LimbPart, PermanentLosses } from '../core/types';
import { ARENA_FLOOR_Y, type FighterState } from '../systems/CombatSystem';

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
  outline = 0x090c12,
): void {
  g.lineStyle(width + 4, outline, 0.92);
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

function drawStump(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  radius: number,
): void {
  g.fillStyle(0xeef4f8, 1);
  g.lineStyle(2, 0x1b2430, 0.9);
  g.fillCircle(x, y, radius);
  g.strokeCircle(x, y, radius);
  g.fillStyle(0xd96b6b, 0.4);
  g.fillCircle(x, y, radius * 0.45);
}

/**
 * Renders an articulated ~165px Mortal Kombat-style martial artist anchored at
 * (fighter.x, fighter.y) with feet at y = 0 relative to fighter.y.
 */
export function drawFighter(
  g: Phaser.GameObjects.Graphics,
  fighter: FighterState,
  def: CombatFighterDef,
  timeMs: number,
  permanentLosses?: PermanentLosses,
  prostheticLimbs: LimbPart[] = [],
): void {
  const f = fighter.facing;
  const cx = fighter.x;
  const cy = fighter.y;
  const flashWhite = fighter.lastHitFlashMs > 0;

  const primary = flashWhite ? 0xffffff : hexToNum(def.colors.primary);
  const secondary = flashWhite ? 0xf8d7da : hexToNum(def.colors.secondary);
  const accent = flashWhite ? 0xffffff : hexToNum(def.colors.accent);
  const skin = flashWhite ? 0xffffff : hexToNum(def.colors.skin);
  const mask = flashWhite ? 0xffffff : hexToNum(def.colors.mask);
  const energy = hexToNum(def.colors.energy);

  const lostLeftLeg =
    def.id === 'alex' && Boolean(permanentLosses?.lostLimbs.includes('left_leg'));
  const lostRightLeg =
    def.id === 'alex' && Boolean(permanentLosses?.lostLimbs.includes('right_leg'));
  const lostLeftArm =
    def.id === 'alex' && Boolean(permanentLosses?.lostLimbs.includes('left_arm'));
  const lostRightArm =
    def.id === 'alex' && Boolean(permanentLosses?.lostLimbs.includes('right_arm'));
  const lostEye =
    def.id === 'alex' &&
    Boolean(
      permanentLosses?.lostEyes.includes('left_eye') ||
        permanentLosses?.lostEyes.includes('right_eye'),
    );
  const metalLeftLeg = def.id === 'alex' && prostheticLimbs.includes('left_leg');
  const metalRightLeg = def.id === 'alex' && prostheticLimbs.includes('right_leg');
  const metalLeftArm = def.id === 'alex' && prostheticLimbs.includes('left_arm');
  const metalRightArm = def.id === 'alex' && prostheticLimbs.includes('right_arm');
  const steelColor = flashWhite ? 0xffffff : 0x94a3b8;
  const steelJoint = 0x57d6be;

  // Dynamic floor shadow shrinking with jump height
  const heightAboveFloor = Math.max(0, ARENA_FLOOR_Y - cy);
  const shadowScale = Math.max(0.45, 1 - heightAboveFloor / 420);
  g.fillStyle(0x000000, 0.42 * shadowScale);
  g.fillEllipse(cx, ARENA_FLOOR_Y + 4, 92 * shadowScale, 20 * shadowScale);

  // Horizontal knocked-down / defeated pose
  if (fighter.state === 'knockdown' && fighter.y >= ARENA_FLOOR_Y - 12 || fighter.state === 'defeated') {
    const bodyY = cy - 18;
    const headX = cx - f * 58;
    const feetX = cx + f * 62;
    drawLimb(g, cx, bodyY, feetX, bodyY + 4, 16, secondary);
    drawLimb(g, cx - f * 32, bodyY, cx + f * 18, bodyY - 2, 26, secondary);
    drawLimb(g, cx - f * 26, bodyY - 2, cx + f * 10, bodyY - 2, 18, primary);
    g.fillStyle(skin, 1);
    g.fillCircle(headX, bodyY - 6, 17);
    g.fillStyle(mask, 1);
    g.fillRect(headX - 15, bodyY - 10, 30, 10);
    // Faint defeated dust line
    g.lineStyle(2, 0x94a3b8, 0.28);
    g.beginPath();
    g.moveTo(cx - 72, ARENA_FLOOR_Y);
    g.lineTo(cx + 72, ARENA_FLOOR_Y);
    g.strokePath();
    return;
  }

  // Dash / shadow rush horizontal afterimage aura
  if (
    fighter.state === 'attack' &&
    (fighter.activeMove === 'special_dash' || fighter.activeMove === 'special_shadow')
  ) {
    for (let i = 1; i <= 3; i += 1) {
      const gx = cx - f * i * 30;
      g.fillStyle(energy, 0.18 / i);
      g.fillRoundedRect(gx - 26, cy - 132, 52, 108, 18);
    }
  }

  // Base pose metrics relative to feet (cx, cy)
  let hipY = -74;
  let torsoLeanX = f * 4;
  let torsoHeight = 52;
  let bob = 0;

  let bFootX = -f * 24;
  let bFootY = -6;
  let fFootX = f * 26;
  let fFootY = -6;
  let bKneeX = -f * 10;
  let bKneeY = -38;
  let fKneeX = f * 20;
  let fKneeY = -40;

  let bHandX = -f * 16;
  let bHandY = -104;
  let fHandX = f * 30;
  let fHandY = -108;
  let bElbowX = -f * 22;
  let bElbowY = -88;
  let fElbowX = f * 18;
  let fElbowY = -88;

  const t = timeMs * 0.009;
  const move = fighter.activeMove;

  switch (fighter.state) {
    case 'idle': {
      bob = Math.sin(t) * 4;
      hipY = -74 + bob;
      bHandY = -104 + Math.sin(t + 1) * 5;
      fHandY = -110 + Math.cos(t) * 5;
      break;
    }
    case 'walk': {
      const stride = Math.sin(t * 2.1);
      bob = Math.abs(stride) * -5;
      hipY = -74 + bob;
      bFootX = -f * 22 + stride * f * 22;
      fFootX = f * 22 - stride * f * 22;
      bKneeX = bFootX * 0.5 + f * 6;
      fKneeX = fFootX * 0.5 + f * 8;
      fHandX = f * 28 - stride * f * 10;
      bHandX = -f * 16 + stride * f * 10;
      break;
    }
    case 'crouch':
    case 'crouch_block': {
      hipY = -46;
      torsoHeight = 44;
      torsoLeanX = f * 12;
      bFootX = -f * 22;
      fFootX = f * 26;
      bKneeX = -f * 4;
      bKneeY = -34;
      fKneeX = f * 30;
      fKneeY = -36;
      if (fighter.state === 'crouch_block') {
        fHandX = f * 24;
        fHandY = -98;
        bHandX = f * 14;
        bHandY = -88;
        fElbowX = f * 22;
        fElbowY = -72;
        bElbowX = f * 6;
        bElbowY = -72;
      } else {
        fHandX = f * 28;
        fHandY = -74;
        bHandX = -f * 10;
        bHandY = -70;
      }
      break;
    }
    case 'block': {
      hipY = -72;
      torsoLeanX = -f * 6;
      fHandX = f * 22;
      fHandY = -132;
      bHandX = f * 10;
      bHandY = -124;
      fElbowX = f * 22;
      fElbowY = -104;
      bElbowX = f * 4;
      bElbowY = -104;
      break;
    }
    case 'jump': {
      hipY = -80;
      bKneeX = -f * 12;
      bKneeY = -52;
      bFootX = -f * 26;
      bFootY = -28;
      fKneeX = f * 26;
      fKneeY = -58;
      fFootX = f * 14;
      fFootY = -28;
      fHandX = f * 28;
      fHandY = -126;
      bHandX = -f * 24;
      bHandY = -114;
      break;
    }
    case 'hitstun': {
      hipY = -72;
      torsoLeanX = -f * 22;
      fHandX = -f * 12;
      fHandY = -122;
      bHandX = -f * 36;
      bHandY = -110;
      break;
    }
    case 'blockstun': {
      hipY = -70;
      torsoLeanX = -f * 14;
      fHandX = f * 16;
      fHandY = -126;
      bHandX = f * 6;
      bHandY = -118;
      break;
    }
    case 'dizzy': {
      const sway = Math.sin(timeMs * 0.0065) * 14;
      hipY = -66;
      torsoLeanX = sway + f * 6;
      fHandX = f * 18 + sway;
      fHandY = -74;
      bHandX = -f * 18 + sway;
      bHandY = -70;
      break;
    }
    case 'victory': {
      hipY = -76;
      torsoLeanX = -f * 2;
      fHandX = f * 18;
      fHandY = -182;
      fElbowX = f * 20;
      fElbowY = -148;
      bHandX = -f * 24;
      bHandY = -104;
      break;
    }
    case 'fatality': {
      hipY = -74;
      torsoLeanX = f * 14;
      fHandX = f * 58;
      fHandY = -142;
      fElbowX = f * 32;
      fElbowY = -128;
      bHandX = -f * 28;
      bHandY = -124;
      break;
    }
    case 'attack': {
      if (move === 'high_punch') {
        torsoLeanX = f * 16;
        fHandX = f * 76;
        fHandY = -122;
        fElbowX = f * 44;
        fElbowY = -120;
        bHandX = -f * 18;
        bHandY = -104;
      } else if (move === 'low_punch') {
        torsoLeanX = f * 14;
        fHandX = f * 70;
        fHandY = -100;
        fElbowX = f * 42;
        fElbowY = -102;
      } else if (move === 'uppercut') {
        hipY = -62;
        torsoLeanX = f * 10;
        fHandX = f * 46;
        fHandY = -196;
        fElbowX = f * 34;
        fElbowY = -152;
        bHandX = -f * 18;
        bHandY = -88;
      } else if (move === 'high_kick') {
        torsoLeanX = -f * 14;
        fKneeX = f * 42;
        fKneeY = -96;
        fFootX = f * 88;
        fFootY = -128;
        fHandX = -f * 24;
        fHandY = -112;
      } else if (move === 'low_kick') {
        torsoLeanX = f * 4;
        fKneeX = f * 40;
        fKneeY = -56;
        fFootX = f * 78;
        fFootY = -36;
      } else if (move === 'sweep') {
        hipY = -36;
        torsoLeanX = -f * 24;
        bKneeX = -f * 12;
        bKneeY = -20;
        bFootX = -f * 28;
        bFootY = -6;
        fKneeX = f * 48;
        fKneeY = -18;
        fFootX = f * 98;
        fFootY = -10;
        fHandX = -f * 32;
        fHandY = -22;
      } else if (move === 'jump_kick') {
        torsoLeanX = -f * 16;
        fKneeX = f * 44;
        fKneeY = -64;
        fFootX = f * 84;
        fFootY = -44;
        bKneeX = -f * 18;
        bKneeY = -54;
        bFootX = -f * 28;
        bFootY = -32;
      } else if (
        move === 'special_pull' ||
        move === 'special_proj' ||
        move === 'special_freeze' ||
        move === 'special_bolt'
      ) {
        torsoLeanX = f * 18;
        fHandX = f * 66;
        fHandY = -110;
        bHandX = f * 42;
        bHandY = -114;
        fElbowX = f * 36;
        fElbowY = -112;
        bElbowX = f * 20;
        bElbowY = -114;
      } else if (move === 'special_dash' || move === 'special_shadow') {
        hipY = -82;
        torsoLeanX = f * 42;
        fHandX = f * 74;
        fHandY = -112;
        bHandX = f * 16;
        bHandY = -104;
        bFootX = -f * 52;
        bFootY = -40;
        fFootX = -f * 24;
        fFootY = -26;
      } else if (move === 'xray') {
        torsoLeanX = f * 24;
        fHandX = f * 78;
        fHandY = -126;
        bHandX = f * 52;
        bHandY = -106;
      }
      break;
    }
    default:
      break;
  }

  const hipX = cx;
  const shoulderX = cx + torsoLeanX;
  const shoulderY = cy + hipY - torsoHeight;
  const headX = shoulderX + f * 3;
  const headY = shoulderY - 22;

  // Back leg
  if (lostLeftLeg) {
    drawLimb(g, hipX - f * 6, cy + hipY, hipX + bKneeX * 0.5, cy + hipY + 18, 15, secondary);
    drawStump(g, hipX + bKneeX * 0.5, cy + hipY + 18, 7);
  } else if (metalLeftLeg) {
    drawLimb(g, hipX - f * 6, cy + hipY, cx + bKneeX, cy + bKneeY, 15, steelColor);
    drawLimb(g, cx + bKneeX, cy + bKneeY, cx + bFootX, cy + bFootY, 13, steelColor);
    g.fillStyle(steelJoint, 1);
    g.fillCircle(cx + bKneeX, cy + bKneeY, 6);
    g.fillStyle(0xcbd5e1, 1);
    g.fillRoundedRect(cx + bFootX - 8, cy + bFootY - 4, 22, 10, 4);
  } else {
    drawLimb(g, hipX - f * 6, cy + hipY, cx + bKneeX, cy + bKneeY, 15, secondary);
    drawLimb(g, cx + bKneeX, cy + bKneeY, cx + bFootX, cy + bFootY, 13, secondary);
    // Boot
    g.fillStyle(primary, 1);
    g.fillRoundedRect(cx + bFootX - 8, cy + bFootY - 4, 22, 10, 4);
  }

  // Back arm
  if (lostLeftArm) {
    drawLimb(g, shoulderX - f * 8, shoulderY + 6, shoulderX - f * 18, shoulderY + 16, 12, secondary);
    drawStump(g, shoulderX - f * 18, shoulderY + 16, 6);
  } else if (metalLeftArm) {
    drawLimb(g, shoulderX - f * 6, shoulderY + 8, cx + bElbowX, cy + bElbowY, 12, steelColor);
    drawLimb(g, cx + bElbowX, cy + bElbowY, cx + bHandX, cy + bHandY, 11, steelColor);
    g.fillStyle(steelJoint, 1);
    g.fillCircle(cx + bElbowX, cy + bElbowY, 5);
    g.fillStyle(0xcbd5e1, 1);
    g.fillCircle(cx + bHandX, cy + bHandY, 7);
  } else {
    drawLimb(g, shoulderX - f * 6, shoulderY + 8, cx + bElbowX, cy + bElbowY, 12, skin);
    drawLimb(g, cx + bElbowX, cy + bElbowY, cx + bHandX, cy + bHandY, 11, primary);
    g.fillStyle(skin, 1);
    g.fillCircle(cx + bHandX, cy + bHandY, 7);
  }

  // Torso (MK martial arts vest + V-tabard + belt)
  g.fillStyle(secondary, 1);
  g.lineStyle(2.5, 0x090c12, 0.95);
  g.beginPath();
  g.moveTo(shoulderX - 18, shoulderY);
  g.lineTo(shoulderX + 18, shoulderY);
  g.lineTo(hipX + 14, cy + hipY + 6);
  g.lineTo(hipX - 14, cy + hipY + 6);
  g.closePath();
  g.fillPath();
  g.strokePath();

  // Iconic MK V-shaped colored tabard
  g.fillStyle(primary, 1);
  g.beginPath();
  g.moveTo(shoulderX - 15, shoulderY);
  g.lineTo(shoulderX - 4, shoulderY);
  g.lineTo(hipX, cy + hipY - 2);
  g.lineTo(shoulderX + 4, shoulderY);
  g.lineTo(shoulderX + 15, shoulderY);
  g.lineTo(hipX + 8, cy + hipY + 6);
  g.lineTo(hipX - 8, cy + hipY + 6);
  g.closePath();
  g.fillPath();

  // Belt & hanging sash
  g.fillStyle(accent, 1);
  g.fillRect(hipX - 16, cy + hipY - 3, 32, 9);
  g.fillRect(hipX - 5, cy + hipY + 6, 10, 26);

  // Head
  g.fillStyle(skin, 1);
  g.lineStyle(2.2, 0x090c12, 0.95);
  g.fillCircle(headX, headY, 17);
  g.strokeCircle(headX, headY, 17);

  // Character headgear / hood / mask
  if (def.id === 'alex') {
    // Hard hat safety helmet
    g.fillStyle(mask, 1);
    g.beginPath();
    g.arc(headX, headY - 4, 18, Math.PI, Math.PI * 2);
    g.closePath();
    g.fillPath();
    g.strokePath();
    g.fillRect(headX - 18, headY - 5, 36 + f * 6, 5);
  } else if (def.id === 'volt') {
    // Iconic wide conical storm hat
    g.fillStyle(primary, 1);
    g.beginPath();
    g.moveTo(headX - 36, headY - 8);
    g.lineTo(headX, headY - 34);
    g.lineTo(headX + 36, headY - 8);
    g.closePath();
    g.fillPath();
    g.strokePath();
  } else {
    // Classic MK ninja hood + face mask
    g.fillStyle(secondary, 1);
    g.beginPath();
    g.arc(headX, headY - 3, 18, Math.PI * 0.9, Math.PI * 2.1);
    g.closePath();
    g.fillPath();
    g.fillStyle(mask, 1);
    g.beginPath();
    g.moveTo(headX - 14, headY + 1);
    g.lineTo(headX + 14, headY + 1);
    g.lineTo(headX + f * 6, headY + 17);
    g.lineTo(headX - f * 10, headY + 14);
    g.closePath();
    g.fillPath();
  }

  // Eyes / eyepatch
  if (lostEye) {
    g.fillStyle(0x12161e, 1);
    g.fillRect(headX + f * 2, headY - 6, 9, 6);
    g.lineStyle(2, 0x12161e, 1);
    g.beginPath();
    g.moveTo(headX - 14, headY - 5);
    g.lineTo(headX + 12, headY - 3);
    g.strokePath();
  } else {
    g.fillStyle(def.id === 'alex' ? 0x111827 : energy, 1);
    g.fillRect(headX + f * 4 - 2, headY - 5, 5, 4);
    g.fillRect(headX + f * 10 - 2, headY - 5, 4, 4);
  }

  // Front leg
  if (lostRightLeg) {
    drawLimb(g, hipX + f * 6, cy + hipY, hipX + fKneeX * 0.5, cy + hipY + 18, 16, secondary);
    drawStump(g, hipX + fKneeX * 0.5, cy + hipY + 18, 7);
  } else if (metalRightLeg) {
    drawLimb(g, hipX + f * 6, cy + hipY, cx + fKneeX, cy + fKneeY, 16, steelColor);
    drawLimb(g, cx + fKneeX, cy + fKneeY, cx + fFootX, cy + fFootY, 14, steelColor);
    g.fillStyle(steelJoint, 1);
    g.fillCircle(cx + fKneeX, cy + fKneeY, 6.5);
    g.fillStyle(0xcbd5e1, 1);
    g.fillRoundedRect(cx + fFootX - 8, cy + fFootY - 4, 24, 11, 4);
  } else {
    drawLimb(g, hipX + f * 6, cy + hipY, cx + fKneeX, cy + fKneeY, 16, secondary);
    drawLimb(g, cx + fKneeX, cy + fKneeY, cx + fFootX, cy + fFootY, 14, secondary);
    g.fillStyle(primary, 1);
    g.fillRoundedRect(cx + fFootX - 8, cy + fFootY - 4, 24, 11, 4);
  }

  // Front arm
  if (lostRightArm) {
    drawLimb(g, shoulderX + f * 8, shoulderY + 6, shoulderX + f * 18, shoulderY + 16, 13, secondary);
    drawStump(g, shoulderX + f * 18, shoulderY + 16, 6);
  } else if (metalRightArm) {
    drawLimb(g, shoulderX + f * 6, shoulderY + 8, cx + fElbowX, cy + fElbowY, 13, steelColor);
    drawLimb(g, cx + fElbowX, cy + fElbowY, cx + fHandX, cy + fHandY, 12, steelColor);
    g.fillStyle(steelJoint, 1);
    g.fillCircle(cx + fElbowX, cy + fElbowY, 5.5);
    g.fillStyle(0xcbd5e1, 1);
    g.fillCircle(cx + fHandX, cy + fHandY, 8);
  } else {
    drawLimb(g, shoulderX + f * 6, shoulderY + 8, cx + fElbowX, cy + fElbowY, 13, skin);
    drawLimb(g, cx + fElbowX, cy + fElbowY, cx + fHandX, cy + fHandY, 12, primary);
    g.fillStyle(accent, 1);
    g.fillCircle(cx + fHandX, cy + fHandY, 8);
  }

  // Attack motion trails & glowing impacts
  if (fighter.state === 'attack' && move) {
    if (move === 'uppercut') {
      g.lineStyle(12, 0xfef08a, 0.72);
      g.beginPath();
      g.moveTo(cx + f * 24, cy - 72);
      g.lineTo(cx + f * 48, cy - 208);
      g.strokePath();
      g.fillStyle(energy, 0.85);
      g.fillCircle(cx + fHandX, cy + fHandY, 16);
    } else if (move === 'high_kick' || move === 'sweep' || move === 'jump_kick') {
      g.lineStyle(8, energy, 0.52);
      g.beginPath();
      g.arc(cx + f * 20, cy + (move === 'sweep' ? -18 : -96), 66, -0.5, 0.9);
      g.strokePath();
    } else if (move === 'high_punch' || move === 'low_punch') {
      g.lineStyle(7, 0xffffff, 0.48);
      g.beginPath();
      g.moveTo(cx + f * 24, cy + fHandY);
      g.lineTo(cx + fHandX + f * 14, cy + fHandY);
      g.strokePath();
    } else if (move === 'xray') {
      g.lineStyle(4, 0xfef08a, 0.85);
      g.strokeCircle(cx + f * 10, cy - 104, 68 + Math.sin(timeMs * 0.04) * 10);
      g.fillStyle(0xef4444, 0.35);
      g.fillCircle(cx + fHandX, cy + fHandY, 22);
    } else if (
      move === 'special_proj' ||
      move === 'special_freeze' ||
      move === 'special_bolt' ||
      move === 'special_pull'
    ) {
      g.fillStyle(energy, 0.55);
      g.fillCircle(cx + fHandX, cy + fHandY, 15 + Math.sin(timeMs * 0.05) * 4);
    }
  }

  // Block energy shield arc
  if (fighter.state === 'block' || fighter.state === 'crouch_block' || fighter.state === 'blockstun') {
    const sy = fighter.state === 'crouch_block' ? cy - 78 : cy - 110;
    g.lineStyle(6, 0x38bdf8, 0.78);
    g.beginPath();
    g.arc(cx + f * 20, sy, 42, f === 1 ? -1.05 : Math.PI - 1.05, f === 1 ? 1.05 : Math.PI + 1.05);
    g.strokePath();
  }

  // Frozen crystalline ice block overlay!
  if (fighter.frozenTimerMs > 0 || fighter.state === 'frozen') {
    g.fillStyle(0x67e8f9, 0.46);
    g.lineStyle(3, 0xe0f2fe, 0.95);
    g.fillRoundedRect(cx - 42, cy - 178, 84, 180, 10);
    g.strokeRoundedRect(cx - 42, cy - 178, 84, 180, 10);
    g.lineStyle(2, 0xffffff, 0.65);
    g.beginPath();
    g.moveTo(cx - 28, cy - 155);
    g.lineTo(cx - 4, cy - 92);
    g.moveTo(cx + 12, cy - 140);
    g.lineTo(cx + 28, cy - 64);
    g.strokePath();
  }

  // Orbiting dizziness stars during FINISH HIM!
  if (fighter.state === 'dizzy') {
    for (let i = 0; i < 3; i += 1) {
      const ang = timeMs * 0.008 + (i * Math.PI * 2) / 3;
      const sx = headX + Math.cos(ang) * 34;
      const sy = headY - 34 + Math.sin(ang) * 9;
      g.fillStyle(0xfef08a, 1);
      g.fillCircle(sx, sy, 6);
      g.lineStyle(1.5, 0x92400e, 0.9);
      g.strokeCircle(sx, sy, 6);
    }
  }
}
