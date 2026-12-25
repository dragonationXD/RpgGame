import { describe, expect, it } from 'vitest';
import { GameState } from '../src/core/GameState';
import { ALLERGEN_IDS } from '../src/data/allergies';
import { AllergySystem, DEFAULT_ALLERGY_COUNT } from '../src/systems/AllergySystem';

describe('AllergySystem & allergic reactions', () => {
  it('generates a medical sheet with distinct valid allergens and a blood type', () => {
    const sys = new AllergySystem(() => 0.2);
    const profile = sys.getProfile();

    expect(profile.patientName).toBe('Alex Mercer');
    expect(profile.bloodType.length).toBeGreaterThan(0);
    expect(profile.allergies).toHaveLength(DEFAULT_ALLERGY_COUNT);
    expect(new Set(profile.allergies).size).toBe(DEFAULT_ALLERGY_COUNT);
    for (const id of profile.allergies) {
      expect(ALLERGEN_IDS).toContain(id);
    }
  });

  it('triggers exposure only for active player allergies (patches and items)', () => {
    const sys = new AllergySystem();
    sys.setProfile({
      patientName: 'Alex Mercer',
      bloodType: 'O+',
      allergies: ['pine_pollen', 'latex'],
    });

    expect(sys.checkPatchExposure('pine_pollen')?.reactionInjury).toBe('conjunctivitis');
    expect(sys.checkPatchExposure('rust_dust')).toBeNull();

    expect(sys.checkItemExposure('bandage')?.id).toBe('latex');
    expect(sys.checkItemExposure('work_gloves')?.id).toBe('latex');
    expect(sys.checkItemExposure('med_herb')?.id).toBe('pine_pollen');
    expect(sys.checkItemExposure('ration_bar')).toBeNull();
  });

  it('applies HP damage, stamina loss, and facial injury on allergic reaction in GameState', () => {
    GameState.resetNewGame(false, () => 0.1);
    GameState.allergy.setProfile({
      patientName: 'Alex Mercer',
      bloodType: 'A+',
      allergies: ['pine_pollen'],
    });
    GameState.injuries = [];
    const hpBefore = GameState.hp;
    const stBefore = GameState.stamina;

    const nonReact = GameState.triggerAllergicReaction('toxic_spores');
    expect(nonReact.triggered).toBe(false);
    expect(GameState.hp).toBe(hpBefore);

    const react = GameState.triggerAllergicReaction('pine_pollen');
    expect(react.triggered).toBe(true);
    expect(GameState.hp).toBeLessThan(hpBefore);
    expect(GameState.stamina).toBeLessThan(stBefore);
    expect(react.injury?.type).toBe('conjunctivitis');
    expect(react.injury?.region).toBe('face');
  });
});
