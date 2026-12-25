import { describe, expect, it } from 'vitest';
import type { InjuryInstance } from '../src/core/types';
import {
  DoctorMinigameSystem,
  FACE_EYE_ANCHORS,
  FACE_MOUTH_ANCHORS,
  FACE_SKIN_ANCHORS,
} from '../src/systems/DoctorMinigameSystem';

describe('DoctorMinigameSystem', () => {
  it('follows required clinical pipelines and applies healing rewards on S grade', () => {
    const injuries: InjuryInstance[] = [
      { id: 'inj_1', type: 'shrapnel', severity: 1, bodyZoneKey: 'bodyZone.shoulder', region: 'body' },
      { id: 'inj_2', type: 'laceration', severity: 1, bodyZoneKey: 'bodyZone.forearm', region: 'body' },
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
    expect(result.patientDied).toBe(false);
    expect(result.hpRestored).toBe(40);
    expect(result.curedInjuryIds).toEqual(['inj_1', 'inj_2']);
  });

  it('places all 5 facial conditions in their proper anatomical zones and treats them', () => {
    const faceInjuries: InjuryInstance[] = [
      { id: 'f1', type: 'conjunctivitis', severity: 1, bodyZoneKey: 'bodyZone.left_eye', region: 'face' },
      { id: 'f2', type: 'cavity', severity: 1, bodyZoneKey: 'bodyZone.mouth', region: 'face' },
      { id: 'f3', type: 'scratch', severity: 1, bodyZoneKey: 'bodyZone.left_cheek', region: 'face' },
      { id: 'f4', type: 'face_burn', severity: 1, bodyZoneKey: 'bodyZone.forehead', region: 'face' },
      { id: 'f5', type: 'bruise', severity: 1, bodyZoneKey: 'bodyZone.chin', region: 'face' },
    ];
    const sys = new DoctorMinigameSystem(faceInjuries, 65, 100, () => 0.3);
    expect(sys.getWoundsByRegion('face')).toHaveLength(5);

    const eyeWound = sys.getWound('wound_1')!;
    expect(FACE_EYE_ANCHORS.some((a) => a.x === eyeWound.x && a.y === eyeWound.y)).toBe(true);
    expect(sys.advanceStepProgress('wound_1', 'eyedrops', 1).status).toBe('wound_complete');

    const cavityWound = sys.getWound('wound_2')!;
    expect(FACE_MOUTH_ANCHORS.some((a) => a.x === cavityWound.x && a.y === cavityWound.y)).toBe(true);
    expect(sys.advanceStepProgress('wound_2', 'dental_drill', 1).status).toBe('wound_complete');

    const scratchWound = sys.getWound('wound_3')!;
    expect(FACE_SKIN_ANCHORS.some((a) => a.x === scratchWound.x && a.y === scratchWound.y)).toBe(true);
    expect(sys.advanceStepProgress('wound_3', 'antiseptic', 1).status).toBe('step_complete');
    expect(sys.advanceStepProgress('wound_3', 'bandage', 1).status).toBe('wound_complete');

    const burnWound = sys.getWound('wound_4')!;
    expect(FACE_SKIN_ANCHORS.some((a) => a.x === burnWound.x && a.y === burnWound.y)).toBe(true);
    expect(sys.advanceStepProgress('wound_4', 'cold_compress', 1).status).toBe('step_complete');
    expect(sys.advanceStepProgress('wound_4', 'antiseptic', 1).status).toBe('wound_complete');

    const bruiseWound = sys.getWound('wound_5')!;
    expect(FACE_SKIN_ANCHORS.some((a) => a.x === bruiseWound.x && a.y === bruiseWound.y)).toBe(true);
    expect(sys.advanceStepProgress('wound_5', 'cold_compress', 1).status).toBe('wound_complete');

    expect(sys.isComplete()).toBe(true);
    expect(sys.buildResult(false).curedInjuryIds).toEqual(['f1', 'f2', 'f3', 'f4', 'f5']);
  });

  it('kills the patient immediately on a single surgical mistake', () => {
    const sys = new DoctorMinigameSystem([], 100, 100);
    expect(sys.isPracticeSession()).toBe(true);
    expect(sys.getWoundsByRegion('body').length).toBeGreaterThan(0);
    expect(sys.getWoundsByRegion('face').length).toBeGreaterThan(0);

    const remaining = sys.registerMistake('forceps', 'eyedrops');
    expect(remaining).toBe(0);
    expect(sys.isDead()).toBe(true);
    expect(sys.isFailed()).toBe(true);

    const failResult = sys.buildResult(false);
    expect(failResult.failed).toBe(true);
    expect(failResult.patientDied).toBe(true);
    expect(failResult.fatalWrongTool).toBe('forceps');
    expect(failResult.fatalExpectedTool).toBe('eyedrops');
    expect(failResult.grade).toBe('C');
    expect(failResult.hpRestored).toBe(0);
    expect(failResult.curedInjuryIds).toEqual([]);
  });
});
