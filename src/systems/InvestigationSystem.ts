import type { MissingPersonFate, MissingPersonRecord } from '../core/types';
import { MISSING_PERSONS } from '../data/missingPersons';

export interface ResolvePersonResult {
  resolved: boolean;
  fate?: MissingPersonFate;
  rewardCredits: number;
  recoveryItemId?: string;
  allComplete: boolean;
}

export class InvestigationSystem {
  private records: MissingPersonRecord[] = [];

  constructor(rng: () => number = Math.random) {
    this.reset(rng);
  }

  reset(rng: () => number = Math.random): void {
    this.records = MISSING_PERSONS.map((def) => {
      const fate: MissingPersonFate =
        def.fixedFate ?? (rng() < 0.5 ? 'alive' : 'deceased');
      return {
        id: def.id,
        name: def.name,
        zoneId: def.zoneId,
        tileX: def.tileX,
        tileY: def.tileY,
        fate,
        status: 'missing',
        clueDiscovered: false,
        sectorRevealed: false,
        clueNoteKey: def.clueNoteKey,
        hintKey: def.hintKey,
        rewardCredits: def.rewardCredits,
        recoveryItemId: def.recoveryItemId,
        aliveDialogueKey: def.aliveDialogueKey,
        deceasedDialogueKey: def.deceasedDialogueKey,
        resolvedAliveKey: def.resolvedAliveKey,
        resolvedDeceasedKey: def.resolvedDeceasedKey,
      };
    });
  }

  getRecords(): MissingPersonRecord[] {
    return this.records.map((r) => ({ ...r }));
  }

  getRecord(personId: string): MissingPersonRecord | undefined {
    return this.records.find((r) => r.id === personId);
  }

  discoverClue(personId: string): { isNew: boolean; record?: MissingPersonRecord } {
    const record = this.records.find((r) => r.id === personId);
    if (!record) return { isNew: false };
    const isNew = !record.clueDiscovered;
    record.clueDiscovered = true;
    record.sectorRevealed = true;
    if (record.status === 'missing') {
      record.status = 'clue_found';
    }
    return { isNew, record: { ...record } };
  }

  revealSector(personId: string): boolean {
    const record = this.records.find((r) => r.id === personId);
    if (!record) return false;
    record.sectorRevealed = true;
    return true;
  }

  revealAllUnresolvedSectors(): number {
    let count = 0;
    for (const record of this.records) {
      if (!record.sectorRevealed && (record.status === 'missing' || record.status === 'clue_found')) {
        record.sectorRevealed = true;
        count += 1;
      }
    }
    return count;
  }

  resolvePerson(personId: string): ResolvePersonResult {
    const record = this.records.find((r) => r.id === personId);
    if (!record || record.status === 'rescued' || record.status === 'recovered') {
      return {
        resolved: false,
        rewardCredits: 0,
        allComplete: this.isExpeditionComplete(),
      };
    }

    record.sectorRevealed = true;
    record.status = record.fate === 'alive' ? 'rescued' : 'recovered';

    return {
      resolved: true,
      fate: record.fate,
      rewardCredits: record.rewardCredits,
      recoveryItemId: record.fate === 'deceased' ? record.recoveryItemId : undefined,
      allComplete: this.isExpeditionComplete(),
    };
  }

  getSummary(): {
    rescuedCount: number;
    recoveredCount: number;
    resolvedCount: number;
    totalPersons: number;
    expeditionComplete: boolean;
  } {
    const rescuedCount = this.records.filter((r) => r.status === 'rescued').length;
    const recoveredCount = this.records.filter((r) => r.status === 'recovered').length;
    const resolvedCount = rescuedCount + recoveredCount;
    const totalPersons = this.records.length;
    return {
      rescuedCount,
      recoveredCount,
      resolvedCount,
      totalPersons,
      expeditionComplete: resolvedCount === totalPersons && totalPersons > 0,
    };
  }

  isExpeditionComplete(): boolean {
    return this.getSummary().expeditionComplete;
  }
}
