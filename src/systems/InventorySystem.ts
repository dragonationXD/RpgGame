import type { EquipSlot, InjuryInstance, InventorySlot, LimbBleedInstance } from '../core/types';
import { getItemDef } from '../data/items';
import { HealthSystem } from './HealthSystem';

export interface UseItemResult {
  used: boolean;
  hpRestored: number;
  staminaRestored: number;
  curedInjuryId: string | null;
  bandagedCount?: number;
}

const healthHelper = new HealthSystem();

export class InventorySystem {
  private slots: InventorySlot[] = [];

  constructor(initial: InventorySlot[] = []) {
    this.slots = initial.map((s) => ({ ...s }));
  }

  getSlots(): InventorySlot[] {
    return this.slots.map((s) => ({ ...s }));
  }

  getCount(itemId: string): number {
    return this.slots
      .filter((s) => s.itemId === itemId)
      .reduce((sum, s) => sum + s.quantity, 0);
  }

  hasItem(itemId: string, quantity = 1): boolean {
    return this.getCount(itemId) >= quantity;
  }

  addItem(itemId: string, quantity = 1): boolean {
    if (quantity <= 0) return false;
    const def = getItemDef(itemId);
    if (!def) return false;

    if (def.stackable) {
      const existing = this.slots.find((s) => s.itemId === itemId);
      if (existing) {
        existing.quantity += quantity;
        return true;
      }
      this.slots.push({ itemId, quantity });
      return true;
    }

    for (let i = 0; i < quantity; i += 1) {
      if (!this.hasItem(itemId)) {
        this.slots.push({ itemId, quantity: 1 });
      }
    }
    return true;
  }

  removeItem(itemId: string, quantity = 1): boolean {
    if (quantity <= 0) return false;
    if (!this.hasItem(itemId, quantity)) return false;

    let remaining = quantity;
    for (let i = this.slots.length - 1; i >= 0 && remaining > 0; i -= 1) {
      const slot = this.slots[i];
      if (slot.itemId !== itemId) continue;
      if (slot.quantity <= remaining) {
        remaining -= slot.quantity;
        this.slots.splice(i, 1);
      } else {
        slot.quantity -= remaining;
        remaining = 0;
      }
    }
    return true;
  }

  useConsumable(
    itemId: string,
    stats: { hp: number; maxHp: number; stamina: number; maxStamina: number },
    injuries: InjuryInstance[],
    limbBleeds: LimbBleedInstance[] = [],
  ): UseItemResult {
    const def = getItemDef(itemId);
    if (!def || def.category !== 'consumable' || !this.hasItem(itemId, 1)) {
      return {
        used: false,
        hpRestored: 0,
        staminaRestored: 0,
        curedInjuryId: null,
        bandagedCount: 0,
      };
    }

    let hpRestored = 0;
    let staminaRestored = 0;
    let curedInjuryId: string | null = null;
    let bandagedCount = 0;

    if (def.healHp) {
      const nextHp = Math.min(stats.maxHp, stats.hp + def.healHp);
      hpRestored = nextHp - stats.hp;
      stats.hp = nextHp;
    }

    if (def.restoreStamina) {
      const nextStamina = Math.min(stats.maxStamina, stats.stamina + def.restoreStamina);
      staminaRestored = nextStamina - stats.stamina;
      stats.stamina = nextStamina;
    }

    if (def.cureMinorInjury) {
      const minor = injuries.find((inj) => inj.type === 'burn' || inj.type === 'contusion');
      if (minor) {
        curedInjuryId = minor.id;
      }
    }

    if (def.staunchAllBleeds) {
      bandagedCount = healthHelper.bandageAll(injuries, limbBleeds);
    } else if (def.staunchBleed) {
      const res = healthHelper.bandageOne(injuries, limbBleeds);
      bandagedCount = res.bandaged ? 1 : 0;
    }

    this.removeItem(itemId, 1);
    return { used: true, hpRestored, staminaRestored, curedInjuryId, bandagedCount };
  }

  equipItem(
    itemId: string,
    equipped: Partial<Record<EquipSlot, string>>,
  ): { equipped: boolean; slot?: EquipSlot } {
    const def = getItemDef(itemId);
    if (!def || def.category !== 'equipment' || !def.equipSlot || !this.hasItem(itemId, 1)) {
      return { equipped: false };
    }
    equipped[def.equipSlot] = itemId;
    return { equipped: true, slot: def.equipSlot };
  }

  reset(initial: InventorySlot[] = []): void {
    this.slots = initial.map((s) => ({ ...s }));
  }
}
