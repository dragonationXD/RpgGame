import type { AllergenDefinition, AllergenId, PlayerMedicalSheet } from '../core/types';
import { ALLERGEN_IDS, ALLERGENS, ITEM_ALLERGEN_MAP } from '../data/allergies';

const BLOOD_TYPES = ['O+', 'A+', 'B+', 'AB-', 'O-'];
export const DEFAULT_ALLERGY_COUNT = 3;

export class AllergySystem {
  private profile: PlayerMedicalSheet;

  constructor(rng: () => number = Math.random) {
    this.profile = this.generateProfile(rng);
  }

  generateProfile(rng: () => number = Math.random): PlayerMedicalSheet {
    const pool = [...ALLERGEN_IDS];
    const selected: AllergenId[] = [];

    for (let i = 0; i < DEFAULT_ALLERGY_COUNT && pool.length > 0; i += 1) {
      const idx = Math.floor(rng() * pool.length);
      const safeIdx = Math.max(0, Math.min(pool.length - 1, idx));
      selected.push(pool[safeIdx]);
      pool.splice(safeIdx, 1);
    }

    const bloodIdx = Math.max(
      0,
      Math.min(BLOOD_TYPES.length - 1, Math.floor(rng() * BLOOD_TYPES.length)),
    );

    this.profile = {
      patientName: 'Alex Mercer',
      bloodType: BLOOD_TYPES[bloodIdx],
      allergies: selected,
    };

    return this.getProfile();
  }

  setProfile(profile: PlayerMedicalSheet): void {
    this.profile = {
      patientName: profile.patientName,
      bloodType: profile.bloodType,
      allergies: [...profile.allergies],
    };
  }

  getProfile(): PlayerMedicalSheet {
    return {
      patientName: this.profile.patientName,
      bloodType: this.profile.bloodType,
      allergies: [...this.profile.allergies],
    };
  }

  isAllergicTo(allergenId: AllergenId): boolean {
    return this.profile.allergies.includes(allergenId);
  }

  getAllergenForItem(itemId: string): AllergenId | null {
    return ITEM_ALLERGEN_MAP[itemId] ?? null;
  }

  checkPatchExposure(allergenId: AllergenId): AllergenDefinition | null {
    if (!this.isAllergicTo(allergenId)) return null;
    return ALLERGENS[allergenId];
  }

  checkItemExposure(itemId: string): AllergenDefinition | null {
    const allergenId = this.getAllergenForItem(itemId);
    if (!allergenId || !this.isAllergicTo(allergenId)) return null;
    return ALLERGENS[allergenId];
  }
}
