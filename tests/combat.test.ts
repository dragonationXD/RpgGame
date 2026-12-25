import { describe, expect, it } from 'vitest';
import { GameState } from '../src/core/GameState';
import {
  ARENA_FLOOR_Y,
  CombatSystem,
  emptyCombatInput,
  INTRO_DURATION_MS,
  MAX_METER,
} from '../src/systems/CombatSystem';

function advancePastIntro(sys: CombatSystem): void {
  const steps = Math.ceil((INTRO_DURATION_MS + 100) / 50);
  for (let i = 0; i < steps; i += 1) {
    sys.step(50, emptyCombatInput(), emptyCombatInput());
  }
  sys.consumeEvents();
}

function advanceMs(
  sys: CombatSystem,
  totalMs: number,
  playerInput = emptyCombatInput(),
  enemyInput = emptyCombatInput(),
): void {
  let rem = totalMs;
  while (rem > 0) {
    const dt = Math.min(25, rem);
    sys.step(dt, playerInput, enemyInput);
    rem -= dt;
  }
}

describe('CombatSystem (Mortal Kombat Engine)', () => {
  it('handles movement, jumping gravity, crouching, and auto-facing', () => {
    const sys = new CombatSystem('scorch', { rng: () => 0.5 });
    advancePastIntro(sys);
    expect(sys.phase).toBe('fighting');

    const startX = sys.player.x;
    advanceMs(sys, 250, { ...emptyCombatInput(), right: true });
    expect(sys.player.x).toBeGreaterThan(startX);

    // Jump rises then returns to arena floor via gravity
    sys.step(16, { ...emptyCombatInput(), up: true }, emptyCombatInput());
    advanceMs(sys, 180);
    expect(sys.player.y).toBeLessThan(ARENA_FLOOR_Y);
    advanceMs(sys, 900);
    expect(sys.player.y).toBe(ARENA_FLOOR_Y);

    // Crouch
    sys.step(20, { ...emptyCombatInput(), down: true }, emptyCombatInput());
    expect(sys.player.state).toBe('crouch');

    // Auto-facing flips when fighters cross over
    sys.player.x = 920;
    sys.enemy.x = 500;
    sys.step(20, emptyCombatInput(), emptyCombatInput());
    expect(sys.player.facing).toBe(-1);
    expect(sys.enemy.facing).toBe(1);
  });

  it('enforces high/mid/low/overhead guard rules', () => {
    const sys = new CombatSystem('scorch', { rng: () => 0.9 });
    advancePastIntro(sys);
    sys.player.x = 600;
    sys.enemy.x = 685;

    // 1. High punch whiffs under crouching opponent
    sys.step(20, { ...emptyCombatInput(), highPunch: true }, { ...emptyCombatInput(), down: true });
    advanceMs(sys, 220, emptyCombatInput(), { ...emptyCombatInput(), down: true });
    expect(sys.enemy.hp).toBe(sys.enemy.maxHp);
    expect(sys.consumeEvents().some((e) => e.type === 'whiff_high')).toBe(true);

    // Let player finish recovery
    advanceMs(sys, 300);

    // 2. Sweep (low) breaks standing block!
    const hpBeforeSweep = sys.enemy.hp;
    sys.step(
      20,
      { ...emptyCombatInput(), down: true, lowKick: true },
      { ...emptyCombatInput(), block: true },
    );
    advanceMs(sys, 240, emptyCombatInput(), { ...emptyCombatInput(), block: true });
    expect(sys.enemy.hp).toBeLessThan(hpBeforeSweep);
    expect(sys.enemy.state).toBe('knockdown');

    // Reset enemy standing
    sys.enemy.state = 'idle';
    sys.enemy.stateTimerMs = 0;
    sys.enemy.y = ARENA_FLOOR_Y;
    advanceMs(sys, 400);

    // 3. Sweep is cleanly blocked by crouch block (only chip damage)
    const hpBeforeCrouchBlock = sys.enemy.hp;
    sys.step(
      20,
      { ...emptyCombatInput(), down: true, lowKick: true },
      { ...emptyCombatInput(), block: true, down: true },
    );
    advanceMs(sys, 260, emptyCombatInput(), { ...emptyCombatInput(), block: true, down: true });
    expect(hpBeforeCrouchBlock - sys.enemy.hp).toBeLessThanOrEqual(2);
    expect(sys.consumeEvents().some((e) => e.type === 'block')).toBe(true);

    // 4. Jump kick (overhead) breaks crouch block!
    advanceMs(sys, 350);
    sys.player.x = 610;
    sys.enemy.x = 685;
    sys.enemy.state = 'crouch_block';
    sys.player.y = ARENA_FLOOR_Y - 70;
    sys.player.vy = 10;
    const hpBeforeOverhead = sys.enemy.hp;
    sys.step(
      20,
      { ...emptyCombatInput(), highKick: true },
      { ...emptyCombatInput(), block: true, down: true },
    );
    advanceMs(sys, 260, emptyCombatInput(), { ...emptyCombatInput(), block: true, down: true });
    expect(sys.enemy.hp).toBeLessThan(hpBeforeOverhead);
  });

  it('launches with uppercut and chains dial-a-combos', () => {
    const sys = new CombatSystem('scorch', { rng: () => 0.1 });
    advancePastIntro(sys);
    sys.player.x = 600;
    sys.enemy.x = 680;

    // Jab -> Low Punch dial-a-combo chain (advance past hitstop into cancel window)
    sys.step(20, { ...emptyCombatInput(), highPunch: true }, emptyCombatInput());
    advanceMs(sys, 180);
    expect(sys.player.comboCount).toBe(1);

    sys.step(20, { ...emptyCombatInput(), lowPunch: true }, emptyCombatInput());
    advanceMs(sys, 220);
    expect(sys.player.comboCount).toBeGreaterThanOrEqual(2);

    // Reset and verify uppercut vertical launch & toasty event
    sys.enemy.state = 'idle';
    sys.enemy.stateTimerMs = 0;
    sys.player.state = 'idle';
    sys.player.activeMove = null;
    sys.consumeEvents();
    sys.step(20, { ...emptyCombatInput(), down: true, highPunch: true }, emptyCombatInput());
    advanceMs(sys, 220);
    expect(sys.enemy.vy).toBeLessThan(0);
    expect(sys.enemy.state).toBe('knockdown');
    expect(sys.consumeEvents().some((e) => e.type === 'toasty')).toBe(true);
  });

  it('executes grapple pull and cryo freeze special moves', () => {
    // 1. Alex Grapple Chain (special_pull) pulls opponent directly in front
    const pullSys = new CombatSystem('scorch', { rng: () => 0.5 });
    advancePastIntro(pullSys);
    pullSys.player.x = 260;
    pullSys.enemy.x = 620;
    pullSys.step(20, { ...emptyCombatInput(), special: true }, emptyCombatInput());
    advanceMs(pullSys, 750);
    expect(pullSys.enemy.x - pullSys.player.x).toBeLessThan(120);
    expect(pullSys.consumeEvents().some((e) => e.type === 'hit' && e.isPull)).toBe(true);

    // 2. Frostbite Cryo Blast (special_freeze) freezes Alex solid
    const freezeSys = new CombatSystem('frostbite', { rng: () => 0.5 });
    advancePastIntro(freezeSys);
    freezeSys.player.x = 300;
    freezeSys.enemy.x = 600;
    freezeSys.step(20, emptyCombatInput(), { ...emptyCombatInput(), special: true });
    advanceMs(freezeSys, 800);
    expect(freezeSys.player.frozenTimerMs).toBeGreaterThan(0);
    expect(freezeSys.player.state).toBe('frozen');
  });

  it('fires X-Ray Super Move at 100% meter for heavy damage', () => {
    const sys = new CombatSystem('ironjaw', { rng: () => 0.5 });
    advancePastIntro(sys);
    sys.player.x = 600;
    sys.enemy.x = 700;
    sys.player.meter = MAX_METER;
    const beforeHp = sys.enemy.hp;

    sys.step(20, { ...emptyCombatInput(), xray: true }, emptyCombatInput());
    advanceMs(sys, 420);
    expect(sys.player.meter).toBeLessThan(MAX_METER);
    expect(beforeHp - sys.enemy.hp).toBeGreaterThanOrEqual(22);
    expect(sys.consumeEvents().some((e) => e.type === 'xray')).toBe(true);
  });

  it('triggers FINISH HIM, Fatality, and Flawless Victory across best-of-3 rounds', () => {
    const sys = new CombatSystem('scorch', { rng: () => 0.9 });
    advancePastIntro(sys);

    // Win Round 1 with full HP (flawless!)
    sys.player.x = 600;
    sys.enemy.x = 670;
    sys.enemy.hp = 5;
    sys.step(20, { ...emptyCombatInput(), highPunch: true }, emptyCombatInput());
    advanceMs(sys, 250);
    expect(sys.player.roundsWon).toBe(1);
    expect(sys.flawlessVictory).toBe(true);

    // Advance into Round 2 fighting
    advanceMs(sys, 4200);
    expect(sys.roundNumber).toBe(2);
    expect(sys.phase).toBe('fighting');

    // Win Round 2 -> enters FINISH HIM!
    sys.player.x = 600;
    sys.enemy.x = 670;
    sys.enemy.hp = 5;
    sys.step(20, { ...emptyCombatInput(), highPunch: true }, emptyCombatInput());
    advanceMs(sys, 250);
    expect(sys.phase).toBe('finish_him');
    expect(sys.enemy.state).toBe('dizzy');

    // Execute FATALITY!
    sys.step(20, { ...emptyCombatInput(), special: true }, emptyCombatInput());
    expect(sys.phase).toBe('fatality_anim');
    expect(sys.performedFatality).toBe(true);

    advanceMs(sys, 2600);
    expect(sys.phase).toBe('match_over');
    const result = sys.buildResult(false);
    expect(result.won).toBe(true);
    expect(result.flawlessVictory).toBe(true);
    expect(result.performedFatality).toBe(true);
    expect(result.injuriesSustained).toHaveLength(0);
    expect(result.rewardCredits).toBe(35 + 15 + 20);
  });

  it('integrates combat victory and knockout extraction with GameState', () => {
    GameState.resetNewGame(false, () => 0.4);
    const startCredits = GameState.credits;
    GameState.inCombat = true;

    // Victory awards credits, loot, and records defeated enemy
    const winRes = GameState.applyCombatResult({
      mode: 'rpg',
      enemyId: 'scorch',
      won: true,
      fled: false,
      playerRounds: 2,
      enemyRounds: 0,
      flawlessVictory: false,
      performedFatality: true,
      performedMercy: false,
      maxCombo: 4,
      playerHpRatio: 0.72,
      injuriesSustained: ['bruise'],
      rewardCredits: 50,
      rewardLoot: [{ itemId: 'scrap_metal', quantity: 2 }],
    });
    expect(winRes.emergencyExtract).toBe(false);
    expect(GameState.inCombat).toBe(false);
    expect(GameState.credits).toBe(startCredits + 50);
    expect(GameState.defeatedEnemyIds.has('scorch')).toBe(true);
    expect(GameState.injuries.some((i) => i.type === 'bruise')).toBe(true);

    // Defeat triggers emergency extraction to Base Camp at 30 HP
    GameState.currentZone = 'rusted_foundry';
    const lossRes = GameState.applyCombatResult({
      mode: 'rpg',
      enemyId: 'volt',
      won: false,
      fled: false,
      playerRounds: 0,
      enemyRounds: 2,
      flawlessVictory: false,
      performedFatality: false,
      performedMercy: false,
      maxCombo: 1,
      playerHpRatio: 0,
      injuriesSustained: [],
      rewardCredits: 0,
      rewardLoot: [],
    });
    expect(lossRes.emergencyExtract).toBe(true);
    expect(GameState.hp).toBe(30);
    expect(GameState.currentZone).toBe('base_camp');
  });
});
