import { describe, expect, it } from 'vitest';
import { GameState } from '../src/core/GameState';
import { DUAL_LEGS_BUNDLE_PRICE } from '../src/data/party';
import { WORLD_OBSTACLES } from '../src/data/worldMap';
import { CombatSystem } from '../src/systems/CombatSystem';

describe('Mechanic Metal Prosthetics Workshop', () => {
  it('restores and upgrades speed when buying the dual metal legs pack after losing both legs', () => {
    GameState.resetNewGame(false);
    GameState.credits = 100;
    GameState.permanentLosses.lostLimbs = ['left_leg', 'right_leg'];

    expect(GameState.getMovementSpeedMultiplier()).toBeCloseTo(0.42, 2);

    // Insufficient credits check
    GameState.credits = 50;
    expect(GameState.buyDualMetalLegs()).toBe(false);
    expect(GameState.permanentLosses.lostLimbs).toEqual(['left_leg', 'right_leg']);

    // Buy dual bundle with enough credits
    GameState.credits = 100;
    expect(GameState.buyDualMetalLegs()).toBe(true);
    expect(GameState.credits).toBe(100 - DUAL_LEGS_BUNDLE_PRICE);
    expect(GameState.permanentLosses.lostLimbs).toEqual([]);
    expect(GameState.prostheticLimbs).toEqual(['left_leg', 'right_leg']);
    expect(GameState.getSnapshot().prostheticLimbs).toEqual(['left_leg', 'right_leg']);
    expect(GameState.getMovementSpeedMultiplier()).toBeCloseTo(1.1, 2);

    // Cannot buy again once replaced
    expect(GameState.buyDualMetalLegs()).toBe(false);
  });

  it('buys individual metal limbs, rejects intact limbs, and improves labor efficiency', () => {
    GameState.resetNewGame(false);
    GameState.credits = 120;

    // Cannot buy prosthetic for intact limb
    expect(GameState.buyProstheticLimb('left_arm')).toBe(false);
    expect(GameState.buyProstheticLimb('left_leg')).toBe(false);

    GameState.permanentLosses.lostLimbs = ['left_leg', 'left_arm'];
    const obs = WORLD_OBSTACLES[0];
    const penaltyCost = GameState.labor.previewObstacle(
      obs,
      100,
      GameState.party,
      {},
      GameState.permanentLosses.lostLimbs,
      GameState.prostheticLimbs,
    ).staminaCost;
    const penaltyDuration = GameState.getLaborDurationMultiplier();

    expect(GameState.buyProstheticLimb('left_arm')).toBe(true);
    expect(GameState.credits).toBe(75);
    expect(GameState.permanentLosses.lostLimbs).toEqual(['left_leg']);
    expect(GameState.prostheticLimbs).toEqual(['left_arm']);

    const upgradedCost = GameState.labor.previewObstacle(
      obs,
      100,
      GameState.party,
      {},
      GameState.permanentLosses.lostLimbs,
      GameState.prostheticLimbs,
    ).staminaCost;
    expect(upgradedCost).toBeLessThan(penaltyCost);
    expect(GameState.getLaborDurationMultiplier()).toBeLessThan(penaltyDuration);
    expect(GameState.getLaborDurationMultiplier()).toBeCloseTo(0.92, 2);

    // Replace left leg individually
    expect(GameState.buyProstheticLimb('left_leg')).toBe(true);
    expect(GameState.credits).toBe(30);
    expect(GameState.getMovementSpeedMultiplier()).toBeCloseTo(1.05, 2);
  });

  it('grants combat bonuses and protects prosthetic limbs from biological injuries', () => {
    GameState.resetNewGame(false);
    GameState.prostheticLimbs = ['left_leg', 'right_leg', 'left_arm', 'right_arm'];

    const combat = new CombatSystem('scorch', {
      toolTier: 1,
      prostheticLimbs: GameState.prostheticLimbs,
    });
    expect(combat.player.powerMultiplier).toBeCloseTo(1.12, 2);
    expect(combat.player.speedMultiplier).toBeCloseTo(1.08, 2);

    // All new body injuries should avoid the 4 metal limbs and land on vital torso zones
    const metalZoneKeys = new Set([
      'bodyZone.left_leg',
      'bodyZone.right_leg',
      'bodyZone.left_arm',
      'bodyZone.right_arm',
    ]);
    for (let i = 0; i < 4; i += 1) {
      const inj = GameState.addInjury('laceration', 1);
      expect(inj).not.toBeNull();
      expect(metalZoneKeys.has(inj!.bodyZoneKey)).toBe(false);
    }
  });
});
