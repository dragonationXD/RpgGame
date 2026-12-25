import type { AllergenDefinition, AllergenId } from '../core/types';

export const ALLERGENS: Record<AllergenId, AllergenDefinition> = {
  // Environmental
  pine_pollen: {
    id: 'pine_pollen',
    category: 'environmental',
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
    category: 'environmental',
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
    category: 'environmental',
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
  chemical_fumes: {
    id: 'chemical_fumes',
    category: 'environmental',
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
  mold_mildew: {
    id: 'mold_mildew',
    category: 'environmental',
    nameKey: 'allergen.mold_mildew.name',
    descKey: 'allergen.mold_mildew.desc',
    triggersKey: 'allergen.mold_mildew.triggers',
    linkedItemIds: [],
    bodyInjury: 'allergic_rash',
    faceInjury: 'conjunctivitis',
    damage: 13,
    staminaLoss: 11,
    color: '#528f68',
  },

  // Contact
  latex: {
    id: 'latex',
    category: 'contact',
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
  sawdust_resin: {
    id: 'sawdust_resin',
    category: 'contact',
    nameKey: 'allergen.sawdust_resin.name',
    descKey: 'allergen.sawdust_resin.desc',
    triggersKey: 'allergen.sawdust_resin.triggers',
    linkedItemIds: ['timber_plank'],
    bodyInjury: 'laceration',
    faceInjury: 'scratch',
    damage: 11,
    staminaLoss: 8,
    color: '#c48d4f',
  },
  nickel_alloy: {
    id: 'nickel_alloy',
    category: 'contact',
    nameKey: 'allergen.nickel_alloy.name',
    descKey: 'allergen.nickel_alloy.desc',
    triggersKey: 'allergen.nickel_alloy.triggers',
    linkedItemIds: ['silver_watch', 'foreman_harness'],
    bodyInjury: 'burn',
    faceInjury: 'face_burn',
    damage: 12,
    staminaLoss: 7,
    color: '#94a3b8',
  },

  // Food & Consumable
  cocoa_allergy: {
    id: 'cocoa_allergy',
    category: 'food',
    nameKey: 'allergen.cocoa_allergy.name',
    descKey: 'allergen.cocoa_allergy.desc',
    triggersKey: 'allergen.cocoa_allergy.triggers',
    linkedItemIds: ['chocolate_bar'],
    bodyInjury: 'allergic_rash',
    faceInjury: 'bruise',
    damage: 11,
    staminaLoss: 9,
    color: '#b06d43',
  },
  food_dye: {
    id: 'food_dye',
    category: 'food',
    nameKey: 'allergen.food_dye.name',
    descKey: 'allergen.food_dye.desc',
    triggersKey: 'allergen.food_dye.triggers',
    linkedItemIds: ['sweet_candy', 'energy_soda'],
    bodyInjury: 'allergic_rash',
    faceInjury: 'scratch',
    damage: 10,
    staminaLoss: 8,
    color: '#f2709c',
  },
  caffeine_sensitivity: {
    id: 'caffeine_sensitivity',
    category: 'food',
    nameKey: 'allergen.caffeine_sensitivity.name',
    descKey: 'allergen.caffeine_sensitivity.desc',
    triggersKey: 'allergen.caffeine_sensitivity.triggers',
    linkedItemIds: ['energy_tonic'],
    bodyInjury: 'contusion',
    faceInjury: 'conjunctivitis',
    damage: 13,
    staminaLoss: 12,
    color: '#38e8ff',
  },

  // Insect / Venom
  wasp_venom: {
    id: 'wasp_venom',
    category: 'insect',
    nameKey: 'allergen.wasp_venom.name',
    descKey: 'allergen.wasp_venom.desc',
    triggersKey: 'allergen.wasp_venom.triggers',
    linkedItemIds: [],
    bodyInjury: 'contusion',
    faceInjury: 'bruise',
    damage: 16,
    staminaLoss: 12,
    color: '#facc15',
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
