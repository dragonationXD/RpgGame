import type {
  CombatActionState,
  CombatFighterDef,
  CombatHitLevel,
  CombatMode,
  CombatMoveId,
  CombatPhase,
  CombatResult,
  EnemyFighterId,
  FighterId,
  InjuryType,
  LimbPart,
  PermanentLosses,
} from '../core/types';
import { getFighterDef, getWorldEnemyDef } from '../data/enemies';

export const ARENA_WIDTH = 1280;
export const ARENA_FLOOR_Y = 575;
export const ARENA_LEFT = 120;
export const ARENA_RIGHT = 1160;
export const ROUND_TIME_SEC = 99;
export const ROUNDS_TO_WIN = 2;
export const GRAVITY = 2100;
export const JUMP_VELOCITY = -820;
export const FINISH_HIM_DURATION_MS = 6500;
export const INTRO_DURATION_MS = 1800;
export const ROUND_OVER_DURATION_MS = 2100;
export const FATALITY_ANIM_DURATION_MS = 2300;
export const FIGHTER_MIN_SEPARATION = 66;
export const MAX_METER = 100;

export interface MoveFrameData {
  id: CombatMoveId;
  startupMs: number;
  activeMs: number;
  recoveryMs: number;
  damage: number;
  chipDamage: number;
  hitLevel: CombatHitLevel;
  range: number;
  knockbackX: number;
  launchY: number;
  hitstunMs: number;
  blockstunMs: number;
  hitstopMs: number;
  meterGain: number;
  meterCost: number;
  isSweep?: boolean;
  isKnockdown?: boolean;
  knockdownMs?: number;
  dashSpeed?: number;
  projectileKind?: ProjectileKind;
  projectileSpeed?: number;
  freezeMs?: number;
  pullsTarget?: boolean;
  chainInto?: CombatMoveId[];
}

export type ProjectileKind = 'spear' | 'proj' | 'cryo' | 'bolt' | 'shadow';

export const COMBAT_MOVES: Record<CombatMoveId, MoveFrameData> = {
  high_punch: {
    id: 'high_punch',
    startupMs: 85,
    activeMs: 95,
    recoveryMs: 130,
    damage: 6,
    chipDamage: 1,
    hitLevel: 'high',
    range: 108,
    knockbackX: 120,
    launchY: 0,
    hitstunMs: 260,
    blockstunMs: 150,
    hitstopMs: 50,
    meterGain: 7,
    meterCost: 0,
    chainInto: ['low_punch', 'high_kick', 'uppercut'],
  },
  low_punch: {
    id: 'low_punch',
    startupMs: 95,
    activeMs: 100,
    recoveryMs: 145,
    damage: 7,
    chipDamage: 1,
    hitLevel: 'mid',
    range: 104,
    knockbackX: 130,
    launchY: 0,
    hitstunMs: 270,
    blockstunMs: 160,
    hitstopMs: 55,
    meterGain: 8,
    meterCost: 0,
    chainInto: ['low_kick', 'high_kick', 'uppercut'],
  },
  uppercut: {
    id: 'uppercut',
    startupMs: 115,
    activeMs: 125,
    recoveryMs: 260,
    damage: 15,
    chipDamage: 2,
    hitLevel: 'mid',
    range: 106,
    knockbackX: 220,
    launchY: -640,
    hitstunMs: 560,
    blockstunMs: 210,
    hitstopMs: 115,
    meterGain: 14,
    meterCost: 0,
    isKnockdown: true,
    knockdownMs: 650,
  },
  high_kick: {
    id: 'high_kick',
    startupMs: 130,
    activeMs: 115,
    recoveryMs: 210,
    damage: 11,
    chipDamage: 1,
    hitLevel: 'high',
    range: 132,
    knockbackX: 250,
    launchY: 0,
    hitstunMs: 320,
    blockstunMs: 190,
    hitstopMs: 72,
    meterGain: 11,
    meterCost: 0,
  },
  low_kick: {
    id: 'low_kick',
    startupMs: 100,
    activeMs: 95,
    recoveryMs: 155,
    damage: 7,
    chipDamage: 1,
    hitLevel: 'low',
    range: 114,
    knockbackX: 95,
    launchY: 0,
    hitstunMs: 260,
    blockstunMs: 150,
    hitstopMs: 55,
    meterGain: 8,
    meterCost: 0,
    chainInto: ['sweep'],
  },
  sweep: {
    id: 'sweep',
    startupMs: 125,
    activeMs: 120,
    recoveryMs: 250,
    damage: 10,
    chipDamage: 1,
    hitLevel: 'low',
    range: 138,
    knockbackX: 110,
    launchY: 0,
    hitstunMs: 360,
    blockstunMs: 210,
    hitstopMs: 85,
    meterGain: 10,
    meterCost: 0,
    isSweep: true,
    isKnockdown: true,
    knockdownMs: 780,
  },
  jump_kick: {
    id: 'jump_kick',
    startupMs: 80,
    activeMs: 220,
    recoveryMs: 110,
    damage: 10,
    chipDamage: 1,
    hitLevel: 'overhead',
    range: 118,
    knockbackX: 170,
    launchY: 0,
    hitstunMs: 300,
    blockstunMs: 175,
    hitstopMs: 65,
    meterGain: 10,
    meterCost: 0,
  },
  special_pull: {
    id: 'special_pull',
    startupMs: 160,
    activeMs: 110,
    recoveryMs: 320,
    damage: 9,
    chipDamage: 2,
    hitLevel: 'mid',
    range: 640,
    knockbackX: 0,
    launchY: 0,
    hitstunMs: 900,
    blockstunMs: 190,
    hitstopMs: 75,
    meterGain: 12,
    meterCost: 0,
    projectileKind: 'spear',
    projectileSpeed: 920,
    pullsTarget: true,
  },
  special_proj: {
    id: 'special_proj',
    startupMs: 170,
    activeMs: 100,
    recoveryMs: 290,
    damage: 10,
    chipDamage: 2,
    hitLevel: 'high',
    range: 700,
    knockbackX: 160,
    launchY: 0,
    hitstunMs: 310,
    blockstunMs: 175,
    hitstopMs: 65,
    meterGain: 11,
    meterCost: 0,
    projectileKind: 'proj',
    projectileSpeed: 760,
  },
  special_freeze: {
    id: 'special_freeze',
    startupMs: 185,
    activeMs: 100,
    recoveryMs: 330,
    damage: 7,
    chipDamage: 1,
    hitLevel: 'mid',
    range: 680,
    knockbackX: 40,
    launchY: 0,
    hitstunMs: 300,
    blockstunMs: 185,
    hitstopMs: 70,
    meterGain: 12,
    meterCost: 0,
    projectileKind: 'cryo',
    projectileSpeed: 690,
    freezeMs: 1400,
  },
  special_bolt: {
    id: 'special_bolt',
    startupMs: 170,
    activeMs: 100,
    recoveryMs: 280,
    damage: 12,
    chipDamage: 3,
    hitLevel: 'mid',
    range: 740,
    knockbackX: 210,
    launchY: 0,
    hitstunMs: 360,
    blockstunMs: 195,
    hitstopMs: 78,
    meterGain: 13,
    meterCost: 0,
    projectileKind: 'bolt',
    projectileSpeed: 860,
  },
  special_dash: {
    id: 'special_dash',
    startupMs: 130,
    activeMs: 290,
    recoveryMs: 260,
    damage: 13,
    chipDamage: 3,
    hitLevel: 'mid',
    range: 112,
    knockbackX: 310,
    launchY: -360,
    hitstunMs: 440,
    blockstunMs: 230,
    hitstopMs: 95,
    meterGain: 14,
    meterCost: 0,
    dashSpeed: 680,
    isKnockdown: true,
    knockdownMs: 700,
  },
  special_shadow: {
    id: 'special_shadow',
    startupMs: 140,
    activeMs: 280,
    recoveryMs: 260,
    damage: 14,
    chipDamage: 3,
    hitLevel: 'mid',
    range: 120,
    knockbackX: 270,
    launchY: -320,
    hitstunMs: 420,
    blockstunMs: 220,
    hitstopMs: 90,
    meterGain: 14,
    meterCost: 0,
    dashSpeed: 720,
    projectileKind: 'shadow',
    projectileSpeed: 640,
    isKnockdown: true,
    knockdownMs: 680,
  },
  xray: {
    id: 'xray',
    startupMs: 170,
    activeMs: 210,
    recoveryMs: 310,
    damage: 26,
    chipDamage: 6,
    hitLevel: 'mid',
    range: 190,
    knockbackX: 340,
    launchY: -540,
    hitstunMs: 650,
    blockstunMs: 280,
    hitstopMs: 165,
    meterGain: 0,
    meterCost: 100,
    dashSpeed: 420,
    isKnockdown: true,
    knockdownMs: 900,
  },
  fatality: {
    id: 'fatality',
    startupMs: 200,
    activeMs: 300,
    recoveryMs: 400,
    damage: 99,
    chipDamage: 0,
    hitLevel: 'mid',
    range: 1200,
    knockbackX: 0,
    launchY: 0,
    hitstunMs: 0,
    blockstunMs: 0,
    hitstopMs: 180,
    meterGain: 0,
    meterCost: 0,
  },
};

export interface CombatInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  block: boolean;
  highPunch: boolean;
  lowPunch: boolean;
  highKick: boolean;
  lowKick: boolean;
  special: boolean;
  xray: boolean;
  mercy: boolean;
}

export function emptyCombatInput(): CombatInput {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    block: false,
    highPunch: false,
    lowPunch: false,
    highKick: false,
    lowKick: false,
    special: false,
    xray: false,
    mercy: false,
  };
}

export interface FighterState {
  id: FighterId;
  side: 'player' | 'enemy';
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  meter: number;
  roundsWon: number;
  state: CombatActionState;
  stateTimerMs: number;
  activeMove: CombatMoveId | null;
  moveElapsedMs: number;
  moveHasHit: boolean;
  projectileSpawned: boolean;
  comboCount: number;
  comboDamage: number;
  comboResetMs: number;
  maxCombo: number;
  speedMultiplier: number;
  powerMultiplier: number;
  reachMultiplier: number;
  frozenTimerMs: number;
  lastHitFlashMs: number;
  motionHistory: Array<{ dir: 'B' | 'F' | 'D' | 'U' | 'N'; timeMs: number }>;
  lastRecordedDir: 'B' | 'F' | 'D' | 'U' | 'N';
}

export interface CombatProjectile {
  id: number;
  owner: 'player' | 'enemy';
  kind: ProjectileKind;
  moveId: CombatMoveId;
  x: number;
  y: number;
  originX: number;
  originY: number;
  vx: number;
  facing: 1 | -1;
  damage: number;
  chipDamage: number;
  hitLevel: CombatHitLevel;
  hitstunMs: number;
  blockstunMs: number;
  hitstopMs: number;
  knockbackX: number;
  freezeMs?: number;
  pullsTarget?: boolean;
  retracting: boolean;
  lifeMs: number;
  color: string;
}

export type CombatEvent =
  | { type: 'round_start'; round: number }
  | { type: 'fight_start'; round: number }
  | {
      type: 'hit';
      attacker: 'player' | 'enemy';
      defender: 'player' | 'enemy';
      moveId: CombatMoveId;
      damage: number;
      x: number;
      y: number;
      combo: number;
      isPull?: boolean;
      isFreeze?: boolean;
    }
  | {
      type: 'block';
      attacker: 'player' | 'enemy';
      defender: 'player' | 'enemy';
      moveId: CombatMoveId;
      chipDamage: number;
      x: number;
      y: number;
    }
  | { type: 'whiff_high'; defender: 'player' | 'enemy' }
  | { type: 'projectile'; kind: ProjectileKind; owner: 'player' | 'enemy' }
  | { type: 'xray'; attacker: 'player' | 'enemy'; defender: 'player' | 'enemy' }
  | { type: 'toasty' }
  | { type: 'flawless'; winner: 'player' | 'enemy' }
  | { type: 'ko'; winner: 'player' | 'enemy' }
  | { type: 'finish_him' }
  | { type: 'fatality'; winner: 'player' }
  | { type: 'mercy'; winner: 'player' }
  | { type: 'time_over'; winner: 'player' | 'enemy' | 'draw' }
  | { type: 'match_over'; winner: 'player' | 'enemy' };

export interface CombatSystemOptions {
  mode?: CombatMode;
  toolTier?: 1 | 2 | 3;
  permanentLosses?: PermanentLosses;
  prostheticLimbs?: LimbPart[];
  rng?: () => number;
}

const COMBO_SCALING = [1.0, 0.88, 0.76, 0.65];

export class CombatSystem {
  readonly playerDef: CombatFighterDef;
  readonly enemyDef: CombatFighterDef;
  readonly mode: CombatMode;
  readonly player: FighterState;
  readonly enemy: FighterState;

  phase: CombatPhase = 'intro';
  phaseTimerMs = INTRO_DURATION_MS;
  roundNumber = 1;
  roundTimeSec = ROUND_TIME_SEC;
  hitstopMs = 0;
  matchTimeMs = 0;
  projectiles: CombatProjectile[] = [];
  flawlessVictory = false;
  performedFatality = false;
  performedMercy = false;
  matchWinner: 'player' | 'enemy' | null = null;
  lastRoundWinner: 'player' | 'enemy' | 'draw' | null = null;

  private rng: () => number;
  private events: CombatEvent[] = [];
  private nextProjectileId = 1;
  private aiDecisionTimerMs = 0;
  private aiCurrentAction: 'idle' | 'approach' | 'retreat' | 'crouch_block' | 'stand_block' = 'approach';
  private fightEmittedForRound = false;
  private roundDamageTaken = 0;

  constructor(enemyId: EnemyFighterId, options: CombatSystemOptions = {}) {
    this.playerDef = getFighterDef('alex');
    this.enemyDef = getFighterDef(enemyId);
    this.mode = options.mode ?? 'rpg';
    this.rng = options.rng ?? Math.random;

    const toolTier = options.toolTier ?? 1;
    const losses = options.permanentLosses;
    const lostLegs = losses
      ? losses.lostLimbs.filter((l) => l === 'left_leg' || l === 'right_leg').length
      : 0;
    const lostArms = losses
      ? losses.lostLimbs.filter((l) => l === 'left_arm' || l === 'right_arm').length
      : 0;
    const metalLegs = (options.prostheticLimbs ?? []).filter(
      (l) => l === 'left_leg' || l === 'right_leg',
    ).length;
    const metalArms = (options.prostheticLimbs ?? []).filter(
      (l) => l === 'left_arm' || l === 'right_arm',
    ).length;

    const toolPower = (toolTier === 3 ? 1.24 : toolTier === 2 ? 1.12 : 1.0) + metalArms * 0.06;
    const legSpeed = Math.max(0.72, 1 - lostLegs * 0.14 + metalLegs * 0.04);
    const armReach = Math.max(0.86, 1 - lostArms * 0.07);

    this.player = this.createFighterState(this.playerDef, 'player', 390, 1, toolPower, legSpeed, armReach);
    this.enemy = this.createFighterState(
      this.enemyDef,
      'enemy',
      890,
      -1,
      this.enemyDef.powerMultiplier,
      1.0,
      1.0,
    );

    this.events.push({ type: 'round_start', round: this.roundNumber });
  }

  private createFighterState(
    def: CombatFighterDef,
    side: 'player' | 'enemy',
    x: number,
    facing: 1 | -1,
    powerMultiplier: number,
    speedMultiplier: number,
    reachMultiplier: number,
  ): FighterState {
    return {
      id: def.id,
      side,
      x,
      y: ARENA_FLOOR_Y,
      vx: 0,
      vy: 0,
      facing,
      hp: def.maxHp,
      maxHp: def.maxHp,
      meter: 0,
      roundsWon: 0,
      state: 'idle',
      stateTimerMs: 0,
      activeMove: null,
      moveElapsedMs: 0,
      moveHasHit: false,
      projectileSpawned: false,
      comboCount: 0,
      comboDamage: 0,
      comboResetMs: 0,
      maxCombo: 0,
      speedMultiplier,
      powerMultiplier,
      reachMultiplier,
      frozenTimerMs: 0,
      lastHitFlashMs: 0,
      motionHistory: [],
      lastRecordedDir: 'N',
    };
  }

  consumeEvents(): CombatEvent[] {
    if (this.events.length === 0) return [];
    const out = this.events;
    this.events = [];
    return out;
  }

  resetRound(nextRoundNumber: number): void {
    this.roundNumber = nextRoundNumber;
    this.roundTimeSec = ROUND_TIME_SEC;
    this.projectiles = [];
    this.hitstopMs = 0;
    this.fightEmittedForRound = false;
    this.phase = 'intro';
    this.phaseTimerMs = INTRO_DURATION_MS;
    this.lastRoundWinner = null;

    this.resetFighterForRound(this.player, 390, 1);
    this.resetFighterForRound(this.enemy, 890, -1);

    this.events.push({ type: 'round_start', round: this.roundNumber });
  }

  private resetFighterForRound(f: FighterState, x: number, facing: 1 | -1): void {
    f.x = x;
    f.y = ARENA_FLOOR_Y;
    f.vx = 0;
    f.vy = 0;
    f.facing = facing;
    f.hp = f.maxHp;
    f.state = 'idle';
    f.stateTimerMs = 0;
    f.activeMove = null;
    f.moveElapsedMs = 0;
    f.moveHasHit = false;
    f.projectileSpawned = false;
    f.comboCount = 0;
    f.comboDamage = 0;
    f.comboResetMs = 0;
    f.frozenTimerMs = 0;
    f.lastHitFlashMs = 0;
    f.motionHistory = [];
    f.lastRecordedDir = 'N';
  }

  step(dtMs: number, playerInput: CombatInput, overrideEnemyInput?: CombatInput): void {
    const clampedDt = Math.max(0, Math.min(50, dtMs));
    this.matchTimeMs += clampedDt;

    this.player.lastHitFlashMs = Math.max(0, this.player.lastHitFlashMs - clampedDt);
    this.enemy.lastHitFlashMs = Math.max(0, this.enemy.lastHitFlashMs - clampedDt);

    if (this.hitstopMs > 0) {
      this.hitstopMs = Math.max(0, this.hitstopMs - clampedDt);
      return;
    }

    if (this.phase === 'match_over') {
      return;
    }

    if (this.phase === 'intro') {
      this.phaseTimerMs -= clampedDt;
      if (!this.fightEmittedForRound && this.phaseTimerMs <= 650) {
        this.fightEmittedForRound = true;
        this.events.push({ type: 'fight_start', round: this.roundNumber });
      }
      if (this.phaseTimerMs <= 0) {
        this.phase = 'fighting';
      }
      return;
    }

    if (this.phase === 'round_over') {
      this.phaseTimerMs -= clampedDt;
      this.applyGravityAndBounds(this.player, clampedDt);
      this.applyGravityAndBounds(this.enemy, clampedDt);
      if (this.phaseTimerMs <= 0) {
        if (this.player.roundsWon >= ROUNDS_TO_WIN) {
          this.matchWinner = 'player';
          this.phase = 'match_over';
          this.events.push({ type: 'match_over', winner: 'player' });
        } else if (this.enemy.roundsWon >= ROUNDS_TO_WIN) {
          this.matchWinner = 'enemy';
          this.phase = 'match_over';
          this.events.push({ type: 'match_over', winner: 'enemy' });
        } else {
          this.resetRound(this.roundNumber + 1);
        }
      }
      return;
    }

    if (this.phase === 'finish_him') {
      this.phaseTimerMs -= clampedDt;
      this.enemy.state = 'dizzy';
      this.enemy.vx = 0;
      this.applyGravityAndBounds(this.enemy, clampedDt);

      // Allow player to walk close and trigger Fatality or Mercy
      this.updateFighter(this.player, this.enemy, playerInput, clampedDt, this.playerDef);
      this.enforceSeparation();

      if (playerInput.special || playerInput.xray || playerInput.highPunch) {
        this.performedFatality = true;
        this.player.state = 'fatality';
        this.player.activeMove = 'fatality';
        this.player.moveElapsedMs = 0;
        this.phase = 'fatality_anim';
        this.phaseTimerMs = FATALITY_ANIM_DURATION_MS;
        this.events.push({ type: 'fatality', winner: 'player' });
        return;
      }

      if (playerInput.mercy) {
        this.performedMercy = true;
        this.player.state = 'victory';
        this.enemy.state = 'defeated';
        this.matchWinner = 'player';
        this.phase = 'match_over';
        this.events.push({ type: 'mercy', winner: 'player' });
        this.events.push({ type: 'match_over', winner: 'player' });
        return;
      }

      if (this.phaseTimerMs <= 0) {
        this.enemy.state = 'defeated';
        this.player.state = 'victory';
        this.matchWinner = 'player';
        this.phase = 'match_over';
        this.events.push({ type: 'match_over', winner: 'player' });
      }
      return;
    }

    if (this.phase === 'fatality_anim') {
      this.phaseTimerMs -= clampedDt;
      this.player.moveElapsedMs += clampedDt;
      if (this.phaseTimerMs <= 700 && this.enemy.state !== 'defeated') {
        this.enemy.state = 'defeated';
      }
      if (this.phaseTimerMs <= 0) {
        this.player.state = 'victory';
        this.matchWinner = 'player';
        this.phase = 'match_over';
        this.events.push({ type: 'match_over', winner: 'player' });
      }
      return;
    }

    // Active fighting phase
    this.roundTimeSec = Math.max(0, this.roundTimeSec - clampedDt / 1000);
    if (this.roundTimeSec <= 0) {
      this.resolveTimeOver();
      return;
    }

    const enemyInput = overrideEnemyInput ?? this.computeAiInput(clampedDt);

    this.updateFighter(this.player, this.enemy, playerInput, clampedDt, this.playerDef);
    this.updateFighter(this.enemy, this.player, enemyInput, clampedDt, this.enemyDef);

    this.enforceSeparation();
    this.updateProjectiles(clampedDt);
    this.checkRoundEnd();
  }

  private resolveTimeOver(): void {
    const pRatio = this.player.hp / this.player.maxHp;
    const eRatio = this.enemy.hp / this.enemy.maxHp;
    let winner: 'player' | 'enemy' | 'draw' = 'draw';
    if (pRatio > eRatio) {
      winner = 'player';
      this.player.roundsWon += 1;
      this.player.state = 'victory';
      this.enemy.state = 'defeated';
    } else if (eRatio > pRatio) {
      winner = 'enemy';
      this.enemy.roundsWon += 1;
      this.enemy.state = 'victory';
      this.player.state = 'defeated';
    }
    this.lastRoundWinner = winner;
    this.events.push({ type: 'time_over', winner });
    this.phase = 'round_over';
    this.phaseTimerMs = ROUND_OVER_DURATION_MS;
  }

  private checkRoundEnd(): void {
    if (this.enemy.hp <= 0 && this.player.hp > 0) {
      this.player.roundsWon += 1;
      this.lastRoundWinner = 'player';
      if (this.player.hp >= this.player.maxHp) {
        this.flawlessVictory = true;
        this.events.push({ type: 'flawless', winner: 'player' });
      }
      this.events.push({ type: 'ko', winner: 'player' });

      if (this.player.roundsWon >= ROUNDS_TO_WIN) {
        this.enemy.hp = 0;
        this.enemy.state = 'dizzy';
        this.enemy.activeMove = null;
        this.enemy.frozenTimerMs = 0;
        this.enemy.y = ARENA_FLOOR_Y;
        this.enemy.vy = 0;
        this.enemy.vx = 0;
        this.projectiles = [];
        this.phase = 'finish_him';
        this.phaseTimerMs = FINISH_HIM_DURATION_MS;
        this.events.push({ type: 'finish_him' });
      } else {
        this.player.state = 'victory';
        this.enemy.state = 'defeated';
        this.phase = 'round_over';
        this.phaseTimerMs = ROUND_OVER_DURATION_MS;
      }
    } else if (this.player.hp <= 0) {
      this.enemy.roundsWon += 1;
      this.lastRoundWinner = 'enemy';
      if (this.enemy.hp >= this.enemy.maxHp) {
        this.events.push({ type: 'flawless', winner: 'enemy' });
      }
      this.events.push({ type: 'ko', winner: 'enemy' });
      this.enemy.state = 'victory';
      this.player.state = 'defeated';
      this.phase = 'round_over';
      this.phaseTimerMs = ROUND_OVER_DURATION_MS;
    }
  }

  private updateFighter(
    f: FighterState,
    opp: FighterState,
    input: CombatInput,
    dtMs: number,
    def: CombatFighterDef,
  ): void {
    // Combo decay timer
    if (f.comboResetMs > 0) {
      f.comboResetMs -= dtMs;
      if (f.comboResetMs <= 0) {
        f.comboCount = 0;
        f.comboDamage = 0;
      }
    }

    // Track directional motion buffer (classic MK Back->Forward / Down->Forward)
    this.recordDirection(f, input);

    // Frozen state (Sub-Zero / Frostbite style)
    if (f.frozenTimerMs > 0) {
      f.frozenTimerMs = Math.max(0, f.frozenTimerMs - dtMs);
      f.state = 'frozen';
      f.vx = 0;
      this.applyGravityAndBounds(f, dtMs);
      if (f.frozenTimerMs <= 0) {
        f.state = 'idle';
      }
      return;
    }

    // Hitstun / Blockstun / Knockdown
    if (f.state === 'hitstun' || f.state === 'blockstun' || f.state === 'knockdown') {
      f.stateTimerMs -= dtMs;
      f.vx *= Math.pow(0.06, dtMs / 1000);
      this.applyGravityAndBounds(f, dtMs);
      if (f.stateTimerMs <= 0 && f.y >= ARENA_FLOOR_Y) {
        f.state = 'idle';
        f.vx = 0;
      }
      return;
    }

    // Auto-face opponent when grounded and idle/walking/crouching/blocking
    if (f.state !== 'attack' && f.y >= ARENA_FLOOR_Y) {
      f.facing = opp.x >= f.x ? 1 : -1;
    }

    // Ongoing attack execution
    if (f.state === 'attack' && f.activeMove) {
      const move = COMBAT_MOVES[f.activeMove];
      f.moveElapsedMs += dtMs;

      // Check dial-a-combo cancel after landing a hit
      if (f.moveHasHit && move.chainInto && move.chainInto.length > 0) {
        const chained = this.pickRequestedMove(f, input, def, move.chainInto);
        if (chained) {
          this.startMove(f, chained);
          return;
        }
      }

      // Apply forward dash velocity during active frames for dash/torpedo/shadow/xray
      if (
        move.dashSpeed &&
        f.moveElapsedMs >= move.startupMs &&
        f.moveElapsedMs <= move.startupMs + move.activeMs
      ) {
        f.vx = f.facing * move.dashSpeed;
      } else if (f.y >= ARENA_FLOOR_Y) {
        f.vx *= Math.pow(0.02, dtMs / 1000);
      }

      // Spawn projectile once startup ends
      if (
        move.projectileKind &&
        !f.projectileSpawned &&
        f.moveElapsedMs >= move.startupMs
      ) {
        f.projectileSpawned = true;
        this.spawnProjectile(f, move, def);
      }

      // Active melee hitbox check (non-projectile or hybrid shadow dash)
      const isMeleeActive =
        (!move.projectileKind || Boolean(move.dashSpeed)) &&
        !f.moveHasHit &&
        f.moveElapsedMs >= move.startupMs &&
        f.moveElapsedMs <= move.startupMs + move.activeMs;

      if (isMeleeActive) {
        this.checkMeleeHit(f, opp, move);
      }

      this.applyGravityAndBounds(f, dtMs);

      const totalMs = move.startupMs + move.activeMs + move.recoveryMs;
      if (f.moveElapsedMs >= totalMs) {
        f.activeMove = null;
        f.moveElapsedMs = 0;
        f.moveHasHit = false;
        f.state = f.y < ARENA_FLOOR_Y ? 'jump' : input.down ? 'crouch' : 'idle';
      }
      return;
    }

    // Air state
    if (f.y < ARENA_FLOOR_Y) {
      const airMove = this.pickRequestedMove(f, input, def);
      if (airMove === 'high_punch' || airMove === 'low_punch' || airMove === 'high_kick' || airMove === 'low_kick') {
        this.startMove(f, 'jump_kick');
        return;
      }
      this.applyGravityAndBounds(f, dtMs);
      if (f.y >= ARENA_FLOOR_Y) {
        f.state = 'idle';
      }
      return;
    }

    // Grounded: Check attack triggers first (allow out of block/crouch/walk/idle)
    const requested = this.pickRequestedMove(f, input, def);
    if (requested) {
      this.startMove(f, requested);
      return;
    }

    // Guarding
    if (input.block) {
      f.vx = 0;
      f.state = input.down ? 'crouch_block' : 'block';
      return;
    }

    // Jump
    if (input.up) {
      f.vy = JUMP_VELOCITY;
      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      f.vx = moveDir * def.speed * f.speedMultiplier * 0.92;
      f.state = 'jump';
      this.applyGravityAndBounds(f, dtMs);
      return;
    }

    // Crouch
    if (input.down) {
      f.vx = 0;
      f.state = 'crouch';
      return;
    }

    // Horizontal walk
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (moveDir !== 0) {
      f.vx = moveDir * def.speed * f.speedMultiplier;
      f.state = 'walk';
    } else {
      f.vx = 0;
      f.state = 'idle';
    }

    this.applyGravityAndBounds(f, dtMs);
  }

  private recordDirection(f: FighterState, input: CombatInput): void {
    let dir: 'B' | 'F' | 'D' | 'U' | 'N' = 'N';
    const pressingForward = f.facing === 1 ? input.right : input.left;
    const pressingBack = f.facing === 1 ? input.left : input.right;
    if (input.down) dir = 'D';
    else if (input.up) dir = 'U';
    else if (pressingForward) dir = 'F';
    else if (pressingBack) dir = 'B';

    if (dir !== f.lastRecordedDir) {
      f.lastRecordedDir = dir;
      if (dir !== 'N') {
        f.motionHistory.push({ dir, timeMs: this.matchTimeMs });
        if (f.motionHistory.length > 8) {
          f.motionHistory.shift();
        }
      }
    }
  }

  private hasMotion(f: FighterState, a: 'B' | 'D', b: 'F', windowMs = 460): boolean {
    const recent = f.motionHistory.filter((m) => this.matchTimeMs - m.timeMs <= windowMs);
    if (recent.length < 2) return false;
    const last = recent[recent.length - 1];
    const prev = recent[recent.length - 2];
    return prev.dir === a && last.dir === b;
  }

  private pickRequestedMove(
    f: FighterState,
    input: CombatInput,
    def: CombatFighterDef,
    allowedChain?: CombatMoveId[],
  ): CombatMoveId | null {
    const allow = (id: CombatMoveId) => !allowedChain || allowedChain.includes(id);

    // X-Ray super move
    if (!allowedChain && input.xray && f.meter >= MAX_METER && f.y >= ARENA_FLOOR_Y) {
      return 'xray';
    }

    // Classic MK motion inputs (B->F + HP = special, D->F + LP = signature)
    if (!allowedChain && f.y >= ARENA_FLOOR_Y) {
      if (input.highPunch && this.hasMotion(f, 'B', 'F')) {
        return def.specialMove;
      }
      if ((input.lowPunch || input.highPunch) && this.hasMotion(f, 'D', 'F')) {
        return def.signatureMove;
      }
    }

    // Dedicated Special button (F) — direction selects alternate special
    if (!allowedChain && input.special && f.y >= ARENA_FLOOR_Y) {
      const pressingBack = f.facing === 1 ? input.left : input.right;
      if (input.down) return def.signatureMove;
      if (pressingBack && def.id === 'alex') return 'special_dash';
      return def.specialMove;
    }

    if (input.down && input.highPunch && allow('uppercut')) return 'uppercut';
    if (input.down && input.lowKick && allow('sweep')) return 'sweep';
    if (input.highPunch && allow('high_punch')) return 'high_punch';
    if (input.lowPunch && allow('low_punch')) return 'low_punch';
    if (input.highKick && allow('high_kick')) return 'high_kick';
    if (input.lowKick && allow('low_kick')) return 'low_kick';
    return null;
  }

  private startMove(f: FighterState, moveId: CombatMoveId): void {
    const move = COMBAT_MOVES[moveId];
    if (move.meterCost > 0) {
      f.meter = Math.max(0, f.meter - move.meterCost);
    }
    f.state = 'attack';
    f.activeMove = moveId;
    f.moveElapsedMs = 0;
    f.moveHasHit = false;
    f.projectileSpawned = false;
    if (f.y >= ARENA_FLOOR_Y) {
      f.vx = 0;
    }
  }

  private spawnProjectile(f: FighterState, move: MoveFrameData, def: CombatFighterDef): void {
    if (!move.projectileKind || !move.projectileSpeed) return;
    const proj: CombatProjectile = {
      id: this.nextProjectileId++,
      owner: f.side,
      kind: move.projectileKind,
      moveId: move.id,
      x: f.x + f.facing * 52,
      y: f.y - 102,
      originX: f.x + f.facing * 26,
      originY: f.y - 102,
      vx: f.facing * move.projectileSpeed,
      facing: f.facing,
      damage: Math.round(move.damage * f.powerMultiplier),
      chipDamage: move.chipDamage,
      hitLevel: move.hitLevel,
      hitstunMs: move.hitstunMs,
      blockstunMs: move.blockstunMs,
      hitstopMs: move.hitstopMs,
      knockbackX: move.knockbackX,
      freezeMs: move.freezeMs,
      pullsTarget: move.pullsTarget,
      retracting: false,
      lifeMs: 1400,
      color: def.colors.energy,
    };
    this.projectiles.push(proj);
    this.events.push({ type: 'projectile', kind: proj.kind, owner: f.side });
  }

  private checkMeleeHit(attacker: FighterState, defender: FighterState, move: MoveFrameData): void {
    const reach = move.range * attacker.reachMultiplier;
    const dx = (defender.x - attacker.x) * attacker.facing;
    const dy = Math.abs(defender.y - attacker.y);

    if (dx < -18 || dx > reach || dy > 145) {
      return;
    }

    // Cannot hit fighter lying flat on knockdown
    if (defender.state === 'knockdown' || defender.state === 'defeated') {
      return;
    }

    // High attack whiffs cleanly under a crouching (non-jumping) opponent
    const defenderCrouching =
      (defender.state === 'crouch' || defender.state === 'crouch_block') &&
      defender.y >= ARENA_FLOOR_Y;
    if (move.hitLevel === 'high' && defenderCrouching) {
      this.events.push({ type: 'whiff_high', defender: defender.side });
      return;
    }

    attacker.moveHasHit = true;

    if (move.id === 'xray') {
      this.events.push({
        type: 'xray',
        attacker: attacker.side,
        defender: defender.side,
      });
    }

    this.applyHitOrBlock(
      attacker,
      defender,
      move.id,
      Math.round(move.damage * attacker.powerMultiplier),
      move.chipDamage,
      move.hitLevel,
      move.hitstunMs,
      move.blockstunMs,
      move.hitstopMs,
      move.knockbackX,
      move.launchY,
      move.meterGain,
      Boolean(move.isKnockdown),
      move.knockdownMs ?? 700,
    );
  }

  private applyHitOrBlock(
    attacker: FighterState,
    defender: FighterState,
    moveId: CombatMoveId,
    rawDamage: number,
    chipDamage: number,
    hitLevel: CombatHitLevel,
    hitstunMs: number,
    blockstunMs: number,
    hitstopMs: number,
    knockbackX: number,
    launchY: number,
    meterGain: number,
    isKnockdown: boolean,
    knockdownMs: number,
    opts?: { freezeMs?: number; pullsTarget?: boolean },
  ): void {
    const isFrozen = defender.frozenTimerMs > 0;
    const standingBlock = defender.state === 'block';
    const crouchBlock = defender.state === 'crouch_block';

    // Classic MK high/mid/low/overhead guard rules
    let blocked = false;
    if (!isFrozen) {
      if (hitLevel === 'low') {
        blocked = crouchBlock;
      } else if (hitLevel === 'overhead') {
        blocked = standingBlock;
      } else {
        blocked = standingBlock || crouchBlock;
      }
    }

    const hitX = (attacker.x + defender.x) / 2;
    const hitY = defender.y - 98;

    if (blocked) {
      const chip = Math.min(defender.hp - 1, Math.max(0, chipDamage));
      defender.hp = Math.max(1, defender.hp - chip);
      defender.state = 'blockstun';
      defender.stateTimerMs = blockstunMs;
      defender.activeMove = null;
      defender.vx = attacker.facing * Math.max(70, knockbackX * 0.45);
      attacker.meter = Math.min(MAX_METER, attacker.meter + Math.round(meterGain * 0.45));
      defender.meter = Math.min(MAX_METER, defender.meter + 5);
      this.hitstopMs = Math.round(hitstopMs * 0.55);
      this.events.push({
        type: 'block',
        attacker: attacker.side,
        defender: defender.side,
        moveId,
        chipDamage: chip,
        x: hitX,
        y: hitY,
      });
      return;
    }

    // Unblocked hit! Breaking ice resets frozen timer
    if (isFrozen) {
      defender.frozenTimerMs = 0;
    }

    const scaleIdx = Math.min(COMBO_SCALING.length - 1, attacker.comboCount);
    const damage = Math.max(1, Math.round(rawDamage * COMBO_SCALING[scaleIdx]));

    defender.hp = Math.max(0, defender.hp - damage);
    defender.lastHitFlashMs = 150;
    defender.activeMove = null;
    defender.moveElapsedMs = 0;

    if (defender.side === 'player') {
      this.roundDamageTaken += damage;
    }

    attacker.comboCount += 1;
    attacker.comboDamage += damage;
    attacker.comboResetMs = 1100;
    if (attacker.comboCount > attacker.maxCombo) {
      attacker.maxCombo = attacker.comboCount;
    }

    attacker.meter = Math.min(MAX_METER, attacker.meter + meterGain);
    defender.meter = Math.min(MAX_METER, defender.meter + Math.round(damage * 0.65));
    this.hitstopMs = hitstopMs;

    if (opts?.pullsTarget) {
      // Classic Scorpion Spear yank!
      const targetX = attacker.x + attacker.facing * 88;
      defender.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, targetX));
      defender.vx = 0;
      defender.vy = 0;
      defender.state = 'hitstun';
      defender.stateTimerMs = hitstunMs;
    } else if (opts?.freezeMs && !isFrozen) {
      defender.frozenTimerMs = opts.freezeMs;
      defender.state = 'frozen';
      defender.stateTimerMs = opts.freezeMs;
      defender.vx = 0;
    } else if (isKnockdown || launchY < 0) {
      defender.state = 'knockdown';
      defender.stateTimerMs = knockdownMs;
      defender.vx = attacker.facing * knockbackX;
      if (launchY < 0) {
        defender.vy = launchY;
      }
    } else {
      defender.state = 'hitstun';
      defender.stateTimerMs = hitstunMs;
      defender.vx = attacker.facing * knockbackX;
    }

    this.events.push({
      type: 'hit',
      attacker: attacker.side,
      defender: defender.side,
      moveId,
      damage,
      x: hitX,
      y: hitY,
      combo: attacker.comboCount,
      isPull: opts?.pullsTarget,
      isFreeze: Boolean(opts?.freezeMs && !isFrozen),
    });

    // Classic MK "TOASTY!" easter egg on lucky uppercuts
    if (moveId === 'uppercut' && this.rng() < 0.22) {
      this.events.push({ type: 'toasty' });
    }
  }

  private updateProjectiles(dtMs: number): void {
    const dt = dtMs / 1000;
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.lifeMs -= dtMs;
      const attacker = p.owner === 'player' ? this.player : this.enemy;
      const defender = p.owner === 'player' ? this.enemy : this.player;

      if (p.retracting) {
        p.x -= p.facing * 1250 * dt;
        const distBack = Math.abs(p.x - attacker.x);
        if (distBack < 50 || p.lifeMs <= 0) {
          this.projectiles.splice(i, 1);
        }
        continue;
      }

      p.x += p.vx * dt;

      if (p.x < ARENA_LEFT - 80 || p.x > ARENA_RIGHT + 80 || p.lifeMs <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      const dx = Math.abs(p.x - defender.x);
      const dy = Math.abs(p.y - (defender.y - 94));
      const defenderCrouching =
        (defender.state === 'crouch' || defender.state === 'crouch_block') &&
        defender.y >= ARENA_FLOOR_Y;

      if (
        defender.state !== 'knockdown' &&
        defender.state !== 'defeated' &&
        dx < 48 &&
        dy < 76
      ) {
        if (p.hitLevel === 'high' && defenderCrouching) {
          this.events.push({ type: 'whiff_high', defender: defender.side });
          continue;
        }
        this.applyHitOrBlock(
          attacker,
          defender,
          p.moveId,
          p.damage,
          p.chipDamage,
          p.hitLevel,
          p.hitstunMs,
          p.blockstunMs,
          p.hitstopMs,
          p.knockbackX,
          0,
          10,
          false,
          0,
          { freezeMs: p.freezeMs, pullsTarget: p.pullsTarget },
        );

        if (p.kind === 'spear') {
          p.retracting = true;
          p.lifeMs = 500;
        } else {
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private applyGravityAndBounds(f: FighterState, dtMs: number): void {
    const dt = dtMs / 1000;
    f.x += f.vx * dt;
    f.y += f.vy * dt;

    if (f.y < ARENA_FLOOR_Y) {
      f.vy += GRAVITY * dt;
    } else {
      f.y = ARENA_FLOOR_Y;
      f.vy = 0;
    }

    f.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f.x));
  }

  private enforceSeparation(): void {
    const dx = this.enemy.x - this.player.x;
    const absDx = Math.abs(dx);
    const sameHeight = Math.abs(this.enemy.y - this.player.y) < 110;
    if (absDx < FIGHTER_MIN_SEPARATION && sameHeight) {
      const push = (FIGHTER_MIN_SEPARATION - absDx) / 2;
      const dir = dx >= 0 ? 1 : -1;
      this.player.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, this.player.x - dir * push));
      this.enemy.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, this.enemy.x + dir * push));
    }
  }

  private computeAiInput(dtMs: number): CombatInput {
    const inp = emptyCombatInput();
    const diff = this.enemyDef.difficulty; // 1..5
    const dist = Math.abs(this.player.x - this.enemy.x);
    const playerToLeft = this.player.x < this.enemy.x;

    this.aiDecisionTimerMs -= dtMs;
    if (this.aiDecisionTimerMs <= 0) {
      this.aiDecisionTimerMs = Math.max(180, 460 - diff * 52) + this.rng() * 140;
      const roll = this.rng();
      if (this.player.state === 'attack' && dist < 200 && roll < 0.16 + diff * 0.1) {
        this.aiCurrentAction = this.rng() < 0.45 ? 'crouch_block' : 'stand_block';
      } else if (dist > 260) {
        this.aiCurrentAction = roll < 0.78 ? 'approach' : 'retreat';
      } else if (dist < 120) {
        this.aiCurrentAction = roll < 0.25 ? 'retreat' : 'approach';
      } else {
        this.aiCurrentAction = roll < 0.65 ? 'approach' : 'idle';
      }
    }

    if (this.aiCurrentAction === 'approach') {
      if (playerToLeft) inp.left = true;
      else inp.right = true;
    } else if (this.aiCurrentAction === 'retreat') {
      if (playerToLeft) inp.right = true;
      else inp.left = true;
    } else if (this.aiCurrentAction === 'stand_block') {
      inp.block = true;
    } else if (this.aiCurrentAction === 'crouch_block') {
      inp.block = true;
      inp.down = true;
    }

    // Trigger offensive actions scaled by difficulty
    const actChance = (0.012 + diff * 0.008) * (dtMs / 16.67);
    if (this.enemy.state !== 'attack' && this.rng() < actChance) {
      if (this.enemy.meter >= MAX_METER && dist < 185 && this.rng() < 0.55) {
        inp.xray = true;
        return inp;
      }
      if (dist > 240 && dist < 640 && this.rng() < 0.58) {
        inp.special = true;
        if (this.rng() < 0.42) inp.down = true;
        return inp;
      }
      if (dist <= 135) {
        const atk = this.rng();
        if (atk < 0.24) {
          inp.highPunch = true;
        } else if (atk < 0.44) {
          inp.lowPunch = true;
        } else if (atk < 0.6) {
          inp.down = true;
          inp.highPunch = true; // Uppercut
        } else if (atk < 0.78) {
          inp.highKick = true;
        } else {
          inp.down = true;
          inp.lowKick = true; // Sweep
        }
      }
    }

    return inp;
  }

  buildResult(fled = false): CombatResult {
    const worldEnemy = getWorldEnemyDef(this.enemyDef.id as EnemyFighterId);
    const won = !fled && this.matchWinner === 'player';
    const hpRatio = Math.max(0, Math.min(1, this.player.hp / this.player.maxHp));

    let rewardCredits = 0;
    let rewardLoot: Array<{ itemId: string; quantity: number }> = [];
    const injuriesSustained: InjuryType[] = [];

    if (won && this.mode === 'rpg' && worldEnemy) {
      rewardCredits = worldEnemy.rewardCredits;
      if (this.performedFatality) rewardCredits += 15;
      if (this.flawlessVictory) rewardCredits += 20;
      rewardLoot = worldEnemy.loot.map((l) => ({ ...l }));
    }

    if (this.mode === 'rpg' && !this.flawlessVictory && !fled) {
      if (this.roundDamageTaken >= 110) {
        injuriesSustained.push('laceration', 'bruise');
      } else if (this.roundDamageTaken >= 60) {
        injuriesSustained.push('contusion');
      } else if (this.roundDamageTaken >= 30) {
        injuriesSustained.push('bruise');
      }
    }

    return {
      mode: this.mode,
      enemyId: this.enemyDef.id as EnemyFighterId,
      won,
      fled,
      playerRounds: this.player.roundsWon,
      enemyRounds: this.enemy.roundsWon,
      flawlessVictory: won && this.flawlessVictory,
      performedFatality: won && this.performedFatality,
      performedMercy: won && this.performedMercy,
      maxCombo: this.player.maxCombo,
      playerHpRatio: hpRatio,
      injuriesSustained,
      rewardCredits,
      rewardLoot,
    };
  }
}
