import type {
  DoctorGrade,
  DoctorMinigameResult,
  InjuryInstance,
  InjuryType,
  MedicalTool,
  WoundState,
} from '../core/types';

export const WOUND_STEP_PIPELINE: Record<InjuryType, MedicalTool[]> = {
  shrapnel: ['forceps', 'antiseptic', 'bandage'],
  laceration: ['antiseptic', 'suture', 'bandage'],
  burn: ['antiseptic', 'bandage'],
  contusion: ['antiseptic', 'bandage'],
};

const PATIENT_WOUND_ANCHORS: Array<{ x: number; y: number; zoneKey: string }> = [
  { x: 560, y: 292, zoneKey: 'bodyZone.shoulder' },
  { x: 645, y: 365, zoneKey: 'bodyZone.chest' },
  { x: 726, y: 398, zoneKey: 'bodyZone.forearm' },
  { x: 602, y: 468, zoneKey: 'bodyZone.rib' },
  { x: 605, y: 552, zoneKey: 'bodyZone.leg' },
];

export const MISTAKE_STABILITY_PENALTY = 12;
export const REQUIRED_STITCH_NODES = 3;

export class DoctorMinigameSystem {
  private wounds: WoundState[] = [];
  private selectedTool: MedicalTool = 'antiseptic';
  private stability = 100;
  private mistakes = 0;
  private initialMissingHp = 0;

  constructor(injuries: InjuryInstance[], hp: number, maxHp: number) {
    this.initialMissingHp = Math.max(0, maxHp - hp);
    this.wounds = this.buildWounds(injuries, hp, maxHp);
    const firstNeeded = this.getNextRecommendedTool();
    if (firstNeeded) {
      this.selectedTool = firstNeeded;
    }
  }

  private buildWounds(injuries: InjuryInstance[], hp: number, maxHp: number): WoundState[] {
    const chosen: Array<{ injury: InjuryInstance | null; type: InjuryType; zoneKey: string; practice: boolean }> = [];

    // Use up to 4 active injuries
    for (const injury of injuries.slice(0, 4)) {
      chosen.push({
        injury,
        type: injury.type,
        zoneKey: injury.bodyZoneKey,
        practice: false,
      });
    }

    // If no active injuries but missing HP, generate wounds matching severity
    if (chosen.length === 0 && hp < maxHp) {
      chosen.push({
        injury: null,
        type: 'laceration',
        zoneKey: 'bodyZone.chest',
        practice: false,
      });
      if (maxHp - hp >= 30) {
        chosen.push({
          injury: null,
          type: 'contusion',
          zoneKey: 'bodyZone.shoulder',
          practice: false,
        });
      }
    }

    // Full health checkup mode: 2 practice wounds (both shrapnel & laceration)
    if (chosen.length === 0) {
      chosen.push(
        { injury: null, type: 'shrapnel', zoneKey: 'bodyZone.shoulder', practice: true },
        { injury: null, type: 'laceration', zoneKey: 'bodyZone.forearm', practice: true },
      );
    }

    return chosen.map((item, idx) => {
      const anchor = PATIENT_WOUND_ANCHORS[idx % PATIENT_WOUND_ANCHORS.length];
      return {
        id: `wound_${idx + 1}`,
        injuryId: item.injury?.id ?? null,
        type: item.type,
        bodyZoneKey: item.zoneKey || anchor.zoneKey,
        x: anchor.x,
        y: anchor.y,
        steps: [...WOUND_STEP_PIPELINE[item.type]],
        currentStepIndex: 0,
        stepProgress: 0,
        stitchNodesHit: 0,
        treated: false,
        isPractice: item.practice,
      };
    });
  }

  getWounds(): WoundState[] {
    return this.wounds;
  }

  getWound(woundId: string): WoundState | undefined {
    return this.wounds.find((w) => w.id === woundId);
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

  validateToolOnWound(woundId: string, tool: MedicalTool): {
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

  hitStitchNode(woundId: string, tool: MedicalTool): {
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

  registerMistake(): number {
    this.mistakes += 1;
    this.stability = Math.max(0, this.stability - MISTAKE_STABILITY_PENALTY);
    return this.stability;
  }

  isComplete(): boolean {
    return this.wounds.length > 0 && this.wounds.every((w) => w.treated);
  }

  isFailed(): boolean {
    return this.stability <= 0;
  }

  getGrade(): DoctorGrade {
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

    if (aborted) {
      return {
        completed: false,
        aborted: true,
        failed: false,
        grade: 'C',
        stabilityRemaining: this.stability,
        mistakes: this.mistakes,
        hpRestored: 0,
        staminaRestored: 0,
        curedInjuryIds: [],
        woundsTreated: done,
        totalWounds: total,
      };
    }

    if (failed) {
      return {
        completed: false,
        aborted: false,
        failed: true,
        grade: 'C',
        stabilityRemaining: 0,
        mistakes: this.mistakes,
        hpRestored: Math.min(25, this.initialMissingHp),
        staminaRestored: 20,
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
