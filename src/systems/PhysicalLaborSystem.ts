import type { EquipSlot, InjuryType, LimbPart, ObstacleDef } from '../core/types';
import type { PartySystem } from './PartySystem';

export interface LaborPreview {
  canClear: boolean;
  reason?: 'tool_too_low' | 'low_stamina';
  staminaCost: number;
  injuryChance: number;
}

export interface LaborAttemptResult {
  cleared: boolean;
  reason?: 'tool_too_low' | 'low_stamina';
  staminaSpent: number;
  injurySustained: InjuryType | null;
  loot: Array<{ itemId: string; quantity: number }>;
}

const OBSTACLE_INJURY_POOL: Record<ObstacleDef['kind'], InjuryType[]> = {
  rubble: ['shrapnel', 'conjunctivitis', 'scratch'],
  log: ['contusion', 'bruise', 'scratch'],
  gate: ['laceration', 'scratch'],
  boulder: ['contusion', 'bruise'],
};

export class PhysicalLaborSystem {
  previewObstacle(
    obstacle: ObstacleDef,
    currentStamina: number,
    party: PartySystem,
    equipped: Partial<Record<EquipSlot, string>>,
    lostLimbs: LimbPart[] = [],
    prostheticLimbs: LimbPart[] = [],
  ): LaborPreview {
    const staminaCost = Math.max(
      6,
      Math.round(
        obstacle.baseStaminaCost *
          party.getStaminaCostMultiplier() *
          party.getArmStaminaPenaltyMultiplier(lostLimbs, prostheticLimbs),
      ),
    );
    const injuryChance = Math.min(
      0.85,
      Math.max(0.05, obstacle.baseInjuryChance * party.getInjuryRiskMultiplier(equipped)),
    );

    if (party.getToolTier() < obstacle.minToolTier) {
      return {
        canClear: false,
        reason: 'tool_too_low',
        staminaCost,
        injuryChance,
      };
    }

    if (currentStamina < staminaCost) {
      return {
        canClear: false,
        reason: 'low_stamina',
        staminaCost,
        injuryChance,
      };
    }

    return {
      canClear: true,
      staminaCost,
      injuryChance,
    };
  }

  attemptClear(
    obstacle: ObstacleDef,
    currentStamina: number,
    party: PartySystem,
    equipped: Partial<Record<EquipSlot, string>>,
    rng: () => number = Math.random,
    lostLimbs: LimbPart[] = [],
    prostheticLimbs: LimbPart[] = [],
  ): LaborAttemptResult {
    const preview = this.previewObstacle(
      obstacle,
      currentStamina,
      party,
      equipped,
      lostLimbs,
      prostheticLimbs,
    );
    if (!preview.canClear) {
      return {
        cleared: false,
        reason: preview.reason,
        staminaSpent: 0,
        injurySustained: null,
        loot: [],
      };
    }

    const gotInjured = rng() < preview.injuryChance;
    const pool = OBSTACLE_INJURY_POOL[obstacle.kind];
    const picked = pool[Math.floor(rng() * pool.length) % pool.length];
    return {
      cleared: true,
      staminaSpent: preview.staminaCost,
      injurySustained: gotInjured ? picked : null,
      loot: obstacle.loot.map((l) => ({ ...l })),
    };
  }
}
