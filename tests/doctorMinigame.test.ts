import { describe, expect, it } from 'vitest';
import type { InjuryInstance } from '../src/core/types';
import {
  DoctorMinigameSystem,
  MISTAKE_STABILITY_PENALTY,
} from '../src/systems/DoctorMinigameSystem';

describe('DoctorMinigameSystem', () => {
  it('follows required clinical pipelines and applies healing rewards on S grade', () => {
    const injuries: InjuryInstance[] = [
      { id: 'inj_1', type: 'shrapnel', severity: 1, bodyZoneKey: 'bodyZone.shoulder' },
      { id: 'inj_2', type: 'laceration', severity: 1, bodyZoneKey: 'bodyZone.forearm' },
    ];
    const sys = new DoctorMinigameSystem(injuries, 60, 100);
    expect(sys.getWounds()).toHaveLength(2);

    // Wound 1 (shrapnel): forceps -> antiseptic -> bandage
    expect(sys.advanceStepProgress('wound_1', 'antiseptic', 1).status).toBe('invalid');
    expect(sys.advanceStepProgress('wound_1', 'forceps', 1).status).toBe('step_complete');
    expect(sys.advanceStepProgress('wound_1', 'antiseptic', 1).status).toBe('step_complete');
    expect(sys.advanceStepProgress('wound_1', 'bandage', 1).status).toBe('wound_complete');

    // Wound 2 (laceration): antiseptic -> suture (3 nodes) -> bandage
    expect(sys.advanceStepProgress('wound_2', 'antiseptic', 1).status).toBe('step_complete');
    expect(sys.hitStitchNode('wound_2', 'suture').status).toBe('stitch_added');
    expect(sys.hitStitchNode('wound_2', 'suture').status).toBe('stitch_added');
    expect(sys.hitStitchNode('wound_2', 'suture').status).toBe('step_complete');
    expect(sys.advanceStepProgress('wound_2', 'bandage', 1).status).toBe('wound_complete');

    expect(sys.isComplete()).toBe(true);
    const result = sys.buildResult(false);
    expect(result.grade).toBe('S');
    expect(result.hpRestored).toBe(40);
    expect(result.curedInjuryIds).toEqual(['inj_1', 'inj_2']);
  });

  it('penalizes mistakes and fails when stability drops to zero', () => {
    const sys = new DoctorMinigameSystem([], 100, 100);
    expect(sys.isPracticeSession()).toBe(true);

    const remaining = sys.registerMistake();
    expect(remaining).toBe(100 - MISTAKE_STABILITY_PENALTY);

    for (let i = 0; i < 10; i += 1) {
      sys.registerMistake();
    }
    expect(sys.isFailed()).toBe(true);
    const failResult = sys.buildResult(false);
    expect(failResult.failed).toBe(true);
    expect(failResult.grade).toBe('C');
    expect(failResult.curedInjuryIds).toEqual([]);
  });
});
