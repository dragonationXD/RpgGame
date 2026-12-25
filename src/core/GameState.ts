import { EventBus } from './EventBus';
import type {
  AllergenId,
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
import { AllergySystem } from '../systems/AllergySystem';
import { isFaceInjuryType } from '../systems/DoctorMinigameSystem';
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

const FACE_SKIN_ZONES = [
  'bodyZone.forehead',
  'bodyZone.left_cheek',
  'bodyZone.right_cheek',
  'bodyZone.nose',
  'bodyZone.chin',
  'bodyZone.left_jaw',
  'bodyZone.right_jaw',
];

const FACE_EYE_ZONES = ['bodyZone.left_eye', 'bodyZone.right_eye'];

const MAX_BODY_INJURIES = 3;
const MAX_FACE_INJURIES = 4;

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
  readonly allergy = new AllergySystem();

  private injuryCounter = 1;
  private victoryShown = false;
  private medicalSheetIntroShown = false;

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
    this.medicalSheetIntroShown = false;
    this.injuryCounter = 1;

    // Generate the player's medical & allergy sheet for this expedition.
    this.allergy.generateProfile(rng);

    // Pick a random starting facial skin condition so every run feels varied.
    const skinOptions: InjuryType[] = ['scratch', 'face_burn', 'bruise'];
    const randomSkinType = skinOptions[Math.floor(rng() * skinOptions.length) % skinOptions.length];
    const randomSkinZone = FACE_SKIN_ZONES[Math.floor(rng() * FACE_SKIN_ZONES.length) % FACE_SKIN_ZONES.length];

    // Starting injuries: 1 body wound + 3 facial wounds (eye, mouth, skin).
    this.injuries = [
      this.createInjury('shrapnel', 1, 'bodyZone.shoulder'),
      this.createInjury('conjunctivitis', 1, 'bodyZone.left_eye'),
      this.createInjury('cavity', 1, 'bodyZone.mouth'),
      this.createInjury(randomSkinType, 1, randomSkinZone),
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
    const region = isFaceInjuryType(type) ? 'face' : 'body';
    let bodyZoneKey = zoneKey;
    if (!bodyZoneKey) {
      if (type === 'conjunctivitis') {
        bodyZoneKey = FACE_EYE_ZONES[(this.injuryCounter - 2) % FACE_EYE_ZONES.length];
      } else if (type === 'cavity') {
        bodyZoneKey = 'bodyZone.mouth';
      } else if (region === 'face') {
        bodyZoneKey = FACE_SKIN_ZONES[(this.injuryCounter - 2) % FACE_SKIN_ZONES.length];
      } else {
        bodyZoneKey = BODY_ZONES[(this.injuryCounter - 2) % BODY_ZONES.length];
      }
    }
    return { id, type, severity, bodyZoneKey, region };
  }

  addInjury(type: InjuryType, severity: 1 | 2 = 1): InjuryInstance | null {
    const region = isFaceInjuryType(type) ? 'face' : 'body';
    const regionCount = this.injuries.filter((i) => i.region === region).length;
    const cap = region === 'face' ? MAX_FACE_INJURIES : MAX_BODY_INJURIES;
    if (regionCount >= cap) return null;
    const injury = this.createInjury(type, severity);
    this.injuries.push(injury);
    EventBus.emit('state:changed');
    return injury;
  }

  triggerAllergicReaction(allergenId: AllergenId): {
    triggered: boolean;
    damage: number;
    staminaLoss: number;
    injury: InjuryInstance | null;
    emergencyExtract: boolean;
  } {
    const def = this.allergy.checkPatchExposure(allergenId);
    if (!def) {
      return {
        triggered: false,
        damage: 0,
        staminaLoss: 0,
        injury: null,
        emergencyExtract: false,
      };
    }

    this.hp = Math.max(0, this.hp - def.damage);
    this.stamina = Math.max(0, this.stamina - def.staminaLoss);

    let added: InjuryInstance | null = null;
    const region = isFaceInjuryType(def.reactionInjury) ? 'face' : 'body';
    const regionCount = this.injuries.filter((i) => i.region === region).length;
    const cap = region === 'face' ? MAX_FACE_INJURIES : MAX_BODY_INJURIES;
    if (regionCount < cap) {
      added = this.createInjury(def.reactionInjury, 1);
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
    return {
      triggered: true,
      damage: def.damage,
      staminaLoss: def.staminaLoss,
      injury: added,
      emergencyExtract,
    };
  }

  damagePlayer(amount: number, injuryType?: InjuryType): { emergencyExtract: boolean; injury: InjuryInstance | null } {
    this.hp = Math.max(0, this.hp - amount);
    let added: InjuryInstance | null = null;
    if (injuryType) {
      const region = isFaceInjuryType(injuryType) ? 'face' : 'body';
      const regionCount = this.injuries.filter((i) => i.region === region).length;
      const cap = region === 'face' ? MAX_FACE_INJURIES : MAX_BODY_INJURIES;
      if (regionCount < cap) {
        added = this.createInjury(injuryType, 1);
        this.injuries.push(added);
      }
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

  useItem(itemId: string): { used: boolean; allergicTo?: AllergenId } {
    const stats = {
      hp: this.hp,
      maxHp: this.maxHp,
      stamina: this.stamina,
      maxStamina: this.maxStamina,
    };
    const result = this.inventory.useConsumable(itemId, stats, this.injuries);
    if (!result.used) return { used: false };
    this.hp = stats.hp;
    this.stamina = stats.stamina;
    if (result.curedInjuryId) {
      this.injuries = this.injuries.filter((i) => i.id !== result.curedInjuryId);
    }
    const allergen = this.allergy.checkItemExposure(itemId);
    if (allergen) {
      this.triggerAllergicReaction(allergen.id);
      return { used: true, allergicTo: allergen.id };
    }
    EventBus.emit('state:changed');
    return { used: true };
  }

  equipItem(itemId: string): { equipped: boolean; allergicTo?: AllergenId } {
    const result = this.inventory.equipItem(itemId, this.equipped);
    if (!result.equipped) return { equipped: false };
    this.maxStamina = this.party.getMaxStamina(this.equipped);
    this.stamina = Math.min(this.maxStamina, this.stamina + 15);
    const allergen = this.allergy.checkItemExposure(itemId);
    if (allergen) {
      this.triggerAllergicReaction(allergen.id);
      return { equipped: true, allergicTo: allergen.id };
    }
    EventBus.emit('state:changed');
    return { equipped: true };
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

  shouldShowMedicalSheetIntroOnce(): boolean {
    if (!this.medicalSheetIntroShown) {
      this.medicalSheetIntroShown = true;
      return true;
    }
    return false;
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
      medicalSheet: this.allergy.getProfile(),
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
