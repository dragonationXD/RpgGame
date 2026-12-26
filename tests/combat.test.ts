import { describe, expect, it } from 'vitest';
import { GameState } from '../src/core/GameState';
import { CombatSystem, MAX_ATB, MAX_LIMIT } from '../src/systems/CombatSystem';

function chargeUntilHeroReady(sys: CombatSystem, targetHeroId?: string): void {
  for (let i = 0; i < 120; i += 1) {
    if (sys.phase === 'awaiting_command') {
      const hero = sys.getActiveHero();
      if (!targetHeroId || hero?.id === targetHeroId) return;
      sys.executeDefend();
    }
    sys.step(100);
  }
}

describe('CombatSystem (Final Fantasy ATB Strategic RPG)', () => {
  it('charges ATB gauges, pauses in Wait mode, and accelerates with Haste', () => {
    const sys = new CombatSystem('scorch', { rng: () => 0.9 });
    expect(sys.phase).toBe('atb_charging');

    const initAtb = sys.heroes[0].atb;
    sys.step(100);
    expect(sys.heroes[0].atb).toBeGreaterThan(initAtb);

    // Advance until first hero is ready -> Wait mode pauses ATB!
    chargeUntilHeroReady(sys);
    expect(sys.phase).toBe('awaiting_command');
    const pausedEnemyAtb = sys.enemies[0].atb;
    sys.step(500);
    expect(sys.enemies[0].atb).toBe(pausedEnemyAtb);

    // Haste makes ATB charge noticeably faster
    const a = new CombatSystem('scorch', { rng: () => 0.9 });
    const b = new CombatSystem('scorch', { rng: () => 0.9 });
    a.heroes[0].atb = 0;
    b.heroes[0].atb = 0;
    b.heroes[0].statuses.haste = 3;
    a.step(100);
    b.step(100);
    expect(b.heroes[0].atb).toBeGreaterThan(a.heroes[0].atb);
  });

  it('exploits elemental weaknesses (1.6x + ATB delay), resistances (0.5x), and Libra Scan', () => {
    const sys = new CombatSystem('scorch', { rng: () => 0.9 }); // weak: cryo, resists: fire
    const boss = sys.enemies[0];
    boss.atb = 60;

    // Elena casts Thermal Torch (resisted fire) vs Cryo Coolant (weak cryo)
    chargeUntilHeroReady(sys, 'elena');
    const hpBeforeFire = boss.hp;
    expect(sys.executeSkill('thermal_torch', boss.uid)).toBe(true);
    const fireDmg = hpBeforeFire - boss.hp;

    chargeUntilHeroReady(sys, 'elena');
    const atbBeforeCryo = boss.atb;
    const hpBeforeCryo = boss.hp;
    expect(sys.executeSkill('cryo_coolant', boss.uid)).toBe(true);
    const cryoDmg = hpBeforeCryo - boss.hp;
    expect(cryoDmg).toBeGreaterThan(fireDmg * 2);
    expect(sys.weaknessesHit).toBe(1);
    expect(boss.atb).toBeLessThanOrEqual(atbBeforeCryo + 10);

    // Marcus uses Libra Scan -> reveals weaknesses & boosts follow-up damage
    chargeUntilHeroReady(sys, 'marcus');
    expect(sys.executeSkill('libra_scan', boss.uid)).toBe(true);
    expect(boss.scanned).toBe(true);
  });

  it('supports squad buffs, AoE attacks, Armor Break, healing, and Blind', () => {
    const sys = new CombatSystem('frostbite', { rng: () => 0.9 });
    const [boss, drone] = sys.enemies;

    // Alex: Heavy Breaker inflicts Armor Break
    chargeUntilHeroReady(sys, 'alex');
    expect(sys.executeSkill('heavy_breaker', boss.uid)).toBe(true);
    expect(boss.statuses.armor_break).toBeGreaterThan(0);

    // Alex: Seismic Slam hits all enemies
    const bossHp = boss.hp;
    const droneHp = drone.hp;
    chargeUntilHeroReady(sys, 'alex');
    expect(sys.executeSkill('seismic_slam')).toBe(true);
    expect(boss.hp).toBeLessThan(bossHp);
    expect(drone.hp).toBeLessThan(droneHp);

    // Elena: Med-Spray heals all wounded allies
    sys.heroes[0].hp = 40;
    sys.heroes[1].hp = 40;
    chargeUntilHeroReady(sys, 'elena');
    expect(sys.executeSkill('med_spray')).toBe(true);
    expect(sys.heroes[0].hp).toBe(76);
    expect(sys.heroes[1].hp).toBe(76);

    // Marcus: Rally Squad grants Haste + ATK+
    chargeUntilHeroReady(sys, 'marcus');
    expect(sys.executeSkill('rally_squad')).toBe(true);
    expect(sys.heroes[0].statuses.haste).toBeGreaterThan(0);
    expect(sys.heroes[0].statuses.atk_up).toBeGreaterThan(0);
  });

  it('handles Defend stance damage reduction, SP gain, and Frozen turn skip', () => {
    const sys = new CombatSystem('scorch', { rng: () => 0.9 });
    chargeUntilHeroReady(sys, 'alex');
    sys.heroes[0].sp = 10;
    expect(sys.executeDefend()).toBe(true);
    expect(sys.heroes[0].statuses.defending).toBeGreaterThan(0);
    expect(sys.heroes[0].sp).toBe(15);

    // Frozen enemy skips its turn cleanly
    const boss = sys.enemies[0];
    boss.statuses.frozen = 1;
    boss.atb = MAX_ATB;
    sys.heroes.forEach((h) => { h.atb = 0; });
    sys.phase = 'atb_charging';
    sys.step(10);
    expect(boss.atb).toBe(0);
    expect(boss.statuses.frozen).toBeUndefined();
  });

  it('executes Limit Break at 100% gauge and wins encounter', () => {
    const sys = new CombatSystem('scorch', { rng: () => 0.9 });
    chargeUntilHeroReady(sys, 'alex');
    sys.heroes[0].limit = MAX_LIMIT;
    const boss = sys.enemies[0];
    const hpBefore = boss.hp;
    expect(sys.executeSkill('limit_overdrive', boss.uid)).toBe(true);
    expect(sys.heroes[0].limit).toBe(0);
    expect(sys.limitBreaksUsed).toBe(1);
    expect(hpBefore - boss.hp).toBeGreaterThanOrEqual(45);

    // Knock out remaining enemies to trigger victory
    sys.enemies.forEach((e) => { e.hp = 1; });
    chargeUntilHeroReady(sys, 'alex');
    expect(sys.executeSkill('seismic_slam')).toBe(true);
    expect(sys.phase).toBe('victory');
    expect(sys.buildResult().won).toBe(true);
  });

  it('uses inventory items in battle and deducts them in GameState.applyCombatResult', () => {
    GameState.resetNewGame(false);
    const rationsBefore = GameState.inventory.getCount('ration_bar');
    expect(rationsBefore).toBeGreaterThan(0);

    const sys = new CombatSystem('scorch', {
      inventorySlots: GameState.inventory.getSlots(),
      rng: () => 0.9,
    });
    sys.heroes[0].sp = 2;
    chargeUntilHeroReady(sys, 'alex');
    expect(sys.executeItem('ration_bar', sys.heroes[0].uid)).toBe(true);
    expect(sys.heroes[0].sp).toBe(24);

    sys.enemies.forEach((e) => { e.hp = 1; });
    chargeUntilHeroReady(sys, 'alex');
    sys.executeSkill('seismic_slam');
    const result = sys.buildResult();
    expect(result.consumedItems).toEqual([{ itemId: 'ration_bar', quantity: 1 }]);

    GameState.applyCombatResult(result);
    expect(GameState.inventory.getCount('ration_bar')).toBe(rationsBefore - 1);
    expect(GameState.defeatedEnemyIds.has('scorch')).toBe(true);
  });
});
