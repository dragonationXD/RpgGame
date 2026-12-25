import { EventBus } from './EventBus';
import type {
  DoctorMinigameResult,
  EquipSlot,
  GameStateSnapshot,
  InjuryInstance,
  InjuryType,
  ZoneId,
} from './types';
import { getItemDef } from '../data/items';
import { getNpcDef } from '../data/npcs';
import {
  PLAYER_SPAWN_TILE,
  tileToWorldCenter,
} from '../data/worldMap';
import { InventorySystem } from '../systems/InventorySystem';
import { InvestigationSystem } from '../systems/InvestigationSystem';
import { PartySystem } from '../systems/PartySystem';
import { PhysicalLaborSystem } from '../systems/PhysicalLaborSystem';

const BODY_ZONES = [
  'bodyZone.shoulder',
  'bodyZone.forearm',
  'bodyZone.chest',
  'bodyZone.rib',
  'bodyZone.leg',
];

class GameStateClass {
  hp = 72;
  maxHp = 100;
  stamina = 100;
  maxStamina = 100;
  credits = 85;
  currentZone: ZoneId = 'base_camp';
  playerX = tileToWorldCenter(PLAYER_SPAWN_TILE.x, PLAYER_SPAWN_TILE.y).x;
  playerY = tileToWorldCenter(PLAYER_SPAWN_TILE.x, PLAYER_SPAWN_TILE.y).y;
  inDoctorMinigame = false;

  injuries: InjuryInstance[] = [];
  equipped: Partial<Record<EquipSlot, string>> = {};
  clearedObstacleIds = new Set<string>();
  collectedPickupIds = new Set<string>();
  discoveredCluePersonIds = new Set<string>();
  purchasedIntelIds = new Set<string>();

  readonly inventory = new InventorySystem();
  readonly party = new PartySystem();
  readonly investigation = new InvestigationSystem();
  readonly labor = new PhysicalLaborSystem();

  private injuryCounter = 1;
  private victoryShown = false;

  constructor() {
    this.resetNewGame(false);
  }

  resetNewGame(emit = true, rng: () => number = Math.random): void {
    this.hp = 72;
    this.maxHp = 100;
    this.equipped = {};
    this.party.reset();
    this.maxStamina = this.party.getMaxStamina(this.equipped);
    this.stamina = this.maxStamina;
    this.credits = 85;
    this.currentZone = 'base_camp';
    const spawn = tileToWorldCenter(PLAYER_SPAWN_TILE.x, PLAYER_SPAWN_TILE.y);
    this.playerX = spawn.x;
    this.playerY = spawn.y;
    this.inDoctorMinigame = false;
    this.clearedObstacleIds.clear();
    this.collectedPickupIds.clear();
    this.discoveredCluePersonIds.clear();
    this.purchasedIntelIds.clear();
    this.victoryShown = false;
    this.injuryCounter = 1;

    // Starting injuries so the player can visit Dr. Clara Morales immediately.
    this.injuries = [
      this.createInjury('shrapnel', 1, 'bodyZone.shoulder'),
      this.createInjury('laceration', 1, 'bodyZone.forearm'),
    ];

    this.inventory.reset([
      { itemId: 'bandage', quantity: 2 },
      { itemId: 'ration_bar', quantity: 2 },
      { itemId: 'scrap_metal', quantity: 2 },
    ]);

    this.investigation.reset(rng);

    if (emit) {
      EventBus.emit('state:changed');
    }
  }

  private createInjury(type: InjuryType, severity: 1 | 2, zoneKey?: string): InjuryInstance {
    const id = `inj_${this.injuryCounter++}`;
    const bodyZoneKey = zoneKey ?? BODY_ZONES[(this.injuryCounter - 2) % BODY_ZONES.length];
    return { id, type, severity, bodyZoneKey };
  }

  addInjury(type: InjuryType, severity: 1 | 2 = 1): InjuryInstance | null {
    // Cap at 4 simultaneous injuries for clean doctor minigame layout.
    if (this.injuries.length >= 4) return null;
    const injury = this.createInjury(type, severity);
    this.injuries.push(injury);
    EventBus.emit('state:changed');
    return injury;
  }

  damagePlayer(amount: number, injuryType?: InjuryType): { emergencyExtract: boolean; injury: InjuryInstance | null } {
    this.hp = Math.max(0, this.hp - amount);
    let added: InjuryInstance | null = null;
    if (injuryType && this.injuries.length < 4) {
      added = this.createInjury(injuryType, 1);
      this.injuries.push(added);
    }

    const emergencyExtract = this.hp <= 0;
    if (emergencyExtract) {
      this.hp = 30;
      this.stamina = Math.min(this.maxStamina, 50);
      const spawn = tileToWorldCenter(PLAYER_SPAWN_TILE.x, PLAYER_SPAWN_TILE.y);
      this.playerX = spawn.x;
      this.playerY = spawn.y;
      this.currentZone = 'base_camp';
    }

    EventBus.emit('state:changed');
    return { emergencyExtract, injury: added };
  }

  restoreStaminaPassive(amount: number): void {
    if (this.stamina >= this.maxStamina) return;
    this.stamina = Math.min(this.maxStamina, this.stamina + amount);
  }

  spendStamina(amount: number): void {
    this.stamina = Math.max(0, this.stamina - amount);
    EventBus.emit('state:changed');
  }

  useItem(itemId: string): boolean {
    const stats = {
      hp: this.hp,
      maxHp: this.maxHp,
      stamina: this.stamina,
      maxStamina: this.maxStamina,
    };
    const result = this.inventory.useConsumable(itemId, stats, this.injuries);
    if (!result.used) return false;
    this.hp = stats.hp;
    this.stamina = stats.stamina;
    if (result.curedInjuryId) {
      this.injuries = this.injuries.filter((i) => i.id !== result.curedInjuryId);
    }
    EventBus.emit('state:changed');
    return true;
  }

  equipItem(itemId: string): boolean {
    const result = this.inventory.equipItem(itemId, this.equipped);
    if (!result.equipped) return false;
    this.maxStamina = this.party.getMaxStamina(this.equipped);
    this.stamina = Math.min(this.maxStamina, this.stamina + 15);
    EventBus.emit('state:changed');
    return true;
  }

  buyItem(itemId: string, price: number): boolean {
    if (this.credits < price) return false;
    const def = getItemDef(itemId);
    if (!def) return false;
    if (!def.stackable && this.inventory.hasItem(itemId)) return false;
    this.credits -= price;
    this.inventory.addItem(itemId, 1);
    EventBus.emit('state:changed');
    return true;
  }

  sellItem(npcId: string, itemId: string): { sold: boolean; price: number } {
    const npc = getNpcDef(npcId);
    const def = getItemDef(itemId);
    if (!npc || !def || def.sellPrice <= 0) return { sold: false, price: 0 };
    if (npc.buyCategories && !npc.buyCategories.includes(def.category)) {
      return { sold: false, price: 0 };
    }
    if (!this.inventory.hasItem(itemId, 1)) return { sold: false, price: 0 };

    const multiplier = npc.sellMultiplier ?? 1;
    const price = Math.round(def.sellPrice * multiplier);
    this.inventory.removeItem(itemId, 1);
    this.credits += price;
    EventBus.emit('state:changed');
    return { sold: true, price };
  }

  buyIntel(intelId: string, personId: string, price: number): boolean {
    if (this.purchasedIntelIds.has(intelId) || this.credits < price) return false;
    this.credits -= price;
    this.purchasedIntelIds.add(intelId);
    this.investigation.revealSector(personId);
    EventBus.emit('state:changed');
    return true;
  }

  upgradeTool(): boolean {
    const result = this.party.upgradeTool(this.credits, this.inventory);
    if (!result.upgraded) return false;
    this.credits = result.remainingCredits;
    EventBus.emit('state:changed');
    return true;
  }

  applyDoctorResult(result: DoctorMinigameResult): void {
    this.inDoctorMinigame = false;
    if (!result.aborted) {
      this.hp = Math.min(this.maxHp, this.hp + result.hpRestored);
      this.stamina = Math.min(this.maxStamina, this.stamina + result.staminaRestored);
      if (result.curedInjuryIds.length > 0) {
        const curedSet = new Set(result.curedInjuryIds);
        this.injuries = this.injuries.filter((i) => !curedSet.has(i.id));
      }
    }
    EventBus.emit('state:changed');
  }

  shouldOpenVictoryOnce(): boolean {
    if (!this.victoryShown && this.investigation.isExpeditionComplete()) {
      this.victoryShown = true;
      return true;
    }
    return false;
  }

  getSnapshot(): GameStateSnapshot {
    const summary = this.investigation.getSummary();
    return {
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      stamina: Math.round(this.stamina),
      maxStamina: this.maxStamina,
      credits: this.credits,
      toolTier: this.party.getToolTier(),
      injuries: this.injuries.map((i) => ({ ...i })),
      inventory: this.inventory.getSlots(),
      equipped: { ...this.equipped },
      currentZone: this.currentZone,
      playerX: this.playerX,
      playerY: this.playerY,
      missingPersons: this.investigation.getRecords(),
      clearedObstacleIds: Array.from(this.clearedObstacleIds),
      collectedPickupIds: Array.from(this.collectedPickupIds),
      discoveredCluePersonIds: Array.from(this.discoveredCluePersonIds),
      purchasedIntelIds: Array.from(this.purchasedIntelIds),
      expeditionComplete: summary.expeditionComplete,
      rescuedCount: summary.rescuedCount,
      recoveredCount: summary.recoveredCount,
      resolvedCount: summary.resolvedCount,
      totalPersons: summary.totalPersons,
      inDoctorMinigame: this.inDoctorMinigame,
    };
  }
}

export const GameState = new GameStateClass();
