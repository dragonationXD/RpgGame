import type { NpcDefinition } from '../core/types';

/**
 * Squad NPCs live in the Apartment HQ (Level 1) before deployment and scatter
 * across distinct Valley zones during the mission to investigate leads.
 * Dr. Clara Morales is NOT in the apartment or the field mission — she operates
 * exclusively out of her own Clinic in town (accessible from the apartment door
 * or the squad transport van).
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
    inFieldMission: false,
  },
  {
    id: 'npc_mechanic',
    name: 'Elena Vance',
    kind: 'mechanic',
    roleKey: 'role.mechanic',
    greetingKey: 'npc.mechanic.greeting',
    aptGreetingKey: 'npc.mechanic.aptGreeting',
    spriteKey: 'npc_mechanic',
    aptTileX: 5,
    aptTileY: 6,
    tileX: 39,
    tileY: 11,
    inFieldMission: true,
    fieldZoneId: 'rusted_foundry',
    fieldLeadPersonId: 'hannah_lind',
    fieldReportKey: 'npc.mechanic.fieldReport',
  },
  {
    id: 'npc_investigator',
    name: 'Valeria Cole',
    kind: 'investigator',
    roleKey: 'role.investigator',
    greetingKey: 'npc.investigator.greeting',
    aptGreetingKey: 'npc.investigator.aptGreeting',
    spriteKey: 'npc_investigator',
    aptTileX: 13,
    aptTileY: 7,
    tileX: 18,
    tileY: 16,
    inFieldMission: true,
    fieldZoneId: 'sunken_highway',
    fieldLeadPersonId: 'mateo_cruz',
    fieldReportKey: 'npc.investigator.fieldReport',
  },
  {
    id: 'npc_merchant_supply',
    name: 'Sofia Reyes',
    kind: 'merchant_supply',
    roleKey: 'role.supply_merchant',
    greetingKey: 'npc.merchant_supply.greeting',
    aptGreetingKey: 'npc.merchant_supply.aptGreeting',
    spriteKey: 'npc_merchant_supply',
    aptTileX: 20,
    aptTileY: 6,
    tileX: 21,
    tileY: 30,
    inFieldMission: true,
    fieldZoneId: 'whispering_pines',
    fieldLeadPersonId: 'lucas_bennett',
    fieldReportKey: 'npc.merchant_supply.fieldReport',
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
    aptGreetingKey: 'npc.merchant_intel.aptGreeting',
    spriteKey: 'npc_merchant_intel',
    aptTileX: 20,
    aptTileY: 13,
    tileX: 39,
    tileY: 29,
    inFieldMission: true,
    fieldZoneId: 'dead_signal_ridge',
    fieldLeadPersonId: 'nadia_okafor',
    fieldReportKey: 'npc.merchant_intel.fieldReport',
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

export const APARTMENT_NPCS: NpcDefinition[] = NPCS.filter(
  (n) => n.aptTileX !== undefined && n.aptTileY !== undefined,
);

export const FIELD_MISSION_NPCS: NpcDefinition[] = NPCS.filter((n) => n.inFieldMission);

export function getNpcDef(npcId: string): NpcDefinition | undefined {
  return NPCS.find((n) => n.id === npcId);
}
