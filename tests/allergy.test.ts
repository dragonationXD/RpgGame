import { describe, expect, it } from 'vitest';
import { FATAL_BLOOD_THRESHOLD_PCT, GameState } from '../src/core/GameState';
import { ALLERGEN_IDS, ALLERGENS } from '../src/data/allergies';
import { AllergySystem, DEFAULT_ALLERGY_COUNT } from '../src/systems/AllergySystem';

describe('AllergySystem & whole-body allergic reactions', () => {
  it('defines 12 diverse allergens across 4 categories with unique item triggers', () => {
    expect(ALLERGEN_IDS).toHaveLength(12);
    const categories = new Set(Object.values(ALLERGENS).map((a) => a.category));
    expect(categories).toEqual(new Set(['environmental', 'food', 'contact', 'insect']));

    const seenItems = new Set<string>();
    for (const def of Object.values(ALLERGENS)) {
      for (const itemId of def.linkedItemIds) {
        expect(seenItems.has(itemId)).toBe(false);
        seenItems.add(itemId);
      }
    }
    expect(seenItems.has('ration_bar')).toBe(false);
    expect(seenItems.has('medkit')).toBe(false);
  });

  it('generates a medical sheet with 4 distinct valid allergens spanning multiple categories', () => {
    const sys = new AllergySystem(() => 0.2);
    const profile = sys.getProfile();

    expect(profile.patientName).toBe('Exek');
    expect(profile.firstName).toBe('Exek');
    expect(profile.lastName).toBe('???');
    expect(profile.age).toBe(15);
    expect(profile.bloodType.length).toBeGreaterThan(0);
    expect(profile.allergies).toHaveLength(DEFAULT_ALLERGY_COUNT);
    expect(DEFAULT_ALLERGY_COUNT).toBe(4);
    expect(new Set(profile.allergies).size).toBe(DEFAULT_ALLERGY_COUNT);
    const cats = new Set(profile.allergies.map((id) => ALLERGENS[id].category));
    expect(cats.size).toBe(4);
    for (const id of profile.allergies) {
      expect(ALLERGEN_IDS).toContain(id);
    }
  });

  it('triggers exposure only for active player allergies (environmental, food, contact, insect)', () => {
    const sys = new AllergySystem();
    sys.setProfile({
      patientName: 'Exek',
      bloodType: 'O+',
      allergies: [
        'pine_pollen',
        'latex',
        'cocoa_allergy',
        'food_dye',
        'caffeine_sensitivity',
        'sawdust_resin',
        'nickel_alloy',
        'wasp_venom',
        'mold_mildew',
      ],
    });

    const pollenDef = sys.checkPatchExposure('pine_pollen');
    expect(pollenDef?.bodyInjury).toBe('allergic_rash');
    expect(pollenDef?.faceInjury).toBe('conjunctivitis');
    expect(sys.checkPatchExposure('rust_dust')).toBeNull();

    expect(sys.checkItemExposure('bandage')?.id).toBe('latex');
    expect(sys.checkItemExposure('work_gloves')?.id).toBe('latex');
    expect(sys.checkItemExposure('med_herb')?.id).toBe('pine_pollen');
    expect(sys.checkItemExposure('chocolate_bar')?.id).toBe('cocoa_allergy');
    expect(sys.checkItemExposure('sweet_candy')?.id).toBe('food_dye');
    expect(sys.checkItemExposure('energy_soda')?.id).toBe('food_dye');
    expect(sys.checkItemExposure('energy_tonic')?.id).toBe('caffeine_sensitivity');
    expect(sys.checkItemExposure('timber_plank')?.id).toBe('sawdust_resin');
    expect(sys.checkItemExposure('silver_watch')?.id).toBe('nickel_alloy');
    expect(sys.checkItemExposure('foreman_harness')?.id).toBe('nickel_alloy');
    expect(sys.checkPatchExposure('wasp_venom')?.category).toBe('insect');
    expect(sys.checkPatchExposure('mold_mildew')?.category).toBe('environmental');
    expect(sys.checkItemExposure('ration_bar')).toBeNull();
  });

  it('applies whole-body AND facial injuries plus HP/stamina loss on allergic reaction', () => {
    GameState.resetNewGame(false, () => 0.1);
    GameState.allergy.setProfile({
      patientName: 'Exek',
      bloodType: 'A+',
      allergies: ['pine_pollen', 'wasp_venom'],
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

  it('kills Exek when blood volume drops to 58% or lower', () => {
    expect(FATAL_BLOOD_THRESHOLD_PCT).toBe(58);
    GameState.resetNewGame(false, () => 0.1);
    GameState.allergy.setProfile({
      patientName: 'Exek',
      bloodType: 'O+',
      allergies: ['wasp_venom'],
    });

    // Dropping to 59% blood is still alive
    const nearFatal = GameState.damagePlayer(41);
    expect(nearFatal.died).toBe(false);
    expect(GameState.getBloodPercent()).toBe(59);
    expect(GameState.isBloodLossFatal()).toBe(false);
    expect(GameState.getSnapshot().isDeadByBloodLoss).toBe(false);

    // Reaching exactly 58% blood is fatal
    const exactFatal = GameState.damagePlayer(1);
    expect(exactFatal.died).toBe(true);
    expect(GameState.getBloodPercent()).toBe(58);
    expect(GameState.isBloodLossFatal()).toBe(true);
    expect(GameState.getSnapshot().bloodPercent).toBe(58);
    expect(GameState.getSnapshot().isDeadByBloodLoss).toBe(true);

    // Allergic reactions crossing <= 58% also return died: true
    GameState.resetNewGame(false, () => 0.1);
    GameState.allergy.setProfile({
      patientName: 'Exek',
      bloodType: 'O+',
      allergies: ['wasp_venom'], // 16 damage each
    });
    expect(GameState.triggerAllergicReaction('wasp_venom').died).toBe(false); // 84%
    expect(GameState.triggerAllergicReaction('wasp_venom').died).toBe(false); // 68%
    const lethalReaction = GameState.triggerAllergicReaction('wasp_venom'); // 52%
    expect(lethalReaction.died).toBe(true);
    expect(GameState.getBloodPercent()).toBe(52);
  });
});
