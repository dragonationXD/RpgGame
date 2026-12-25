import type { PartyMember, UpgradeRecipe } from '../core/types';

/**
 * The 5-person expedition squad:
 * 1. Alex Mercer — Player (Physical Labor Specialist)
 * 2. Elena Vance — Mechanic
 * 3. Marcus Cole — Investigator
 * 4. Sofia Reyes — Supply Merchant
 * 5. Viktor Hale — Salvage & Intel Merchant
 */
export const PARTY_MEMBERS: PartyMember[] = [
  {
    id: 'player',
    name: 'Alex Mercer',
    role: 'physical_specialist',
    roleKey: 'role.physical_specialist',
    bioKey: 'member.player.bio',
    perkKey: 'member.player.perk',
    spriteKey: 'player',
    isPlayer: true,
    accentColor: '#57d6be',
  },
  {
    id: 'mechanic',
    name: 'Elena Vance',
    role: 'mechanic',
    roleKey: 'role.mechanic',
    bioKey: 'member.mechanic.bio',
    perkKey: 'member.mechanic.perk',
    spriteKey: 'npc_mechanic',
    isPlayer: false,
    accentColor: '#f2994a',
  },
  {
    id: 'investigator',
    name: 'Marcus Cole',
    role: 'investigator',
    roleKey: 'role.investigator',
    bioKey: 'member.investigator.bio',
    perkKey: 'member.investigator.perk',
    spriteKey: 'npc_investigator',
    isPlayer: false,
    accentColor: '#6aa9f5',
  },
  {
    id: 'merchant_supply',
    name: 'Sofia Reyes',
    role: 'supply_merchant',
    roleKey: 'role.supply_merchant',
    bioKey: 'member.merchant_supply.bio',
    perkKey: 'member.merchant_supply.perk',
    spriteKey: 'npc_merchant_supply',
    isPlayer: false,
    accentColor: '#58cf85',
  },
  {
    id: 'merchant_intel',
    name: 'Viktor Hale',
    role: 'intel_merchant',
    roleKey: 'role.intel_merchant',
    bioKey: 'member.merchant_intel.bio',
    perkKey: 'member.merchant_intel.perk',
    spriteKey: 'npc_merchant_intel',
    isPlayer: false,
    accentColor: '#b18cf5',
  },
];

export const TOOL_NAME_KEYS: Record<1 | 2 | 3, string> = {
  1: 'tool.tier1',
  2: 'tool.tier2',
  3: 'tool.tier3',
};

export const TOOL_UPGRADE_RECIPES: UpgradeRecipe[] = [
  {
    tier: 2,
    nameKey: 'npc.upgrade.tier2.name',
    descKey: 'npc.upgrade.tier2.desc',
    credits: 60,
    materials: [
      { itemId: 'scrap_metal', quantity: 3 },
      { itemId: 'battery_cell', quantity: 1 },
    ],
  },
  {
    tier: 3,
    nameKey: 'npc.upgrade.tier3.name',
    descKey: 'npc.upgrade.tier3.desc',
    credits: 110,
    materials: [
      { itemId: 'scrap_metal', quantity: 4 },
      { itemId: 'battery_cell', quantity: 2 },
    ],
  },
];
