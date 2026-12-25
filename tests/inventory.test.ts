import { describe, expect, it } from 'vitest';
import type { EquipSlot, InjuryInstance } from '../src/core/types';
import { InventorySystem } from '../src/systems/InventorySystem';

describe('InventorySystem', () => {
  it('adds, stacks, and removes stackable items', () => {
    const inv = new InventorySystem();
    expect(inv.addItem('scrap_metal', 2)).toBe(true);
    expect(inv.addItem('scrap_metal', 3)).toBe(true);
    expect(inv.getCount('scrap_metal')).toBe(5);
    expect(inv.getSlots()).toHaveLength(1);

    expect(inv.removeItem('scrap_metal', 2)).toBe(true);
    expect(inv.getCount('scrap_metal')).toBe(3);

    expect(inv.removeItem('scrap_metal', 10)).toBe(false);
    expect(inv.getCount('scrap_metal')).toBe(3);
  });

  it('uses consumables with HP and stamina caps and minor injury relief', () => {
    const inv = new InventorySystem([
      { itemId: 'bandage', quantity: 1 },
      { itemId: 'ration_bar', quantity: 1 },
      { itemId: 'medkit', quantity: 1 },
    ]);
    const stats = { hp: 70, maxHp: 100, stamina: 80, maxStamina: 100 };
    const injuries: InjuryInstance[] = [
      { id: 'inj_1', type: 'shrapnel', severity: 1, bodyZoneKey: 'bodyZone.shoulder', region: 'body' },
      { id: 'inj_2', type: 'burn', severity: 1, bodyZoneKey: 'bodyZone.chest', region: 'body' },
    ];

    const bandRes = inv.useConsumable('bandage', stats, injuries);
    expect(bandRes.used).toBe(true);
    expect(stats.hp).toBe(90);

    const rationRes = inv.useConsumable('ration_bar', stats, injuries);
    expect(rationRes.used).toBe(true);
    expect(stats.stamina).toBe(100);

    const medRes = inv.useConsumable('medkit', stats, injuries);
    expect(medRes.used).toBe(true);
    expect(stats.hp).toBe(100);
    expect(medRes.curedInjuryId).toBe('inj_2');
  });

  it('equips equipment items into their designated slot', () => {
    const inv = new InventorySystem([{ itemId: 'work_gloves', quantity: 1 }]);
    const equipped: Partial<Record<EquipSlot, string>> = {};
    const res = inv.equipItem('work_gloves', equipped);
    expect(res.equipped).toBe(true);
    expect(res.slot).toBe('hands');
    expect(equipped.hands).toBe('work_gloves');
  });
});
