import { describe, expect, it } from 'vitest';
import { FATAL_BLOOD_THRESHOLD_PCT, GameState } from '../src/core/GameState';
import { HealthSystem, LIMB_STUMP_BLEED_RATE } from '../src/systems/HealthSystem';

describe('HealthSystem (Hemorrhage, Natural Scarring & Bandaging)', () => {
  it('marks open wounds as bleeding while blunt/eye/dental conditions do not bleed', () => {
    GameState.resetNewGame(false);
    const lac = GameState.addInjury('laceration', 1)!;
    const shr = GameState.addInjury('shrapnel', 1)!;
    const cont = GameState.addInjury('contusion', 1)!;
    const eye = GameState.addInjury('conjunctivitis', 1)!;
    const cav = GameState.addInjury('cavity', 1)!;

    expect(lac.bleedState).toBe('bleeding');
    expect(lac.bleedRatePerSec).toBeGreaterThan(0);
    expect(shr.bleedState).toBe('bleeding');
    expect(cont.bleedState).toBe('none');
    expect(eye.bleedState).toBe('none');
    expect(cav.bleedState).toBe('none');

    expect(GameState.health.getActiveBleedCount(GameState.injuries, GameState.limbBleeds)).toBe(2);
    const hpBefore = GameState.hp;
    const tick = GameState.tickFieldHealth(2, false);
    expect(tick.bloodLost).toBeGreaterThan(0);
    expect(GameState.hp).toBeLessThan(hpBefore);
  });

  it('bleeds from lost limb stumps until bandaged, scarred, or replaced with a prosthetic', () => {
    GameState.resetNewGame(false);
    GameState.credits = 120;
    GameState.addLimbLoss('left_leg', true);

    expect(GameState.limbBleeds).toHaveLength(1);
    expect(GameState.limbBleeds[0].part).toBe('left_leg');
    expect(GameState.limbBleeds[0].bleedState).toBe('bleeding');
    expect(GameState.limbBleeds[0].bleedRatePerSec).toBe(LIMB_STUMP_BLEED_RATE);

    const hpBefore = GameState.hp;
    GameState.tickFieldHealth(3, false);
    expect(GameState.hp).toBeLessThan(hpBefore - 3);

    // Installing metal prosthetic seals the stump and removes active bleed
    expect(GameState.buyProstheticLimb('left_leg')).toBe(true);
    expect(GameState.limbBleeds).toHaveLength(0);
    expect(GameState.health.getActiveBleedCount(GameState.injuries, GameState.limbBleeds)).toBe(0);
  });

  it('naturally scars over faster while resting at Base Camp and stops blood loss', () => {
    const sys = new HealthSystem();
    const injField = sys.attachInjuryBleed({
      id: 'i1',
      type: 'scratch',
      severity: 1,
      bodyZoneKey: 'bodyZone.left_cheek',
      region: 'face',
    });
    const injCamp = sys.attachInjuryBleed({
      id: 'i2',
      type: 'scratch',
      severity: 1,
      bodyZoneKey: 'bodyZone.right_cheek',
      region: 'face',
    });

    const moveTick = sys.tick({
      dt: 5,
      hp: 100,
      maxHp: 100,
      injuries: [injField],
      limbBleeds: [],
      isMoving: true,
      inBaseCamp: false,
    });
    const restTick = sys.tick({
      dt: 5,
      hp: 100,
      maxHp: 100,
      injuries: [injCamp],
      limbBleeds: [],
      isMoving: false,
      inBaseCamp: true,
    });

    expect(injCamp.scarProgress!).toBeGreaterThan(injField.scarProgress!);
    expect(moveTick.bloodLost).toBeGreaterThan(restTick.bloodLost);

    // Finish scarring at Base Camp
    const finish = sys.tick({
      dt: 20,
      hp: restTick.nextHp,
      maxHp: 100,
      injuries: [injCamp],
      limbBleeds: [],
      isMoving: false,
      inBaseCamp: true,
    });
    expect(injCamp.bleedState).toBe('scarred');
    expect(finish.newlyScarredInjuries).toHaveLength(1);

    // No further blood loss after scarring; slight regen while resting at camp
    const afterScar = sys.tick({
      dt: 5,
      hp: finish.nextHp,
      maxHp: 100,
      injuries: [injCamp],
      limbBleeds: [],
      isMoving: false,
      inBaseCamp: true,
    });
    expect(afterScar.bloodLost).toBe(0);
    expect(afterScar.bloodRegenerated).toBeGreaterThan(0);
  });

  it('halts hemorrhage immediately when bandaging a wound or using compression_wrap', () => {
    GameState.resetNewGame(false);
    GameState.allergy.setProfile({
      patientName: 'Exek',
      bloodType: 'O+',
      allergies: ['latex'], // Prefers latex-free compression_wrap when targeting!
    });
    GameState.hp = 85;
    const lac = GameState.addInjury('laceration', 1)!;
    const wrapsBefore = GameState.inventory.getCount('compression_wrap');
    expect(wrapsBefore).toBeGreaterThan(0);

    const res = GameState.bandageTarget({ kind: 'injury', id: lac.id });
    expect(res.applied).toBe(true);
    expect(res.itemUsed).toBe('compression_wrap');
    expect(res.allergicTo).toBeUndefined();
    expect(lac.bleedState).toBe('bandaged');
    expect(GameState.hp).toBe(97);
    expect(GameState.inventory.getCount('compression_wrap')).toBe(wrapsBefore - 1);

    const postTick = GameState.tickFieldHealth(10, false);
    expect(postTick.bloodLost).toBe(0);
  });

  it('stops all active bleeds when using a medkit', () => {
    GameState.resetNewGame(false);
    GameState.inventory.addItem('medkit', 1);
    GameState.hp = 70;
    const w1 = GameState.addInjury('laceration', 1)!;
    const w2 = GameState.addInjury('shrapnel', 1)!;
    GameState.addLimbLoss('left_leg', true);

    const useRes = GameState.useItem('medkit');
    expect(useRes.used).toBe(true);
    expect(useRes.bandagedCount).toBe(3);
    expect(w1.bleedState).toBe('bandaged');
    expect(w2.bleedState).toBe('bandaged');
    expect(GameState.limbBleeds[0].bleedState).toBe('bandaged');
  });

  it('triggers fatal blood-loss death when unchecked hemorrhage reaches 58% or lower', () => {
    GameState.resetNewGame(false);
    GameState.hp = 62;
    GameState.addLimbLoss('left_arm', true); // 1.1 %/sec

    const tick = GameState.tickFieldHealth(5, false);
    expect(tick.died).toBe(true);
    expect(GameState.getBloodPercent()).toBeLessThanOrEqual(FATAL_BLOOD_THRESHOLD_PCT);
    expect(GameState.isBloodLossFatal()).toBe(true);
  });
});
