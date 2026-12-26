import type { NpcDefinition } from '../core/types';

/**
 * Base Camp NPCs positioned around the central safe camp (tiles 22..36, 17..28).
 * Dr. Clara Morales is an allied camp specialist outside the 5-person field squad.
 */
export const NPCS: NpcDefinition[] = [
  {
    id: 'npc_doctor',
    name: 'Dr. Clara Morales',
    kind: 'doctor',
    roleKey: 'role.doctor',
    greetingKey: 'npc.doctor.greeting',
    spriteKey: 'npc_doctor',
    tileX: 26,
    tileY: 20,
  },
  {
    id: 'npc_mechanic',
    name: 'Elena Vance',
    kind: 'mechanic',
    roleKey: 'role.mechanic',
    greetingKey: 'npc.mechanic.greeting',
    spriteKey: 'npc_mechanic',
    tileX: 31,
    tileY: 20,
  },
  {
    id: 'npc_investigator',
    name: 'Marcus Cole',
    kind: 'investigator',
    roleKey: 'role.investigator',
    greetingKey: 'npc.investigator.greeting',
    spriteKey: 'npc_investigator',
    tileX: 29,
    tileY: 25,
  },
  {
    id: 'npc_merchant_supply',
    name: 'Sofia Reyes',
    kind: 'merchant_supply',
    roleKey: 'role.supply_merchant',
    greetingKey: 'npc.merchant_supply.greeting',
    spriteKey: 'npc_merchant_supply',
    tileX: 25,
    tileY: 25,
    buyCategories: ['material', 'consumable'],
    sellMultiplier: 1.0,
    shopOffers: [
      { itemId: 'bandage', price: 20 },
      { itemId: 'compression_wrap', price: 24 },
      { itemId: 'ration_bar', price: 16 },
      { itemId: 'energy_tonic', price: 32 },
      { itemId: 'medkit', price: 48 },
      { itemId: 'sweet_candy', price: 10 },
      { itemId: 'chocolate_bar', price: 18 },
      { itemId: 'energy_soda', price: 22 },
      { itemId: 'work_gloves', price: 65 },
    ],
  },
  {
    id: 'npc_merchant_intel',
    name: 'Viktor Hale',
    kind: 'merchant_intel',
    roleKey: 'role.intel_merchant',
    greetingKey: 'npc.merchant_intel.greeting',
    spriteKey: 'npc_merchant_intel',
    tileX: 33,
    tileY: 25,
    buyCategories: ['relic'],
    sellMultiplier: 1.4,
    shopOffers: [
      { itemId: 'foreman_harness', price: 85 },
      { itemId: 'battery_cell', price: 36 },
      { itemId: 'scrap_metal', price: 18 },
    ],
    intelOffers: [
      {
        id: 'intel_mateo',
        personId: 'mateo_cruz',
        zoneId: 'sunken_highway',
        price: 25,
        nameKey: 'intel.mateo.name',
        descKey: 'intel.mateo.desc',
      },
      {
        id: 'intel_hannah',
        personId: 'hannah_lind',
        zoneId: 'rusted_foundry',
        price: 30,
        nameKey: 'intel.hannah.name',
        descKey: 'intel.hannah.desc',
      },
      {
        id: 'intel_lucas',
        personId: 'lucas_bennett',
        zoneId: 'whispering_pines',
        price: 25,
        nameKey: 'intel.lucas.name',
        descKey: 'intel.lucas.desc',
      },
      {
        id: 'intel_nadia',
        personId: 'nadia_okafor',
        zoneId: 'dead_signal_ridge',
        price: 35,
        nameKey: 'intel.nadia.name',
        descKey: 'intel.nadia.desc',
      },
      {
        id: 'intel_tomas',
        personId: 'tomas_herrera',
        zoneId: 'quarry_overlook',
        price: 40,
        nameKey: 'intel.tomas.name',
        descKey: 'intel.tomas.desc',
      },
    ],
  },
];

export function getNpcDef(npcId: string): NpcDefinition | undefined {
  return NPCS.find((n) => n.id === npcId);
}
