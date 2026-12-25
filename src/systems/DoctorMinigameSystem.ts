import type {
  DoctorGrade,
  DoctorMinigameResult,
  EyeSide,
  InjuryInstance,
  InjuryType,
  LimbPart,
  MedicalTool,
  PermanentLosses,
  SurgicalConsequence,
  WoundRegion,
  WoundState,
} from '../core/types';

export const WOUND_STEP_PIPELINE: Record<InjuryType, MedicalTool[]> = {
  // Body wounds
  shrapnel: ['forceps', 'antiseptic', 'bandage'],
  laceration: ['antiseptic', 'suture', 'bandage'],
  burn: ['antiseptic', 'bandage'],
  contusion: ['antiseptic', 'bandage'],
  allergic_rash: ['cold_compress', 'antiseptic'],
  limb_infection: ['antiseptic', 'bandage'],
  // Facial wounds
  conjunctivitis: ['eyedrops'],
  scratch: ['antiseptic', 'bandage'],
  cavity: ['dental_drill'],
  face_burn: ['cold_compress', 'antiseptic'],
  bruise: ['cold_compress'],
};

const FACE_INJURY_SET = new Set<InjuryType>([
  'conjunctivitis',
  'scratch',
  'cavity',
  'face_burn',
  'bruise',
]);

export function isFaceInjuryType(type: InjuryType): boolean {
  return FACE_INJURY_SET.has(type);
}

/** Anatomically aligned with patient_body (420x440 scaled 1.06, centered at 640,384). */
export const BODY_WOUND_ANCHORS: Array<{
  x: number;
  y: number;
  zoneKey: string;
  consequence: SurgicalConsequence;
  targetPart?: LimbPart;
}> = [
  { x: 528, y: 386, zoneKey: 'bodyZone.left_arm', consequence: 'infect_limb', targetPart: 'left_arm' },
  { x: 752, y: 386, zoneKey: 'bodyZone.right_arm', consequence: 'infect_limb', targetPart: 'right_arm' },
  { x: 640, y: 358, zoneKey: 'bodyZone.chest', consequence: 'fatal' },
  { x: 640, y: 421, zoneKey: 'bodyZone.rib', consequence: 'fatal' },
  { x: 601, y: 542, zoneKey: 'bodyZone.left_leg', consequence: 'infect_limb', targetPart: 'left_leg' },
  { x: 679, y: 542, zoneKey: 'bodyZone.right_leg', consequence: 'infect_limb', targetPart: 'right_leg' },
];

/** Anatomically aligned with patient_face_closeup (460x440) centered at (640, 355). */
export const FACE_EYE_ANCHORS: Array<{
  x: number;
  y: number;
  zoneKey: string;
  targetPart: EyeSide;
}> = [
  { x: 574, y: 308, zoneKey: 'bodyZone.left_eye', targetPart: 'left_eye' },
  { x: 706, y: 308, zoneKey: 'bodyZone.right_eye', targetPart: 'right_eye' },
];

export const FACE_MOUTH_ANCHORS: Array<{ x: number; y: number; zoneKey: string }> = [
  { x: 616, y: 444, zoneKey: 'bodyZone.mouth' },
  { x: 642, y: 446, zoneKey: 'bodyZone.mouth' },
  { x: 666, y: 442, zoneKey: 'bodyZone.mouth' },
];

export const FACE_SKIN_ANCHORS: Array<{ x: number; y: number; zoneKey: string }> = [
  { x: 640, y: 224, zoneKey: 'bodyZone.forehead' },
  { x: 554, y: 378, zoneKey: 'bodyZone.left_cheek' },
  { x: 726, y: 378, zoneKey: 'bodyZone.right_cheek' },
  { x: 640, y: 356, zoneKey: 'bodyZone.nose' },
  { x: 640, y: 510, zoneKey: 'bodyZone.chin' },
  { x: 570, y: 466, zoneKey: 'bodyZone.left_jaw' },
  { x: 710, y: 466, zoneKey: 'bodyZone.right_jaw' },
];

export const REQUIRED_STITCH_NODES = 3;

export function emptyPermanentLosses(): PermanentLosses {
  return { lostEyes: [], lostTeeth: 0, lostLimbs: [] };
}

export function getConsequenceForZone(
  type: InjuryType,
  zoneKey: string,
): { consequence: SurgicalConsequence; targetPart?: EyeSide | LimbPart | 'tooth' } {
  if (type === 'conjunctivitis') {
    const eye: EyeSide = zoneKey === 'bodyZone.right_eye' ? 'right_eye' : 'left_eye';
    return { consequence: 'lose_eye', targetPart: eye };
  }
  if (type === 'cavity') {
    return { consequence: 'lose_tooth', targetPart: 'tooth' };
  }
  const isInfected = type === 'limb_infection';
  const limbConsequence: SurgicalConsequence = isInfected ? 'lose_limb' : 'infect_limb';
  if (zoneKey === 'bodyZone.left_arm') return { consequence: limbConsequence, targetPart: 'left_arm' };
  if (zoneKey === 'bodyZone.right_arm') return { consequence: limbConsequence, targetPart: 'right_arm' };
  if (zoneKey === 'bodyZone.left_leg') return { consequence: limbConsequence, targetPart: 'left_leg' };
  if (zoneKey === 'bodyZone.right_leg') return { consequence: limbConsequence, targetPart: 'right_leg' };
  return { consequence: 'fatal' };
}

export interface MistakeOutcome {
  fatal: boolean;
  consequence: SurgicalConsequence;
  lostPart?: EyeSide | LimbPart | 'tooth';
}

export class DoctorMinigameSystem {
  private wounds: WoundState[] = [];
  private selectedTool: MedicalTool = 'antiseptic';
  private stability = 100;
  private mistakes = 0;
  private patientDead = false;
  private fatalWrongTool?: MedicalTool;
  private fatalExpectedTool?: MedicalTool;
  private initialMissingHp = 0;

  private existingLosses: PermanentLosses;
  private sessionLostEyes: EyeSide[] = [];
  private sessionLostTeeth = 0;
  private sessionLostLimbs: LimbPart[] = [];

  constructor(
    injuries: InjuryInstance[],
    hp: number,
    maxHp: number,
    rng: () => number = Math.random,
    existingLosses: PermanentLosses = emptyPermanentLosses(),
  ) {
    this.initialMissingHp = Math.max(0, maxHp - hp);
    this.existingLosses = {
      lostEyes: [...existingLosses.lostEyes],
      lostTeeth: existingLosses.lostTeeth,
      lostLimbs: [...existingLosses.lostLimbs],
    };
    this.wounds = this.buildWounds(injuries, hp, maxHp, rng);
    const firstNeeded = this.getNextRecommendedTool();
    if (firstNeeded) {
      this.selectedTool = firstNeeded;
    }
  }

  private pickAnchor<T extends { x: number; y: number; zoneKey: string }>(
    pool: T[],
    usedKeys: Set<string>,
    rng: () => number,
    preferredZoneKey?: string,
  ): T {
    if (preferredZoneKey) {
      const exact = pool.find(
        (a) => a.zoneKey === preferredZoneKey && !usedKeys.has(`${a.x}:${a.y}`),
      );
      if (exact) {
        usedKeys.add(`${exact.x}:${exact.y}`);
        return exact;
      }
    }

    const available = pool.filter((a) => !usedKeys.has(`${a.x}:${a.y}`));
    const source = available.length > 0 ? available : pool;
    const idx = Math.max(0, Math.min(source.length - 1, Math.floor(rng() * source.length)));
    const picked = source[idx];
    usedKeys.add(`${picked.x}:${picked.y}`);
    return picked;
  }

  private mapLegacyBodyZone(zoneKey: string): string {
    if (zoneKey === 'bodyZone.shoulder') return 'bodyZone.left_arm';
    if (zoneKey === 'bodyZone.forearm') return 'bodyZone.right_arm';
    if (zoneKey === 'bodyZone.leg') return 'bodyZone.left_leg';
    return zoneKey;
  }

  private buildWounds(
    injuries: InjuryInstance[],
    hp: number,
    maxHp: number,
    rng: () => number,
  ): WoundState[] {
    const chosen: Array<{
      injury: InjuryInstance | null;
      type: InjuryType;
      zoneKey: string;
      region: WoundRegion;
      practice: boolean;
    }> = [];

    for (const injury of injuries.slice(0, 8)) {
      const region: WoundRegion = isFaceInjuryType(injury.type) ? 'face' : 'body';
      chosen.push({
        injury,
        type: injury.type,
        zoneKey: region === 'body' ? this.mapLegacyBodyZone(injury.bodyZoneKey) : injury.bodyZoneKey,
        region,
        practice: false,
      });
    }

    // If no active injuries but missing HP, generate one vital + one limb/face wound
    if (chosen.length === 0 && hp < maxHp) {
      chosen.push({
        injury: null,
        type: 'laceration',
        zoneKey: 'bodyZone.chest',
        region: 'body',
        practice: false,
      });
      if (maxHp - hp >= 25) {
        chosen.push({
          injury: null,
          type: 'bruise',
          zoneKey: 'bodyZone.left_cheek',
          region: 'face',
          practice: false,
        });
      }
    }

    // Full health preventive checkup: vital + limb + eye + mouth
    if (chosen.length === 0) {
      const availableLimb = BODY_WOUND_ANCHORS.find(
        (a) => a.targetPart && !this.existingLosses.lostLimbs.includes(a.targetPart),
      );
      chosen.push({
        injury: null,
        type: 'laceration',
        zoneKey: availableLimb ? availableLimb.zoneKey : 'bodyZone.chest',
        region: 'body',
        practice: true,
      });
      const availableEye = FACE_EYE_ANCHORS.find(
        (e) => !this.existingLosses.lostEyes.includes(e.targetPart),
      );
      if (availableEye) {
        chosen.push({
          injury: null,
          type: 'conjunctivitis',
          zoneKey: availableEye.zoneKey,
          region: 'face',
          practice: true,
        });
      }
      chosen.push(
        {
          injury: null,
          type: 'cavity',
          zoneKey: 'bodyZone.mouth',
          region: 'face',
          practice: true,
        },
        {
          injury: null,
          type: 'bruise',
          zoneKey: 'bodyZone.right_cheek',
          region: 'face',
          practice: true,
        },
      );
    }

    const validBodyPool = BODY_WOUND_ANCHORS.filter(
      (a) => !a.targetPart || !this.existingLosses.lostLimbs.includes(a.targetPart),
    );
    const validEyePool = FACE_EYE_ANCHORS.filter(
      (e) => !this.existingLosses.lostEyes.includes(e.targetPart),
    );

    const usedBody = new Set<string>();
    const usedEyes = new Set<string>();
    const usedMouth = new Set<string>();
    const usedSkin = new Set<string>();

    const wounds: WoundState[] = [];
    chosen.forEach((item, idx) => {
      if (item.type === 'conjunctivitis' && validEyePool.length === 0) {
        return;
      }

      let anchor: { x: number; y: number; zoneKey: string };
      if (item.region === 'body') {
        const pool = validBodyPool.length > 0 ? validBodyPool : BODY_WOUND_ANCHORS.filter((a) => a.consequence === 'fatal');
        anchor = this.pickAnchor(pool, usedBody, rng, item.zoneKey);
      } else if (item.type === 'conjunctivitis') {
        anchor = this.pickAnchor(validEyePool, usedEyes, rng, item.zoneKey);
      } else if (item.type === 'cavity') {
        anchor = this.pickAnchor(FACE_MOUTH_ANCHORS, usedMouth, rng, item.zoneKey);
      } else {
        anchor = this.pickAnchor(FACE_SKIN_ANCHORS, usedSkin, rng, item.zoneKey);
      }

      const { consequence, targetPart } = getConsequenceForZone(item.type, anchor.zoneKey);

      wounds.push({
        id: `wound_${idx + 1}`,
        injuryId: item.injury?.id ?? null,
        type: item.type,
        region: item.region,
        bodyZoneKey: anchor.zoneKey,
        consequence,
        targetPart,
        lost: false,
        x: anchor.x,
        y: anchor.y,
        steps: [...WOUND_STEP_PIPELINE[item.type]],
        currentStepIndex: 0,
        stepProgress: 0,
        stitchNodesHit: 0,
        treated: false,
        isPractice: item.practice,
      });
    });

    return wounds;
  }

  getWounds(): WoundState[] {
    return this.wounds;
  }

  getWoundsByRegion(region: WoundRegion): WoundState[] {
    return this.wounds.filter((w) => w.region === region);
  }

  getUntreatedCount(region?: WoundRegion): number {
    return this.wounds.filter(
      (w) => !w.treated && (region === undefined || w.region === region),
    ).length;
  }

  getWound(woundId: string): WoundState | undefined {
    return this.wounds.find((w) => w.id === woundId);
  }

  getCombinedLosses(): PermanentLosses {
    return {
      lostEyes: Array.from(new Set([...this.existingLosses.lostEyes, ...this.sessionLostEyes])),
      lostTeeth: this.existingLosses.lostTeeth + this.sessionLostTeeth,
      lostLimbs: Array.from(new Set([...this.existingLosses.lostLimbs, ...this.sessionLostLimbs])),
    };
  }

  getSelectedTool(): MedicalTool {
    return this.selectedTool;
  }

  selectTool(tool: MedicalTool): void {
    this.selectedTool = tool;
  }

  getStability(): number {
    return this.stability;
  }

  getMistakes(): number {
    return this.mistakes;
  }

  isDead(): boolean {
    return this.patientDead;
  }

  isPracticeSession(): boolean {
    return this.wounds.length > 0 && this.wounds.every((w) => w.isPractice);
  }

  getCurrentToolForWound(wound: WoundState): MedicalTool | null {
    if (wound.treated) return null;
    return wound.steps[wound.currentStepIndex] ?? null;
  }

  getNextRecommendedTool(): MedicalTool | null {
    const active = this.wounds.find((w) => !w.treated);
    return active ? this.getCurrentToolForWound(active) : null;
  }

  getProgressCounts(): { done: number; total: number } {
    const done = this.wounds.filter((w) => w.treated).length;
    return { done, total: this.wounds.length };
  }

  validateToolOnWound(
    woundId: string,
    tool: MedicalTool,
  ): {
    valid: boolean;
    expectedTool: MedicalTool | null;
    wound?: WoundState;
  } {
    const wound = this.getWound(woundId);
    if (!wound || wound.treated) {
      return { valid: false, expectedTool: null };
    }
    const expected = this.getCurrentToolForWound(wound);
    return { valid: expected === tool, expectedTool: expected, wound };
  }

  advanceStepProgress(
    woundId: string,
    tool: MedicalTool,
    deltaAmount: number,
  ): {
    status: 'invalid' | 'progress' | 'step_complete' | 'wound_complete';
    expectedTool: MedicalTool | null;
  } {
    const check = this.validateToolOnWound(woundId, tool);
    if (!check.valid || !check.wound) {
      return { status: 'invalid', expectedTool: check.expectedTool };
    }

    const wound = check.wound;
    wound.stepProgress = Math.min(1, wound.stepProgress + deltaAmount);
    if (wound.stepProgress < 1) {
      return { status: 'progress', expectedTool: check.expectedTool };
    }

    return this.completeCurrentStep(wound);
  }

  hitStitchNode(
    woundId: string,
    tool: MedicalTool,
  ): {
    status: 'invalid' | 'stitch_added' | 'step_complete' | 'wound_complete';
    stitchCount: number;
    expectedTool: MedicalTool | null;
  } {
    const check = this.validateToolOnWound(woundId, tool);
    if (!check.valid || !check.wound || tool !== 'suture') {
      return { status: 'invalid', stitchCount: 0, expectedTool: check.expectedTool };
    }

    const wound = check.wound;
    wound.stitchNodesHit += 1;
    wound.stepProgress = Math.min(1, wound.stitchNodesHit / REQUIRED_STITCH_NODES);

    if (wound.stitchNodesHit < REQUIRED_STITCH_NODES) {
      return {
        status: 'stitch_added',
        stitchCount: wound.stitchNodesHit,
        expectedTool: tool,
      };
    }

    const doneResult = this.completeCurrentStep(wound);
    return {
      status: doneResult.status === 'wound_complete' ? 'wound_complete' : 'step_complete',
      stitchCount: wound.stitchNodesHit,
      expectedTool: doneResult.expectedTool,
    };
  }

  private completeCurrentStep(wound: WoundState): {
    status: 'step_complete' | 'wound_complete';
    expectedTool: MedicalTool | null;
  } {
    wound.currentStepIndex += 1;
    wound.stepProgress = 0;
    wound.stitchNodesHit = 0;

    if (wound.currentStepIndex >= wound.steps.length) {
      wound.treated = true;
      return { status: 'wound_complete', expectedTool: null };
    }

    return {
      status: 'step_complete',
      expectedTool: wound.steps[wound.currentStepIndex],
    };
  }

  /**
   * Anatomical surgical error consequence:
   * - Vital wounds (chest, rib, facial skin): immediately fatal.
   * - Eye (conjunctivitis): permanently loses that eye (survives).
   * - Tooth (cavity): permanently loses a tooth (survives).
   * - Limb (1st mistake): infects that limb (antiseptic -> bandage to save it).
   * - Infected limb (2nd mistake): permanently amputates that limb (survives).
   */
  registerWoundMistake(
    woundId: string,
    wrongTool: MedicalTool,
    expectedTool: MedicalTool | null,
  ): MistakeOutcome {
    const wound = this.getWound(woundId);
    if (!wound || wound.consequence === 'fatal') {
      this.registerMistake(wrongTool, expectedTool);
      return { fatal: true, consequence: 'fatal' };
    }

    this.mistakes += 1;

    if (wound.consequence === 'infect_limb') {
      wound.type = 'limb_infection';
      wound.consequence = 'lose_limb';
      wound.steps = [...WOUND_STEP_PIPELINE.limb_infection];
      wound.currentStepIndex = 0;
      wound.stepProgress = 0;
      wound.stitchNodesHit = 0;
      wound.treated = false;
      wound.lost = false;
      this.stability = Math.max(20, this.stability - 15);
      return { fatal: false, consequence: 'infect_limb', lostPart: wound.targetPart };
    }

    wound.lost = true;
    wound.treated = true;
    wound.stepProgress = 0;

    if (wound.consequence === 'lose_eye' && wound.targetPart && wound.targetPart !== 'tooth') {
      const eye = wound.targetPart as EyeSide;
      if (!this.sessionLostEyes.includes(eye) && !this.existingLosses.lostEyes.includes(eye)) {
        this.sessionLostEyes.push(eye);
      }
      this.stability = Math.max(15, this.stability - 20);
      return { fatal: false, consequence: 'lose_eye', lostPart: eye };
    }

    if (wound.consequence === 'lose_tooth') {
      this.sessionLostTeeth += 1;
      this.stability = Math.max(15, this.stability - 15);
      return { fatal: false, consequence: 'lose_tooth', lostPart: 'tooth' };
    }

    if (wound.consequence === 'lose_limb' && wound.targetPart && wound.targetPart !== 'tooth') {
      const limb = wound.targetPart as LimbPart;
      if (!this.sessionLostLimbs.includes(limb) && !this.existingLosses.lostLimbs.includes(limb)) {
        this.sessionLostLimbs.push(limb);
      }
      // Mark any other untreated wounds on the exact same lost limb as lost
      for (const other of this.wounds) {
        if (!other.treated && other.targetPart === limb) {
          other.lost = true;
          other.treated = true;
          other.stepProgress = 0;
        }
      }
      this.stability = Math.max(15, this.stability - 25);
      return { fatal: false, consequence: 'lose_limb', lostPart: limb };
    }

    this.registerMistake(wrongTool, expectedTool);
    return { fatal: true, consequence: 'fatal' };
  }

  /** Fatal vital-organ error (also retained as direct fatal helper). */
  registerMistake(wrongTool?: MedicalTool, expectedTool?: MedicalTool | null): number {
    this.mistakes += 1;
    this.stability = 0;
    this.patientDead = true;
    this.fatalWrongTool = wrongTool;
    this.fatalExpectedTool = expectedTool ?? undefined;
    return 0;
  }

  isComplete(): boolean {
    return !this.patientDead && this.wounds.length > 0 && this.wounds.every((w) => w.treated);
  }

  isFailed(): boolean {
    return this.patientDead || this.stability <= 0;
  }

  getGrade(): DoctorGrade {
    if (this.patientDead) return 'C';
    if (this.stability >= 90 && this.mistakes === 0) return 'S';
    if (this.stability >= 72) return 'A';
    if (this.stability >= 45) return 'B';
    return 'C';
  }

  buildResult(aborted = false): DoctorMinigameResult {
    const failed = !aborted && this.isFailed();
    const completed = !aborted && this.isComplete();
    const { done, total } = this.getProgressCounts();
    const grade = this.getGrade();

    const persistedInfections = this.wounds
      .filter((w) => !w.treated && w.type === 'limb_infection')
      .map((w) => ({ injuryId: w.injuryId, zoneKey: w.bodyZoneKey }));

    const resolvedInjuryIds = this.wounds
      .filter((w) => w.treated && w.injuryId !== null)
      .map((w) => w.injuryId as string);

    if (aborted) {
      return {
        completed: false,
        aborted: true,
        failed: false,
        patientDied: false,
        lostEyes: [...this.sessionLostEyes],
        lostTeethGained: this.sessionLostTeeth,
        lostLimbs: [...this.sessionLostLimbs],
        persistedInfections,
        grade: 'C',
        stabilityRemaining: this.stability,
        mistakes: this.mistakes,
        hpRestored: 0,
        staminaRestored: 0,
        curedInjuryIds: resolvedInjuryIds,
        woundsTreated: done,
        totalWounds: total,
      };
    }

    if (failed) {
      return {
        completed: false,
        aborted: false,
        failed: true,
        patientDied: this.patientDead,
        fatalWrongTool: this.fatalWrongTool,
        fatalExpectedTool: this.fatalExpectedTool,
        lostEyes: [...this.sessionLostEyes],
        lostTeethGained: this.sessionLostTeeth,
        lostLimbs: [...this.sessionLostLimbs],
        persistedInfections: [],
        grade: 'C',
        stabilityRemaining: 0,
        mistakes: this.mistakes,
        hpRestored: 0,
        staminaRestored: 0,
        curedInjuryIds: [],
        woundsTreated: done,
        totalWounds: total,
      };
    }

    const gradeMultiplier: Record<DoctorGrade, number> = {
      S: 1,
      A: 0.9,
      B: 0.78,
      C: 0.65,
    };
    const mult = gradeMultiplier[grade];
    const hpRestored =
      this.initialMissingHp > 0
        ? Math.max(20, Math.round(this.initialMissingHp * mult))
        : 0;
    const staminaRestored = grade === 'S' ? 60 : grade === 'A' ? 45 : 30;
    const curedInjuryIds = this.wounds
      .filter((w) => w.treated && w.injuryId !== null)
      .map((w) => w.injuryId as string);

    return {
      completed,
      aborted: false,
      failed: false,
      patientDied: false,
      lostEyes: [...this.sessionLostEyes],
      lostTeethGained: this.sessionLostTeeth,
      lostLimbs: [...this.sessionLostLimbs],
      persistedInfections: [],
      grade,
      stabilityRemaining: this.stability,
      mistakes: this.mistakes,
      hpRestored,
      staminaRestored,
      curedInjuryIds,
      woundsTreated: done,
      totalWounds: total,
    };
  }
}
