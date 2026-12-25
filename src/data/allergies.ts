import type { AllergenDefinition, AllergenId } from '../core/types';

export const ALLERGENS: Record<AllergenId, AllergenDefinition> = {
  pine_pollen: {
    id: 'pine_pollen',
    nameKey: 'allergen.pine_pollen.name',
    descKey: 'allergen.pine_pollen.desc',
    triggersKey: 'allergen.pine_pollen.triggers',
    linkedItemIds: ['med_herb'],
    bodyInjury: 'allergic_rash',
    faceInjury: 'conjunctivitis',
    damage: 12,
    staminaLoss: 8,
    color: '#e8cf54',
  },
  rust_dust: {
    id: 'rust_dust',
    nameKey: 'allergen.rust_dust.name',
    descKey: 'allergen.rust_dust.desc',
    triggersKey: 'allergen.rust_dust.triggers',
    linkedItemIds: ['scrap_metal'],
    bodyInjury: 'allergic_rash',
    faceInjury: 'scratch',
    damage: 12,
    staminaLoss: 8,
    color: '#c96f43',
  },
  toxic_spores: {
    id: 'toxic_spores',
    nameKey: 'allergen.toxic_spores.name',
    descKey: 'allergen.toxic_spores.desc',
    triggersKey: 'allergen.toxic_spores.triggers',
    linkedItemIds: [],
    bodyInjury: 'contusion',
    faceInjury: 'bruise',
    damage: 14,
    staminaLoss: 10,
    color: '#9d6de8',
  },
  latex: {
    id: 'latex',
    nameKey: 'allergen.latex.name',
    descKey: 'allergen.latex.desc',
    triggersKey: 'allergen.latex.triggers',
    linkedItemIds: ['bandage', 'work_gloves'],
    bodyInjury: 'burn',
    faceInjury: 'face_burn',
    damage: 12,
    staminaLoss: 8,
    color: '#e6e8f0',
  },
  chemical_fumes: {
    id: 'chemical_fumes',
    nameKey: 'allergen.chemical_fumes.name',
    descKey: 'allergen.chemical_fumes.desc',
    triggersKey: 'allergen.chemical_fumes.triggers',
    linkedItemIds: ['battery_cell'],
    bodyInjury: 'allergic_rash',
    faceInjury: 'conjunctivitis',
    damage: 14,
    staminaLoss: 10,
    color: '#67d96c',
  },
};

export const ALLERGEN_IDS: AllergenId[] = Object.keys(ALLERGENS) as AllergenId[];

export const ITEM_ALLERGEN_MAP: Record<string, AllergenId> = {};
for (const def of Object.values(ALLERGENS)) {
  for (const itemId of def.linkedItemIds) {
    ITEM_ALLERGEN_MAP[itemId] = def.id;
  }
}

export function getAllergenDef(id: AllergenId): AllergenDefinition {
  return ALLERGENS[id];
}
