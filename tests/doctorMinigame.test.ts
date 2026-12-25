import { describe, expect, it } from 'vitest';
import { GameState } from '../src/core/GameState';
import type { InjuryInstance } from '../src/core/types';
import { WORLD_OBSTACLES } from '../src/data/worldMap';
import {
  DoctorMinigameSystem,
  FACE_EYE_ANCHORS,
  FACE_MOUTH_ANCHORS,
  FACE_SKIN_ANCHORS,
} from '../src/systems/DoctorMinigameSystem';
import { PartySystem } from '../src/systems/PartySystem';
import { PhysicalLaborSystem } from '../src/systems/PhysicalLaborSystem';

describe('DoctorMinigameSystem', () => {
  it('follows required clinical pipelines including allergic_rash and awards S grade', () => {
    const injuries: InjuryInstance[] = [
      { id: 'inj_1', type: 'shrapnel', severity: 1, bodyZoneKey: 'bodyZone.left_arm', region: 'body' },
      { id: 'inj_2', type: 'laceration', severity: 1, bodyZoneKey: 'bodyZone.chest', region: 'body' },
      { id: 'inj_3', type: 'allergic_rash', severity: 1, bodyZoneKey: 'bodyZone.right_arm', region: 'body' },
    ];
    const sys = new DoctorMinigameSystem(injuries, 60, 100);
    expect(sys.getWounds()).toHaveLength(3);

    expect(sys.advanceStepProgress('wound_1', 'antiseptic', 1).status).toBe('invalid');
    expect(sys.advanceStepProgress('wound_1', 'forceps', 1).status).toBe('step_complete');
    expect(sys.advanceStepProgress('wound_1', 'antiseptic', 1).status).toBe('step_complete');
    expect(sys.advanceStepProgress('wound_1', 'bandage', 1).status).toBe('wound_complete');

    expect(sys.advanceStepProgress('wound_2', 'antiseptic', 1).status).toBe('step_complete');
    expect(sys.hitStitchNode('wound_2', 'suture').status).toBe('stitch_added');
    expect(sys.hitStitchNode('wound_2', 'suture').status).toBe('stitch_added');
    expect(sys.hitStitchNode('wound_2', 'suture').status).toBe('step_complete');
    expect(sys.advanceStepProgress('wound_2', 'bandage', 1).status).toBe('wound_complete');

    expect(sys.advanceStepProgress('wound_3', 'cold_compress', 1).status).toBe('step_complete');
    expect(sys.advanceStepProgress('wound_3', 'antiseptic', 1).status).toBe('wound_complete');

    expect(sys.isComplete()).toBe(true);
    const result = sys.buildResult(false);
    expect(result.grade).toBe('S');
    expect(result.patientDied).toBe(false);
    expect(result.hpRestored).toBe(40);
    expect(result.curedInjuryIds).toEqual(['inj_1', 'inj_2', 'inj_3']);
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

  it('infects a limb on the 1st mistake and amputates only on a 2nd mistake', () => {
    const injuries: InjuryInstance[] = [
      { id: 'e1', type: 'conjunctivitis', severity: 1, bodyZoneKey: 'bodyZone.left_eye', region: 'face' },
      { id: 't1', type: 'cavity', severity: 1, bodyZoneKey: 'bodyZone.mouth', region: 'face' },
      { id: 'l1', type: 'shrapnel', severity: 1, bodyZoneKey: 'bodyZone.left_arm', region: 'body' },
      { id: 'g1', type: 'laceration', severity: 1, bodyZoneKey: 'bodyZone.right_leg', region: 'body' },
    ];
    const sys = new DoctorMinigameSystem(injuries, 60, 100);

    const eyeMistake = sys.registerWoundMistake('wound_1', 'forceps', 'eyedrops');
    expect(eyeMistake.fatal).toBe(false);
    expect(eyeMistake.lostPart).toBe('left_eye');

    const toothMistake = sys.registerWoundMistake('wound_2', 'bandage', 'dental_drill');
    expect(toothMistake.fatal).toBe(false);
    expect(toothMistake.lostPart).toBe('tooth');

    // 1st mistake on left arm -> infects it (does NOT lose limb yet!)
    const armInfect = sys.registerWoundMistake('wound_3', 'eyedrops', 'forceps');
    expect(armInfect.fatal).toBe(false);
    expect(armInfect.consequence).toBe('infect_limb');
    expect(armInfect.lostPart).toBe('left_arm');
    expect(sys.getWound('wound_3')?.type).toBe('limb_infection');
    expect(sys.getWound('wound_3')?.treated).toBe(false);
    expect(sys.buildResult(false).lostLimbs).toEqual([]);

    // Treating the infected arm properly saves it!
    expect(sys.advanceStepProgress('wound_3', 'antiseptic', 1).status).toBe('step_complete');
    expect(sys.advanceStepProgress('wound_3', 'bandage', 1).status).toBe('wound_complete');
    expect(sys.buildResult(false).lostLimbs).toEqual([]);

    // 1st mistake on right leg -> infects it; 2nd mistake -> amputates it!
    const legInfect = sys.registerWoundMistake('wound_4', 'dental_drill', 'antiseptic');
    expect(legInfect.consequence).toBe('infect_limb');
    const legAmputate = sys.registerWoundMistake('wound_4', 'eyedrops', 'antiseptic');
    expect(legAmputate.fatal).toBe(false);
    expect(legAmputate.consequence).toBe('lose_limb');
    expect(legAmputate.lostPart).toBe('right_leg');

    expect(sys.isDead()).toBe(false);
    expect(sys.isComplete()).toBe(true);

    const res = sys.buildResult(false);
    expect(res.patientDied).toBe(false);
    expect(res.lostEyes).toEqual(['left_eye']);
    expect(res.lostTeethGained).toBe(1);
    expect(res.lostLimbs).toEqual(['right_leg']);

    // Verify gameplay penalties when persisted into GameState
    GameState.resetNewGame(false);
    const speedBefore = GameState.getMovementSpeedMultiplier();
    GameState.applyDoctorResult(res);
    expect(GameState.permanentLosses.lostEyes).toContain('left_eye');
    expect(GameState.permanentLosses.lostTeeth).toBe(1);
    expect(GameState.permanentLosses.lostLimbs).toEqual(['right_leg']);
    expect(GameState.getMovementSpeedMultiplier()).toBeLessThan(speedBefore);

    const party = new PartySystem();
    const labor = new PhysicalLaborSystem();
    const obs = WORLD_OBSTACLES[0];
    const normalCost = labor.previewObstacle(obs, 100, party, {}, []).staminaCost;
    const oneArmCost = labor.previewObstacle(obs, 100, party, {}, ['left_arm']).staminaCost;
    expect(oneArmCost).toBeGreaterThan(normalCost);
  });

  it('persists limb infection and slows movement if surgery is aborted after infecting a leg', () => {
    GameState.resetNewGame(false);
    const inj: InjuryInstance = {
      id: 'inj_leg',
      type: 'laceration',
      severity: 1,
      bodyZoneKey: 'bodyZone.left_leg',
      region: 'body',
    };
    GameState.injuries = [inj];
    const sys = new DoctorMinigameSystem(GameState.injuries, 80, 100);
    expect(sys.registerWoundMistake('wound_1', 'eyedrops', 'antiseptic').consequence).toBe('infect_limb');

    const abortedRes = sys.buildResult(true);
    expect(abortedRes.aborted).toBe(true);
    expect(abortedRes.persistedInfections).toHaveLength(1);

    GameState.applyDoctorResult(abortedRes);
    expect(GameState.injuries.some((i) => i.id === 'inj_leg' && i.type === 'limb_infection')).toBe(true);
    expect(GameState.getMovementSpeedMultiplier()).toBeCloseTo(0.85, 2);
  });

  it('persists lost leg, eyes, teeth, and treated wounds even when exiting surgery early', () => {
    GameState.resetNewGame(false);
    const injLeg: InjuryInstance = {
      id: 'inj_leg_2',
      type: 'limb_infection',
      severity: 1,
      bodyZoneKey: 'bodyZone.left_leg',
      region: 'body',
    };
    const injOther: InjuryInstance = {
      id: 'inj_eye_2',
      type: 'conjunctivitis',
      severity: 1,
      bodyZoneKey: 'bodyZone.right_eye',
      region: 'face',
    };
    const injCavity: InjuryInstance = {
      id: 'inj_cav_2',
      type: 'cavity',
      severity: 1,
      bodyZoneKey: 'bodyZone.mouth',
      region: 'face',
    };
    GameState.injuries = [injLeg, injOther, injCavity];

    const sys = new DoctorMinigameSystem(GameState.injuries, 80, 100);
    // Lose leg (already infected) and heal eye, leave cavity untreated, then abort!
    expect(sys.registerWoundMistake('wound_1', 'eyedrops', 'antiseptic').consequence).toBe('lose_limb');
    expect(sys.advanceStepProgress('wound_2', 'eyedrops', 1).status).toBe('wound_complete');

    const abortedRes = sys.buildResult(true);
    expect(abortedRes.aborted).toBe(true);
    expect(abortedRes.lostLimbs).toEqual(['left_leg']);
    expect(abortedRes.curedInjuryIds).toContain('inj_eye_2');
    expect(abortedRes.curedInjuryIds).not.toContain('inj_cav_2');

    GameState.applyDoctorResult(abortedRes);
    expect(GameState.permanentLosses.lostLimbs).toEqual(['left_leg']);
    expect(GameState.getMovementSpeedMultiplier()).toBeCloseTo(0.68, 2);
    expect(GameState.injuries.some((i) => i.id === 'inj_leg_2')).toBe(false);
    expect(GameState.injuries.some((i) => i.id === 'inj_eye_2')).toBe(false);
    expect(GameState.injuries.some((i) => i.id === 'inj_cav_2')).toBe(true);
  });

  it('kills the patient immediately on a vital surgical mistake', () => {
    const sys = new DoctorMinigameSystem(
      [{ id: 'v1', type: 'laceration', severity: 1, bodyZoneKey: 'bodyZone.chest', region: 'body' }],
      70,
      100,
    );

    const vitalMistake = sys.registerWoundMistake('wound_1', 'forceps', 'antiseptic');
    expect(vitalMistake.fatal).toBe(true);
    expect(sys.isDead()).toBe(true);
    expect(sys.isFailed()).toBe(true);

    const failResult = sys.buildResult(false);
    expect(failResult.failed).toBe(true);
    expect(failResult.patientDied).toBe(true);
    expect(failResult.fatalWrongTool).toBe('forceps');
    expect(failResult.fatalExpectedTool).toBe('antiseptic');
    expect(failResult.grade).toBe('C');
    expect(failResult.hpRestored).toBe(0);
    expect(failResult.curedInjuryIds).toEqual([]);
  });

  it('causes total blindness when both eyes are lost', () => {
    const sys = new DoctorMinigameSystem(
      [
        { id: 'e1', type: 'conjunctivitis', severity: 1, bodyZoneKey: 'bodyZone.left_eye', region: 'face' },
        { id: 'e2', type: 'conjunctivitis', severity: 1, bodyZoneKey: 'bodyZone.right_eye', region: 'face' },
      ],
      90,
      100,
    );
    expect(sys.registerWoundMistake('wound_1', 'forceps', 'eyedrops').lostPart).toBe('left_eye');
    expect(sys.registerWoundMistake('wound_2', 'forceps', 'eyedrops').lostPart).toBe('right_eye');
    expect(sys.isDead()).toBe(false);

    GameState.resetNewGame(false);
    GameState.applyDoctorResult(sys.buildResult(false));
    expect(GameState.isTotallyBlind()).toBe(true);
    expect(GameState.getSnapshot().isTotallyBlind).toBe(true);
  });
});
