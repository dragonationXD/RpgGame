import type { InjuryInstance, InjuryType, LimbBleedInstance, LimbPart } from '../core/types';

export interface BleedProfile {
  bleedRatePerSec: number;
  scarDurationSec: number;
}

export const INJURY_BLEED_PROFILES: Record<InjuryType, BleedProfile> = {
  laceration: { bleedRatePerSec: 0.75, scarDurationSec: 26 },
  shrapnel: { bleedRatePerSec: 0.65, scarDurationSec: 30 },
  limb_infection: { bleedRatePerSec: 0.5, scarDurationSec: 34 },
  burn: { bleedRatePerSec: 0.35, scarDurationSec: 22 },
  face_burn: { bleedRatePerSec: 0.3, scarDurationSec: 20 },
  scratch: { bleedRatePerSec: 0.35, scarDurationSec: 16 },
  allergic_rash: { bleedRatePerSec: 0.18, scarDurationSec: 15 },
  contusion: { bleedRatePerSec: 0, scarDurationSec: 0 },
  bruise: { bleedRatePerSec: 0, scarDurationSec: 0 },
  conjunctivitis: { bleedRatePerSec: 0, scarDurationSec: 0 },
  cavity: { bleedRatePerSec: 0, scarDurationSec: 0 },
};

export const LIMB_STUMP_BLEED_RATE = 1.1;
export const LIMB_STUMP_SCAR_DURATION_SEC = 38;
export const MOVING_BLEED_MULTIPLIER = 1.15;
export const MOVING_CLOT_MULTIPLIER = 0.65;
export const CAMP_REST_CLOT_MULTIPLIER = 1.65;
export const CAMP_REST_BLOOD_REGEN_PER_SEC = 0.35;

export type BandageTarget =
  | { kind: 'injury'; id: string }
  | { kind: 'limb'; part: LimbPart };

export interface HealthTickParams {
  dt: number;
  hp: number;
  maxHp: number;
  injuries: InjuryInstance[];
  limbBleeds: LimbBleedInstance[];
  isMoving: boolean;
  inBaseCamp: boolean;
}

export interface HealthTickResult {
  nextHp: number;
  bloodLost: number;
  bloodRegenerated: number;
  newlyScarredInjuries: InjuryInstance[];
  newlyScarredLimbs: LimbPart[];
}

export interface BandageResult {
  bandaged: boolean;
  kind?: 'injury' | 'limb';
  injuryId?: string;
  limbPart?: LimbPart;
}

export class HealthSystem {
  attachInjuryBleed(injury: InjuryInstance): InjuryInstance {
    const profile = INJURY_BLEED_PROFILES[injury.type];
    if (!profile || profile.bleedRatePerSec <= 0) {
      injury.bleedState = 'none';
      injury.bleedRatePerSec = 0;
      injury.scarProgress = 1;
      injury.scarDurationSec = 0;
      return injury;
    }

    const severityMult = injury.severity === 2 ? 1.25 : 1;
    injury.bleedState = 'bleeding';
    injury.bleedRatePerSec = Number((profile.bleedRatePerSec * severityMult).toFixed(2));
    injury.scarProgress = 0;
    injury.scarDurationSec = profile.scarDurationSec;
    return injury;
  }

  createLimbBleed(part: LimbPart): LimbBleedInstance {
    return {
      part,
      bleedState: 'bleeding',
      bleedRatePerSec: LIMB_STUMP_BLEED_RATE,
      scarProgress: 0,
      scarDurationSec: LIMB_STUMP_SCAR_DURATION_SEC,
    };
  }

  getActiveBleedCount(injuries: InjuryInstance[], limbBleeds: LimbBleedInstance[]): number {
    let count = 0;
    for (const inj of injuries) {
      if (inj.bleedState === 'bleeding') count += 1;
    }
    for (const lb of limbBleeds) {
      if (lb.bleedState === 'bleeding') count += 1;
    }
    return count;
  }

  getTotalBleedRate(
    injuries: InjuryInstance[],
    limbBleeds: LimbBleedInstance[],
    isMoving = false,
  ): number {
    let total = 0;
    for (const inj of injuries) {
      if (inj.bleedState === 'bleeding' && (inj.bleedRatePerSec ?? 0) > 0) {
        total += inj.bleedRatePerSec ?? 0;
      }
    }
    for (const lb of limbBleeds) {
      if (lb.bleedState === 'bleeding' && lb.bleedRatePerSec > 0) {
        total += lb.bleedRatePerSec;
      }
    }
    if (isMoving) {
      total *= MOVING_BLEED_MULTIPLIER;
    }
    return Number(total.toFixed(2));
  }

  tick(params: HealthTickParams): HealthTickResult {
    const { dt, maxHp, injuries, limbBleeds, isMoving, inBaseCamp } = params;
    let hp = params.hp;
    if (dt <= 0) {
      return {
        nextHp: hp,
        bloodLost: 0,
        bloodRegenerated: 0,
        newlyScarredInjuries: [],
        newlyScarredLimbs: [],
      };
    }

    const bleedMult = isMoving ? MOVING_BLEED_MULTIPLIER : 1.0;
    const clotMult = isMoving
      ? MOVING_CLOT_MULTIPLIER
      : inBaseCamp
        ? CAMP_REST_CLOT_MULTIPLIER
        : 1.0;

    let bloodLost = 0;
    const newlyScarredInjuries: InjuryInstance[] = [];
    const newlyScarredLimbs: LimbPart[] = [];

    for (const inj of injuries) {
      if (inj.bleedState !== 'bleeding') continue;
      const rate = inj.bleedRatePerSec ?? 0;
      const duration = inj.scarDurationSec ?? 0;
      bloodLost += rate * bleedMult * dt;
      if (duration > 0) {
        const nextProgress = Math.min(1, (inj.scarProgress ?? 0) + (dt * clotMult) / duration);
        inj.scarProgress = nextProgress;
        if (nextProgress >= 1) {
          inj.bleedState = 'scarred';
          newlyScarredInjuries.push(inj);
        }
      }
    }

    for (const lb of limbBleeds) {
      if (lb.bleedState !== 'bleeding') continue;
      bloodLost += lb.bleedRatePerSec * bleedMult * dt;
      if (lb.scarDurationSec > 0) {
        const nextProgress = Math.min(1, lb.scarProgress + (dt * clotMult) / lb.scarDurationSec);
        lb.scarProgress = nextProgress;
        if (nextProgress >= 1) {
          lb.bleedState = 'scarred';
          newlyScarredLimbs.push(lb.part);
        }
      }
    }

    let bloodRegenerated = 0;
    if (bloodLost > 0) {
      hp = Math.max(0, hp - bloodLost);
    } else if (
      this.getActiveBleedCount(injuries, limbBleeds) === 0 &&
      !isMoving &&
      inBaseCamp &&
      hp < maxHp
    ) {
      const next = Math.min(maxHp, hp + CAMP_REST_BLOOD_REGEN_PER_SEC * dt);
      bloodRegenerated = next - hp;
      hp = next;
    }

    return {
      nextHp: hp,
      bloodLost,
      bloodRegenerated,
      newlyScarredInjuries,
      newlyScarredLimbs,
    };
  }

  bandageOne(
    injuries: InjuryInstance[],
    limbBleeds: LimbBleedInstance[],
    target?: BandageTarget,
  ): BandageResult {
    if (target?.kind === 'limb') {
      const found = limbBleeds.find((lb) => lb.part === target.part && lb.bleedState === 'bleeding');
      if (!found) return { bandaged: false };
      found.bleedState = 'bandaged';
      return { bandaged: true, kind: 'limb', limbPart: found.part };
    }

    if (target?.kind === 'injury') {
      const found = injuries.find((inj) => inj.id === target.id && inj.bleedState === 'bleeding');
      if (!found) return { bandaged: false };
      found.bleedState = 'bandaged';
      return { bandaged: true, kind: 'injury', injuryId: found.id };
    }

    // Default: prioritize heaviest bleeding stump first, then heaviest bleeding wound
    let bestLimb: LimbBleedInstance | null = null;
    for (const lb of limbBleeds) {
      if (lb.bleedState !== 'bleeding') continue;
      if (!bestLimb || lb.bleedRatePerSec > bestLimb.bleedRatePerSec) {
        bestLimb = lb;
      }
    }
    if (bestLimb) {
      bestLimb.bleedState = 'bandaged';
      return { bandaged: true, kind: 'limb', limbPart: bestLimb.part };
    }

    let bestInj: InjuryInstance | null = null;
    for (const inj of injuries) {
      if (inj.bleedState !== 'bleeding') continue;
      if (!bestInj || (inj.bleedRatePerSec ?? 0) > (bestInj.bleedRatePerSec ?? 0)) {
        bestInj = inj;
      }
    }
    if (bestInj) {
      bestInj.bleedState = 'bandaged';
      return { bandaged: true, kind: 'injury', injuryId: bestInj.id };
    }

    return { bandaged: false };
  }

  bandageAll(injuries: InjuryInstance[], limbBleeds: LimbBleedInstance[]): number {
    let count = 0;
    for (const lb of limbBleeds) {
      if (lb.bleedState === 'bleeding') {
        lb.bleedState = 'bandaged';
        count += 1;
      }
    }
    for (const inj of injuries) {
      if (inj.bleedState === 'bleeding') {
        inj.bleedState = 'bandaged';
        count += 1;
      }
    }
    return count;
  }
}
