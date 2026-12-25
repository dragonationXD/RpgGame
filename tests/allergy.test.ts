import { describe, expect, it } from 'vitest';
import { GameState } from '../src/core/GameState';
import { ALLERGEN_IDS } from '../src/data/allergies';
import { AllergySystem, DEFAULT_ALLERGY_COUNT } from '../src/systems/AllergySystem';

describe('AllergySystem & whole-body allergic reactions', () => {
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

    const pollenDef = sys.checkPatchExposure('pine_pollen');
    expect(pollenDef?.bodyInjury).toBe('allergic_rash');
    expect(pollenDef?.faceInjury).toBe('conjunctivitis');
    expect(sys.checkPatchExposure('rust_dust')).toBeNull();

    expect(sys.checkItemExposure('bandage')?.id).toBe('latex');
    expect(sys.checkItemExposure('work_gloves')?.id).toBe('latex');
    expect(sys.checkItemExposure('med_herb')?.id).toBe('pine_pollen');
    expect(sys.checkItemExposure('ration_bar')).toBeNull();
  });

  it('applies whole-body AND facial injuries plus HP/stamina loss on allergic reaction', () => {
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
    expect(react.bodyInjury?.type).toBe('allergic_rash');
    expect(react.bodyInjury?.region).toBe('body');
    expect(react.faceInjury?.type).toBe('conjunctivitis');
    expect(react.faceInjury?.region).toBe('face');
    expect(GameState.getConjunctivitisCount()).toBe(1);
  });
});
