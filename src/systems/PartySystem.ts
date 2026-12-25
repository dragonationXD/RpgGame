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

  /** Each lost arm increases physical labor stamina cost by +35%. */
  getArmStaminaPenaltyMultiplier(lostLimbs: LimbPart[] = []): number {
    const lostArms = lostLimbs.filter((l) => l === 'left_arm' || l === 'right_arm').length;
    return 1 + lostArms * 0.35;
  }

  /** Losing legs slows movement speed in the field. */
  getLegSpeedMultiplier(lostLimbs: LimbPart[] = []): number {
    const lostLegs = lostLimbs.filter((l) => l === 'left_leg' || l === 'right_leg').length;
    if (lostLegs >= 2) return 0.42;
    if (lostLegs === 1) return 0.68;
    return 1;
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
