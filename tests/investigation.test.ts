import { describe, expect, it } from 'vitest';
import { GameState } from '../src/core/GameState';
import type { EquipSlot } from '../src/core/types';
import { buildApartmentTileGrid, isAptSolidTile } from '../src/data/apartmentMap';
import { APARTMENT_NPCS, FIELD_MISSION_NPCS } from '../src/data/npcs';
import { WORLD_OBSTACLES } from '../src/data/worldMap';
import { InventorySystem } from '../src/systems/InventorySystem';
import { InvestigationSystem } from '../src/systems/InvestigationSystem';
import { PartySystem } from '../src/systems/PartySystem';
import { PhysicalLaborSystem } from '../src/systems/PhysicalLaborSystem';

describe('Party, Physical Labor, and Investigation systems', () => {
  it('contains the exact 5-member squad with required specialist roles', () => {
    const party = new PartySystem();
    const members = party.getMembers();
    expect(members).toHaveLength(5);

    const roles = members.map((m) => m.role);
    expect(roles.filter((r) => r === 'physical_specialist')).toHaveLength(1);
    expect(roles.filter((r) => r === 'mechanic')).toHaveLength(1);
    expect(roles.filter((r) => r === 'investigator')).toHaveLength(1);
    expect(roles.filter((r) => r === 'supply_merchant')).toHaveLength(1);
    expect(roles.filter((r) => r === 'intel_merchant')).toHaveLength(1);
  });

  it('upgrades tools via Mechanic and reduces physical labor stamina cost and injury risk', () => {
    const party = new PartySystem();
    const inv = new InventorySystem([
      { itemId: 'scrap_metal', quantity: 4 },
      { itemId: 'battery_cell', quantity: 2 },
    ]);
    const equipped: Partial<Record<EquipSlot, string>> = {};
    const labor = new PhysicalLaborSystem();
    const rubble = WORLD_OBSTACLES[0];

    const before = labor.previewObstacle(rubble, 100, party, equipped);
    expect(before.canClear).toBe(true);

    const upgrade = party.upgradeTool(100, inv);
    expect(upgrade.upgraded).toBe(true);
    expect(upgrade.newTier).toBe(2);
    expect(upgrade.remainingCredits).toBe(40);

    equipped.hands = 'work_gloves';
    const after = labor.previewObstacle(rubble, 100, party, equipped);
    expect(after.staminaCost).toBeLessThan(before.staminaCost);
    expect(after.injuryChance).toBeLessThan(before.injuryChance);
  });

  it('blocks tier-2 obstacles until tool is upgraded and tracks alive/deceased resolution', () => {
    const party = new PartySystem();
    const labor = new PhysicalLaborSystem();
    const quarryBoulder = WORLD_OBSTACLES.find((o) => o.id === 'obs_quarry_boulder')!;

    const locked = labor.previewObstacle(quarryBoulder, 100, party, {});
    expect(locked.canClear).toBe(false);
    expect(locked.reason).toBe('tool_too_low');

    const investigation = new InvestigationSystem(() => 0.1);
    const records = investigation.getRecords();
    expect(records).toHaveLength(5);

    expect(records.some((r) => r.fate === 'alive')).toBe(true);
    expect(records.some((r) => r.fate === 'deceased')).toBe(true);

    const hannahRes = investigation.resolvePerson('hannah_lind');
    expect(hannahRes.resolved).toBe(true);
    expect(hannahRes.fate).toBe('deceased');
    expect(hannahRes.recoveryItemId).toBe('dog_tags_lind');

    for (const rec of records) {
      investigation.resolvePerson(rec.id);
    }

    const summary = investigation.getSummary();
    expect(summary.resolvedCount).toBe(5);
    expect(summary.expeditionComplete).toBe(true);
  });

  it('starts Level 1 in the Apartment without Dr. Morales and deploys squad across Valley zones', () => {
    GameState.resetNewGame(false);
    expect(GameState.inApartment).toBe(true);
    expect(GameState.currentZone).toBe('apartment');
    expect(GameState.missionStarted).toBe(false);

    // Apartment has all 4 squad teammates and NO Dr. Morales
    expect(APARTMENT_NPCS).toHaveLength(4);
    expect(APARTMENT_NPCS.some((n) => n.kind === 'doctor')).toBe(false);
    const investigator = APARTMENT_NPCS.find((n) => n.kind === 'investigator')!;
    expect(investigator.name).toBe('Valeria Cole');

    const aptGrid = buildApartmentTileGrid();
    for (const npc of APARTMENT_NPCS) {
      expect(isAptSolidTile(aptGrid[npc.aptTileY!][npc.aptTileX!])).toBe(false);
    }

    // Valley mission excludes Dr. Morales and scatters all 4 teammates across distinct zones
    expect(FIELD_MISSION_NPCS).toHaveLength(4);
    expect(FIELD_MISSION_NPCS.some((n) => n.kind === 'doctor')).toBe(false);
    const zones = new Set(FIELD_MISSION_NPCS.map((n) => n.fieldZoneId));
    expect(zones).toEqual(
      new Set(['sunken_highway', 'rusted_foundry', 'whispering_pines', 'dead_signal_ridge']),
    );
    for (const npc of FIELD_MISSION_NPCS) {
      expect(npc.fieldLeadPersonId).toBeTruthy();
      expect(npc.fieldReportKey).toBeTruthy();
    }

    // Deploying via Valeria transitions into the Valley mission
    GameState.deployToValley();
    expect(GameState.inApartment).toBe(false);
    expect(GameState.missionStarted).toBe(true);
    expect(GameState.currentZone).toBe('base_camp');

    // Returning via squad van to Dr. Morales' Clinic preserves mission progress
    GameState.returnToApartment(true);
    expect(GameState.inApartment).toBe(true);
    expect(GameState.currentZone).toBe('apartment');
    expect(GameState.missionStarted).toBe(true);
    expect(GameState.consumePendingClinicOpen()).toBe(true);
    expect(GameState.consumePendingClinicOpen()).toBe(false);
  });
});
