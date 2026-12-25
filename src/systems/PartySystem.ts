import type { EquipSlot, LimbPart, PartyMember, UpgradeRecipe } from '../core/types';
import { getItemDef } from '../data/items';
import { PARTY_MEMBERS, TOOL_UPGRADE_RECIPES } from '../data/party';
import type { InventorySystem } from './InventorySystem';

export class PartySystem {
  private toolTier: 1 | 2 | 3 = 1;

  getMembers(): PartyMember[] {
    return PARTY_MEMBERS;
  }

  getToolTier(): 1 | 2 | 3 {
    return this.toolTier;
  }

  setToolTier(tier: 1 | 2 | 3): void {
    this.toolTier = tier;
  }

  getNextUpgradeRecipe(): UpgradeRecipe | null {
    return TOOL_UPGRADE_RECIPES.find((r) => r.tier === this.toolTier + 1) ?? null;
  }

  canUpgradeTool(credits: number, inventory: InventorySystem): {
    ok: boolean;
    recipe: UpgradeRecipe | null;
  } {
    const recipe = this.getNextUpgradeRecipe();
    if (!recipe) return { ok: false, recipe: null };
    if (credits < recipe.credits) return { ok: false, recipe };
    const hasAll = recipe.materials.every((m) => inventory.hasItem(m.itemId, m.quantity));
    return { ok: hasAll, recipe };
  }

  upgradeTool(
    credits: number,
    inventory: InventorySystem,
  ): { upgraded: boolean; newTier: 1 | 2 | 3; remainingCredits: number } {
    const check = this.canUpgradeTool(credits, inventory);
    if (!check.ok || !check.recipe) {
      return { upgraded: false, newTier: this.toolTier, remainingCredits: credits };
    }
    for (const mat of check.recipe.materials) {
      inventory.removeItem(mat.itemId, mat.quantity);
    }
    this.toolTier = check.recipe.tier;
    return {
      upgraded: true,
      newTier: this.toolTier,
      remainingCredits: credits - check.recipe.credits,
    };
  }

  /** Mechanic bonus: reduces stamina cost by 12% per tier above Tier 1. */
  getStaminaCostMultiplier(): number {
    return Math.max(0.65, 1 - (this.toolTier - 1) * 0.12);
  }

  /** Each lost arm increases physical labor stamina cost by +35%; metal arms reduce cost by 8% each. */
  getArmStaminaPenaltyMultiplier(
    lostLimbs: LimbPart[] = [],
    prostheticLimbs: LimbPart[] = [],
  ): number {
    const lostArms = lostLimbs.filter((l) => l === 'left_arm' || l === 'right_arm').length;
    const metalArms = prostheticLimbs.filter((l) => l === 'left_arm' || l === 'right_arm').length;
    return Math.max(0.8, 1 + lostArms * 0.35 - metalArms * 0.08);
  }

  /** Losing legs slows movement speed in the field; metal legs restore and boost speed (+5% each). */
  getLegSpeedMultiplier(
    lostLimbs: LimbPart[] = [],
    prostheticLimbs: LimbPart[] = [],
  ): number {
    const lostLegs = lostLimbs.filter((l) => l === 'left_leg' || l === 'right_leg').length;
    const metalLegs = prostheticLimbs.filter((l) => l === 'left_leg' || l === 'right_leg').length;
    const base = lostLegs >= 2 ? 0.42 : lostLegs === 1 ? 0.68 : 1;
    return base + metalLegs * 0.05;
  }

  /** Combines tool quality and equipped protective gear (e.g. Work Gloves). */
  getInjuryRiskMultiplier(equipped: Partial<Record<EquipSlot, string>>): number {
    let mult = 1 - (this.toolTier - 1) * 0.15;
    for (const itemId of Object.values(equipped)) {
      if (!itemId) continue;
      const def = getItemDef(itemId);
      if (def?.injuryRiskReduction) {
        mult -= def.injuryRiskReduction;
      }
    }
    return Math.max(0.25, mult);
  }

  /** Base max stamina (100) plus equipped harness bonus. */
  getMaxStamina(equipped: Partial<Record<EquipSlot, string>>): number {
    let maxStamina = 100;
    for (const itemId of Object.values(equipped)) {
      if (!itemId) continue;
      const def = getItemDef(itemId);
      if (def?.maxStaminaBonus) {
        maxStamina += def.maxStaminaBonus;
      }
    }
    return maxStamina;
  }

  reset(): void {
    this.toolTier = 1;
  }
}
