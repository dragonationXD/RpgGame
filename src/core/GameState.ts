import { EventBus } from './EventBus';
import type {
  AllergenId,
  CombatResult,
  DoctorMinigameResult,
  EquipSlot,
  EyeSide,
  GameStateSnapshot,
  InjuryInstance,
  InjuryType,
  LimbBleedInstance,
  LimbPart,
  PermanentLosses,
  ZoneId,
} from './types';
import { APT_RETURN_TILE, APT_SPAWN_TILE } from '../data/apartmentMap';
import { getItemDef } from '../data/items';
import { getNpcDef } from '../data/npcs';
import { DUAL_LEGS_BUNDLE_PRICE, getProstheticOffer } from '../data/party';
import {
  PLAYER_SPAWN_TILE,
  tileToWorldCenter,
} from '../data/worldMap';
import { AllergySystem } from '../systems/AllergySystem';
import { emptyPermanentLosses, isFaceInjuryType } from '../systems/DoctorMinigameSystem';
import { type BandageTarget, HealthSystem } from '../systems/HealthSystem';
import { InventorySystem } from '../systems/InventorySystem';
import { InvestigationSystem } from '../systems/InvestigationSystem';
import { PartySystem } from '../systems/PartySystem';
import { PhysicalLaborSystem } from '../systems/PhysicalLaborSystem';

const BODY_LIMB_ZONES: Array<{ zoneKey: string; part: LimbPart }> = [
  { zoneKey: 'bodyZone.left_arm', part: 'left_arm' },
  { zoneKey: 'bodyZone.right_arm', part: 'right_arm' },
  { zoneKey: 'bodyZone.left_leg', part: 'left_leg' },
  { zoneKey: 'bodyZone.right_leg', part: 'right_leg' },
];

const BODY_VITAL_ZONES = ['bodyZone.chest', 'bodyZone.rib'];

const FACE_SKIN_ZONES = [
  'bodyZone.forehead',
  'bodyZone.left_cheek',
  'bodyZone.right_cheek',
  'bodyZone.nose',
  'bodyZone.chin',
  'bodyZone.left_jaw',
  'bodyZone.right_jaw',
];

const FACE_EYE_ZONES: Array<{ zoneKey: string; part: EyeSide }> = [
  { zoneKey: 'bodyZone.left_eye', part: 'left_eye' },
  { zoneKey: 'bodyZone.right_eye', part: 'right_eye' },
];

const MAX_BODY_INJURIES = 4;
const MAX_FACE_INJURIES = 4;
export const CAVITY_SUGAR_THRESHOLD = 6;
export const FATAL_BLOOD_THRESHOLD_PCT = 58;

class GameStateClass {
  hp = 100;
  maxHp = 100;
  stamina = 100;
  maxStamina = 100;
  credits = 85;
  sugarIntake = 0;
  currentZone: ZoneId = 'apartment';
  playerX = tileToWorldCenter(APT_SPAWN_TILE.x, APT_SPAWN_TILE.y).x;
  playerY = tileToWorldCenter(APT_SPAWN_TILE.x, APT_SPAWN_TILE.y).y;
  inApartment = true;
  missionStarted = false;
  inDoctorMinigame = false;
  inCombat = false;

  injuries: InjuryInstance[] = [];
  limbBleeds: LimbBleedInstance[] = [];
  permanentLosses: PermanentLosses = emptyPermanentLosses();
  prostheticLimbs: LimbPart[] = [];
  equipped: Partial<Record<EquipSlot, string>> = {};
  clearedObstacleIds = new Set<string>();
  collectedPickupIds = new Set<string>();
  discoveredCluePersonIds = new Set<string>();
  purchasedIntelIds = new Set<string>();
  defeatedEnemyIds = new Set<string>();

  readonly inventory = new InventorySystem();
  readonly party = new PartySystem();
  readonly investigation = new InvestigationSystem();
  readonly labor = new PhysicalLaborSystem();
  readonly allergy = new AllergySystem();
  readonly health = new HealthSystem();

  private injuryCounter = 1;
  private victoryShown = false;
  private medicalSheetIntroShown = false;
  private openClinicOnApartmentEnter = false;

  constructor() {
    this.resetNewGame(false);
  }

  resetNewGame(emit = true, rng: () => number = Math.random): void {
    this.hp = 100;
    this.maxHp = 100;
    this.equipped = {};
    this.party.reset();
    this.maxStamina = this.party.getMaxStamina(this.equipped);
    this.stamina = this.maxStamina;
    this.credits = 85;
    this.sugarIntake = 0;
    this.currentZone = 'apartment';
    const spawn = tileToWorldCenter(APT_SPAWN_TILE.x, APT_SPAWN_TILE.y);
    this.playerX = spawn.x;
    this.playerY = spawn.y;
    this.inApartment = true;
    this.missionStarted = false;
    this.openClinicOnApartmentEnter = false;
    this.inDoctorMinigame = false;
    this.inCombat = false;
    this.clearedObstacleIds.clear();
    this.collectedPickupIds.clear();
    this.discoveredCluePersonIds.clear();
    this.purchasedIntelIds.clear();
    this.defeatedEnemyIds.clear();
    this.victoryShown = false;
    this.medicalSheetIntroShown = false;
    this.injuryCounter = 1;
    this.permanentLosses = emptyPermanentLosses();
    this.prostheticLimbs = [];

    // Generate the player's medical & allergy sheet for this expedition.
    this.allergy.generateProfile(rng);

    // Start completely healthy: illnesses & injuries arise from player decisions & hazards.
    this.injuries = [];
    this.limbBleeds = [];

    this.inventory.reset([
      { itemId: 'bandage', quantity: 2 },
      { itemId: 'compression_wrap', quantity: 1 },
      { itemId: 'ration_bar', quantity: 2 },
      { itemId: 'sweet_candy', quantity: 2 },
      { itemId: 'chocolate_bar', quantity: 2 },
      { itemId: 'scrap_metal', quantity: 2 },
    ]);

    this.investigation.reset(rng);

    if (emit) {
      EventBus.emit('state:changed');
    }
  }

  private pickAvailableBodyZone(): string {
    const intactLimbs = BODY_LIMB_ZONES.filter(
      (z) =>
        !this.permanentLosses.lostLimbs.includes(z.part) &&
        !this.prostheticLimbs.includes(z.part),
    );
    const pool = [
      ...intactLimbs.map((z) => z.zoneKey),
      ...BODY_VITAL_ZONES,
    ];
    return pool[(this.injuryCounter - 2) % pool.length];
  }

  private pickAvailableEyeZone(): string | null {
    const intactEyes = FACE_EYE_ZONES.filter(
      (e) => !this.permanentLosses.lostEyes.includes(e.part),
    );
    if (intactEyes.length === 0) return null;
    return intactEyes[(this.injuryCounter - 2) % intactEyes.length].zoneKey;
  }

  private createInjury(type: InjuryType, severity: 1 | 2, zoneKey?: string): InjuryInstance {
    const id = `inj_${this.injuryCounter++}`;
    const region = isFaceInjuryType(type) ? 'face' : 'body';
    let bodyZoneKey = zoneKey;
    if (!bodyZoneKey) {
      if (type === 'conjunctivitis') {
        bodyZoneKey = this.pickAvailableEyeZone() ?? 'bodyZone.left_eye';
      } else if (type === 'cavity') {
        bodyZoneKey = 'bodyZone.mouth';
      } else if (region === 'face') {
        bodyZoneKey = FACE_SKIN_ZONES[(this.injuryCounter - 2) % FACE_SKIN_ZONES.length];
      } else {
        bodyZoneKey = this.pickAvailableBodyZone();
      }
    }
    return this.health.attachInjuryBleed({ id, type, severity, bodyZoneKey, region });
  }

  addLimbLoss(part: LimbPart, startBleeding = true): void {
    const alreadyLost = this.permanentLosses.lostLimbs.includes(part);
    if (!alreadyLost) {
      this.permanentLosses.lostLimbs.push(part);
    }
    const lostZoneKey = `bodyZone.${part}`;
    this.injuries = this.injuries.filter((i) => i.bodyZoneKey !== lostZoneKey);
    if (startBleeding) {
      const existing = this.limbBleeds.find((lb) => lb.part === part);
      const fresh = this.health.createLimbBleed(part);
      if (existing) {
        existing.bleedState = fresh.bleedState;
        existing.bleedRatePerSec = fresh.bleedRatePerSec;
        existing.scarProgress = fresh.scarProgress;
        existing.scarDurationSec = fresh.scarDurationSec;
      } else {
        this.limbBleeds.push(fresh);
      }
    }
    EventBus.emit('state:changed');
  }

  addInjury(type: InjuryType, severity: 1 | 2 = 1): InjuryInstance | null {
    if (type === 'conjunctivitis' && !this.pickAvailableEyeZone()) {
      return null;
    }
    const region = isFaceInjuryType(type) ? 'face' : 'body';
    const regionCount = this.injuries.filter((i) => i.region === region).length;
    const cap = region === 'face' ? MAX_FACE_INJURIES : MAX_BODY_INJURIES;
    if (regionCount >= cap) return null;
    const injury = this.createInjury(type, severity);
    this.injuries.push(injury);
    EventBus.emit('state:changed');
    return injury;
  }

  getBloodPercent(): number {
    return Math.max(0, Math.min(100, Math.round((this.hp / this.maxHp) * 100)));
  }

  isBloodLossFatal(): boolean {
    return this.getBloodPercent() <= FATAL_BLOOD_THRESHOLD_PCT;
  }

  triggerAllergicReaction(allergenId: AllergenId): {
    triggered: boolean;
    damage: number;
    staminaLoss: number;
    bodyInjury: InjuryInstance | null;
    faceInjury: InjuryInstance | null;
    died: boolean;
  } {
    const def = this.allergy.checkPatchExposure(allergenId);
    if (!def) {
      return {
        triggered: false,
        damage: 0,
        staminaLoss: 0,
        bodyInjury: null,
        faceInjury: null,
        died: false,
      };
    }

    this.hp = Math.max(0, this.hp - def.damage);
    this.stamina = Math.max(0, this.stamina - def.staminaLoss);

    let bodyInjury: InjuryInstance | null = null;
    const bodyCount = this.injuries.filter((i) => i.region === 'body').length;
    if (bodyCount < MAX_BODY_INJURIES) {
      bodyInjury = this.createInjury(def.bodyInjury, 1);
      this.injuries.push(bodyInjury);
    }

    let faceInjury: InjuryInstance | null = null;
    const faceCount = this.injuries.filter((i) => i.region === 'face').length;
    const canApplyFace =
      def.faceInjury !== 'conjunctivitis' || this.pickAvailableEyeZone() !== null;
    if (faceCount < MAX_FACE_INJURIES && canApplyFace) {
      faceInjury = this.createInjury(def.faceInjury, 1);
      this.injuries.push(faceInjury);
    }

    const died = this.isBloodLossFatal();

    EventBus.emit('state:changed');
    return {
      triggered: true,
      damage: def.damage,
      staminaLoss: def.staminaLoss,
      bodyInjury,
      faceInjury,
      died,
    };
  }

  getConjunctivitisCount(): number {
    return this.injuries.filter((i) => i.type === 'conjunctivitis').length;
  }

  isTotallyBlind(): boolean {
    return (
      this.permanentLosses.lostEyes.includes('left_eye') &&
      this.permanentLosses.lostEyes.includes('right_eye')
    );
  }

  getMovementSpeedMultiplier(): number {
    let mult = this.party.getLegSpeedMultiplier(
      this.permanentLosses.lostLimbs,
      this.prostheticLimbs,
    );
    const hasInfectedLeg = this.injuries.some(
      (i) =>
        i.type === 'limb_infection' &&
        (i.bodyZoneKey === 'bodyZone.left_leg' || i.bodyZoneKey === 'bodyZone.right_leg'),
    );
    if (hasInfectedLeg) {
      mult *= 0.85;
    }
    return mult;
  }

  getLaborDurationMultiplier(): number {
    const lostArms = this.permanentLosses.lostLimbs.filter(
      (l) => l === 'left_arm' || l === 'right_arm',
    ).length;
    const metalArms = this.prostheticLimbs.filter(
      (l) => l === 'left_arm' || l === 'right_arm',
    ).length;
    return Math.max(0.75, 1 + lostArms * 0.45 - metalArms * 0.08);
  }

  damagePlayer(amount: number, injuryType?: InjuryType): { died: boolean; injury: InjuryInstance | null } {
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

    const died = this.isBloodLossFatal();

    EventBus.emit('state:changed');
    return { died, injury: added };
  }

  restoreStaminaPassive(amount: number): void {
    if (this.stamina >= this.maxStamina) return;
    this.stamina = Math.min(this.maxStamina, this.stamina + amount);
  }

  spendStamina(amount: number): void {
    this.stamina = Math.max(0, this.stamina - amount);
    EventBus.emit('state:changed');
  }

  useItem(itemId: string): {
    used: boolean;
    allergicTo?: AllergenId;
    cavityDeveloped?: boolean;
    bandagedCount?: number;
    died?: boolean;
  } {
    const def = getItemDef(itemId);
    const stats = {
      hp: this.hp,
      maxHp: this.maxHp,
      stamina: this.stamina,
      maxStamina: this.maxStamina,
    };
    const result = this.inventory.useConsumable(itemId, stats, this.injuries, this.limbBleeds);
    if (!result.used) return { used: false };
    this.hp = stats.hp;
    this.stamina = stats.stamina;
    if (result.curedInjuryId) {
      this.injuries = this.injuries.filter((i) => i.id !== result.curedInjuryId);
    }

    let cavityDeveloped = false;
    if (def?.sugarPoints && def.sugarPoints > 0) {
      this.sugarIntake += def.sugarPoints;
      if (this.sugarIntake >= CAVITY_SUGAR_THRESHOLD) {
        this.sugarIntake -= CAVITY_SUGAR_THRESHOLD;
        const faceCount = this.injuries.filter((i) => i.region === 'face').length;
        if (faceCount < MAX_FACE_INJURIES) {
          this.injuries.push(this.createInjury('cavity', 1, 'bodyZone.mouth'));
          cavityDeveloped = true;
        }
      }
    }

    const allergen = this.allergy.checkItemExposure(itemId);
    if (allergen) {
      const react = this.triggerAllergicReaction(allergen.id);
      return {
        used: true,
        allergicTo: allergen.id,
        cavityDeveloped,
        bandagedCount: result.bandagedCount ?? 0,
        died: react.died,
      };
    }
    EventBus.emit('state:changed');
    return {
      used: true,
      cavityDeveloped,
      bandagedCount: result.bandagedCount ?? 0,
      died: false,
    };
  }

  hasBandageItem(): boolean {
    return (
      this.inventory.hasItem('compression_wrap', 1) ||
      this.inventory.hasItem('bandage', 1) ||
      this.inventory.hasItem('medkit', 1)
    );
  }

  bandageTarget(target?: BandageTarget): {
    applied: boolean;
    itemUsed?: string;
    bandagedCount?: number;
    allergicTo?: AllergenId;
    died?: boolean;
  } {
    // Check that there is an active bleeding target matching the request
    const hasMatchingBleed =
      target?.kind === 'injury'
        ? this.injuries.some((i) => i.id === target.id && i.bleedState === 'bleeding')
        : target?.kind === 'limb'
          ? this.limbBleeds.some((lb) => lb.part === target.part && lb.bleedState === 'bleeding')
          : this.health.getActiveBleedCount(this.injuries, this.limbBleeds) > 0;

    if (!hasMatchingBleed) return { applied: false };

    // Prefer latex-free compression_wrap when player is allergic to bandage (latex)
    const allergicToBandage = Boolean(this.allergy.checkItemExposure('bandage'));
    const preferredOrder = allergicToBandage
      ? ['compression_wrap', 'medkit', 'bandage']
      : ['bandage', 'compression_wrap', 'medkit'];

    const itemId = preferredOrder.find((id) => this.inventory.hasItem(id, 1));
    if (!itemId) return { applied: false };

    const def = getItemDef(itemId);
    if (!def) return { applied: false };

    let bandagedCount = 0;
    if (def.staunchAllBleeds) {
      bandagedCount = this.health.bandageAll(this.injuries, this.limbBleeds);
    } else {
      const res = this.health.bandageOne(this.injuries, this.limbBleeds, target);
      bandagedCount = res.bandaged ? 1 : 0;
    }

    if (bandagedCount === 0) return { applied: false };

    if (def.healHp) {
      this.hp = Math.min(this.maxHp, this.hp + def.healHp);
    }
    this.inventory.removeItem(itemId, 1);

    const allergen = this.allergy.checkItemExposure(itemId);
    if (allergen) {
      const react = this.triggerAllergicReaction(allergen.id);
      return {
        applied: true,
        itemUsed: itemId,
        bandagedCount,
        allergicTo: allergen.id,
        died: react.died,
      };
    }

    EventBus.emit('state:changed');
    return {
      applied: true,
      itemUsed: itemId,
      bandagedCount,
      died: false,
    };
  }

  deployToValley(): void {
    this.inApartment = false;
    this.missionStarted = true;
    this.currentZone = 'base_camp';
    const spawn = tileToWorldCenter(PLAYER_SPAWN_TILE.x, PLAYER_SPAWN_TILE.y);
    this.playerX = spawn.x;
    this.playerY = spawn.y;
    EventBus.emit('state:changed');
  }

  returnToApartment(openClinic = false): void {
    this.inApartment = true;
    this.currentZone = 'apartment';
    this.openClinicOnApartmentEnter = openClinic;
    const spawn = tileToWorldCenter(APT_RETURN_TILE.x, APT_RETURN_TILE.y);
    this.playerX = spawn.x;
    this.playerY = spawn.y;
    EventBus.emit('state:changed');
  }

  consumePendingClinicOpen(): boolean {
    if (!this.openClinicOnApartmentEnter) return false;
    this.openClinicOnApartmentEnter = false;
    return true;
  }

  tickFieldHealth(dt: number, isMoving: boolean): {
    died: boolean;
    newlyScarredInjuries: InjuryInstance[];
    newlyScarredLimbs: LimbPart[];
    bloodLost: number;
  } {
    const res = this.health.tick({
      dt,
      hp: this.hp,
      maxHp: this.maxHp,
      injuries: this.injuries,
      limbBleeds: this.limbBleeds,
      isMoving,
      inBaseCamp: this.currentZone === 'base_camp' || this.currentZone === 'apartment',
    });
    this.hp = res.nextHp;
    return {
      died: this.isBloodLossFatal(),
      newlyScarredInjuries: res.newlyScarredInjuries,
      newlyScarredLimbs: res.newlyScarredLimbs,
      bloodLost: res.bloodLost,
    };
  }

  equipItem(itemId: string): { equipped: boolean; allergicTo?: AllergenId; died?: boolean } {
    const result = this.inventory.equipItem(itemId, this.equipped);
    if (!result.equipped) return { equipped: false };
    this.maxStamina = this.party.getMaxStamina(this.equipped);
    this.stamina = Math.min(this.maxStamina, this.stamina + 15);
    const allergen = this.allergy.checkItemExposure(itemId);
    if (allergen) {
      const react = this.triggerAllergicReaction(allergen.id);
      return { equipped: true, allergicTo: allergen.id, died: react.died };
    }
    EventBus.emit('state:changed');
    return { equipped: true, died: false };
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

  buyProstheticLimb(part: LimbPart): boolean {
    const offer = getProstheticOffer(part);
    if (!offer) return false;
    if (!this.permanentLosses.lostLimbs.includes(part)) return false;
    if (this.prostheticLimbs.includes(part)) return false;
    if (this.credits < offer.credits) return false;

    this.credits -= offer.credits;
    this.permanentLosses.lostLimbs = this.permanentLosses.lostLimbs.filter((l) => l !== part);
    this.limbBleeds = this.limbBleeds.filter((lb) => lb.part !== part);
    this.prostheticLimbs.push(part);
    EventBus.emit('state:changed');
    return true;
  }

  buyDualMetalLegs(): boolean {
    const hasLeft = this.permanentLosses.lostLimbs.includes('left_leg');
    const hasRight = this.permanentLosses.lostLimbs.includes('right_leg');
    if (!hasLeft || !hasRight) return false;
    if (this.credits < DUAL_LEGS_BUNDLE_PRICE) return false;

    this.credits -= DUAL_LEGS_BUNDLE_PRICE;
    this.permanentLosses.lostLimbs = this.permanentLosses.lostLimbs.filter(
      (l) => l !== 'left_leg' && l !== 'right_leg',
    );
    this.limbBleeds = this.limbBleeds.filter(
      (lb) => lb.part !== 'left_leg' && lb.part !== 'right_leg',
    );
    if (!this.prostheticLimbs.includes('left_leg')) this.prostheticLimbs.push('left_leg');
    if (!this.prostheticLimbs.includes('right_leg')) this.prostheticLimbs.push('right_leg');
    EventBus.emit('state:changed');
    return true;
  }

  applyDoctorResult(result: DoctorMinigameResult): void {
    this.inDoctorMinigame = false;

    // Always restore completion HP/stamina only when surgery finished normally
    if (!result.aborted) {
      if (result.lostLimbs.length > 0) {
        this.hp = Math.min(this.maxHp, Math.max(76, this.hp + result.hpRestored));
      } else {
        this.hp = Math.min(this.maxHp, this.hp + result.hpRestored);
      }
      this.stamina = Math.min(this.maxStamina, this.stamina + result.staminaRestored);
    }

    // Always persist permanent losses on exit (even if aborted early)
    for (const eye of result.lostEyes) {
      if (!this.permanentLosses.lostEyes.includes(eye)) {
        this.permanentLosses.lostEyes.push(eye);
      }
    }
    this.permanentLosses.lostTeeth += result.lostTeethGained;
    for (const limb of result.lostLimbs) {
      if (!this.permanentLosses.lostLimbs.includes(limb)) {
        this.permanentLosses.lostLimbs.push(limb);
        if (!this.limbBleeds.some((lb) => lb.part === limb)) {
          this.limbBleeds.push(this.health.createLimbBleed(limb));
        }
      }
    }

    // Remove injuries already treated or lost during surgery
    if (result.curedInjuryIds.length > 0) {
      const curedSet = new Set(result.curedInjuryIds);
      this.injuries = this.injuries.filter((i) => !curedSet.has(i.id));
    }

    // Persist any limb infections caused before leaving surgery
    for (const inf of result.persistedInfections) {
      const existing = inf.injuryId
        ? this.injuries.find((i) => i.id === inf.injuryId)
        : undefined;
      if (existing) {
        existing.type = 'limb_infection';
        this.health.attachInjuryBleed(existing);
      } else if (
        !this.injuries.some(
          (i) => i.type === 'limb_infection' && i.bodyZoneKey === inf.zoneKey,
        )
      ) {
        this.injuries.push(this.createInjury('limb_infection', 1, inf.zoneKey));
      }
    }

    // Remove any remaining injuries tied to permanently lost eyes or limbs
    const lostZoneKeys = new Set<string>([
      ...this.permanentLosses.lostEyes.map((e) => `bodyZone.${e}`),
      ...this.permanentLosses.lostLimbs.map((l) => `bodyZone.${l}`),
    ]);
    this.injuries = this.injuries.filter((i) => !lostZoneKeys.has(i.bodyZoneKey));

    EventBus.emit('state:changed');
  }

  applyCombatResult(result: CombatResult): { died: boolean } {
    this.inCombat = false;

    if (result.mode !== 'rpg') {
      EventBus.emit('state:changed');
      return { died: false };
    }

    // Persist items consumed during the strategic battle
    for (const used of result.consumedItems) {
      this.inventory.removeItem(used.itemId, used.quantity);
    }

    if (result.won) {
      this.defeatedEnemyIds.add(result.enemyId);
      this.credits += result.rewardCredits;
      for (const item of result.rewardLoot) {
        this.inventory.addItem(item.itemId, item.quantity);
      }
      this.hp = Math.max(
        0,
        Math.min(this.maxHp, Math.round(this.maxHp * result.playerHpRatio)),
      );
      for (const inj of result.injuriesSustained) {
        this.addInjury(inj, 1);
      }
      const died = this.isBloodLossFatal();
      EventBus.emit('state:changed');
      return { died };
    }

    if (result.fled) {
      this.hp = Math.max(0, this.hp - 12);
      this.stamina = Math.max(0, this.stamina - 15);
      const died = this.isBloodLossFatal();
      EventBus.emit('state:changed');
      return { died };
    }

    // Knocked out in combat -> critical blood loss (fatal <= 58%)
    this.addInjury('bruise', 1);
    this.addInjury('contusion', 1);
    this.hp = Math.min(this.hp, FATAL_BLOOD_THRESHOLD_PCT);
    EventBus.emit('state:changed');
    return { died: true };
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
      bloodPercent: this.getBloodPercent(),
      isDeadByBloodLoss: this.isBloodLossFatal(),
      inApartment: this.inApartment,
      missionStarted: this.missionStarted,
      stamina: Math.round(this.stamina),
      maxStamina: this.maxStamina,
      credits: this.credits,
      toolTier: this.party.getToolTier(),
      injuries: this.injuries.map((i) => ({ ...i })),
      limbBleeds: this.limbBleeds.map((lb) => ({ ...lb })),
      totalBleedRatePerSec: this.health.getTotalBleedRate(this.injuries, this.limbBleeds, false),
      activeBleedCount: this.health.getActiveBleedCount(this.injuries, this.limbBleeds),
      isBleeding: this.health.getActiveBleedCount(this.injuries, this.limbBleeds) > 0,
      permanentLosses: {
        lostEyes: [...this.permanentLosses.lostEyes],
        lostTeeth: this.permanentLosses.lostTeeth,
        lostLimbs: [...this.permanentLosses.lostLimbs],
      },
      prostheticLimbs: [...this.prostheticLimbs],
      conjunctivitisCount: this.getConjunctivitisCount(),
      sugarIntake: this.sugarIntake,
      isTotallyBlind: this.isTotallyBlind(),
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
      defeatedEnemyIds: Array.from(this.defeatedEnemyIds),
      expeditionComplete: summary.expeditionComplete,
      rescuedCount: summary.rescuedCount,
      recoveredCount: summary.recoveredCount,
      resolvedCount: summary.resolvedCount,
      totalPersons: summary.totalPersons,
      inDoctorMinigame: this.inDoctorMinigame,
      inCombat: this.inCombat,
    };
  }
}

export const GameState = new GameStateClass();
