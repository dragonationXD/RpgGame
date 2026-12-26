import type { AllergenCategory, AllergenDefinition, AllergenId, PlayerMedicalSheet } from '../core/types';
import { ALLERGEN_IDS, ALLERGENS, ITEM_ALLERGEN_MAP } from '../data/allergies';

const BLOOD_TYPES = ['O+', 'A+', 'B+', 'AB-', 'O-'];
const ALLERGEN_CATEGORIES: AllergenCategory[] = [
  'environmental',
  'food',
  'contact',
  'insect',
];
export const DEFAULT_ALLERGY_COUNT = 4;

export class AllergySystem {
  private profile: PlayerMedicalSheet;

  constructor(rng: () => number = Math.random) {
    this.profile = this.generateProfile(rng);
  }

  generateProfile(rng: () => number = Math.random): PlayerMedicalSheet {
    const selected: AllergenId[] = [];
    const remaining = [...ALLERGEN_IDS];

    // Pick one allergen from each distinct category first for diverse medical sheets
    const shuffledCategories = [...ALLERGEN_CATEGORIES];
    for (let i = shuffledCategories.length - 1; i > 0; i -= 1) {
      const j = Math.max(0, Math.min(i, Math.floor(rng() * (i + 1))));
      [shuffledCategories[i], shuffledCategories[j]] = [shuffledCategories[j], shuffledCategories[i]];
    }

    for (const cat of shuffledCategories) {
      if (selected.length >= DEFAULT_ALLERGY_COUNT) break;
      const inCat = remaining.filter((id) => ALLERGENS[id].category === cat);
      if (inCat.length === 0) continue;
      const pickIdx = Math.max(0, Math.min(inCat.length - 1, Math.floor(rng() * inCat.length)));
      const picked = inCat[pickIdx];
      selected.push(picked);
      const remIdx = remaining.indexOf(picked);
      if (remIdx >= 0) remaining.splice(remIdx, 1);
    }

    // Fill any remaining slots uniformly from the rest of the pool
    while (selected.length < DEFAULT_ALLERGY_COUNT && remaining.length > 0) {
      const idx = Math.max(0, Math.min(remaining.length - 1, Math.floor(rng() * remaining.length)));
      selected.push(remaining[idx]);
      remaining.splice(idx, 1);
    }

    const bloodIdx = Math.max(
      0,
      Math.min(BLOOD_TYPES.length - 1, Math.floor(rng() * BLOOD_TYPES.length)),
    );

    this.profile = {
      patientName: 'Exek',
      firstName: 'Exek',
      lastName: '???',
      age: 15,
      bloodType: BLOOD_TYPES[bloodIdx],
      allergies: selected,
    };

    return this.getProfile();
  }

  setProfile(
    profile: Pick<PlayerMedicalSheet, 'patientName' | 'bloodType' | 'allergies'> &
      Partial<Pick<PlayerMedicalSheet, 'firstName' | 'lastName' | 'age'>>,
  ): void {
    this.profile = {
      patientName: profile.patientName,
      firstName: profile.firstName ?? profile.patientName,
      lastName: profile.lastName ?? '???',
      age: profile.age ?? 15,
      bloodType: profile.bloodType,
      allergies: [...profile.allergies],
    };
  }

  getProfile(): PlayerMedicalSheet {
    return {
      patientName: this.profile.patientName,
      firstName: this.profile.firstName,
      lastName: this.profile.lastName,
      age: this.profile.age,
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
