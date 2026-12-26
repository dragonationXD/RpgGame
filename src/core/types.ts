export type Locale = 'en' | 'es';

export type PartyRole =
  | 'physical_specialist'
  | 'mechanic'
  | 'investigator'
  | 'supply_merchant'
  | 'intel_merchant';

export type InjuryType =
  | 'shrapnel'
  | 'laceration'
  | 'burn'
  | 'contusion'
  | 'allergic_rash'
  | 'limb_infection'
  | 'conjunctivitis'
  | 'scratch'
  | 'cavity'
  | 'face_burn'
  | 'bruise';

export type WoundRegion = 'body' | 'face';

export type WoundBleedState = 'none' | 'bleeding' | 'bandaged' | 'scarred';

export type EyeSide = 'left_eye' | 'right_eye';

export type LimbPart = 'left_arm' | 'right_arm' | 'left_leg' | 'right_leg';

export type SurgicalConsequence = 'fatal' | 'lose_eye' | 'lose_tooth' | 'infect_limb' | 'lose_limb';

export interface PermanentLosses {
  lostEyes: EyeSide[];
  lostTeeth: number;
  lostLimbs: LimbPart[];
}

export type MedicalTool =
  | 'forceps'
  | 'antiseptic'
  | 'suture'
  | 'bandage'
  | 'eyedrops'
  | 'dental_drill'
  | 'cold_compress';

export type AllergenCategory = 'environmental' | 'food' | 'contact' | 'insect';

export type AllergenId =
  | 'pine_pollen'
  | 'rust_dust'
  | 'toxic_spores'
  | 'latex'
  | 'chemical_fumes'
  | 'cocoa_allergy'
  | 'food_dye'
  | 'caffeine_sensitivity'
  | 'sawdust_resin'
  | 'wasp_venom'
  | 'mold_mildew'
  | 'nickel_alloy';

export interface AllergenDefinition {
  id: AllergenId;
  category: AllergenCategory;
  nameKey: string;
  descKey: string;
  triggersKey: string;
  linkedItemIds: string[];
  bodyInjury: InjuryType;
  faceInjury: InjuryType;
  damage: number;
  staminaLoss: number;
  color: string;
}

export interface AllergenPatchDef {
  id: string;
  allergenId: AllergenId;
  tileX: number;
  tileY: number;
}

export interface PlayerMedicalSheet {
  patientName: string;
  firstName: string;
  lastName: string;
  age: number;
  bloodType: string;
  allergies: AllergenId[];
}

export type MissingPersonFate = 'alive' | 'deceased';

export type MissingPersonStatus = 'missing' | 'clue_found' | 'rescued' | 'recovered';

export type ItemCategory = 'consumable' | 'material' | 'relic' | 'equipment' | 'clue';

export type ZoneId =
  | 'apartment'
  | 'base_camp'
  | 'sunken_highway'
  | 'rusted_foundry'
  | 'whispering_pines'
  | 'dead_signal_ridge'
  | 'quarry_overlook';

export type NpcKind =
  | 'doctor'
  | 'mechanic'
  | 'investigator'
  | 'merchant_supply'
  | 'merchant_intel';

export type ObstacleKind = 'rubble' | 'log' | 'gate' | 'boulder';

export type HazardKind = 'steam' | 'spark';

export type EquipSlot = 'hands' | 'harness';

export interface ItemDefinition {
  id: string;
  nameKey: string;
  descKey: string;
  category: ItemCategory;
  buyPrice: number;
  sellPrice: number;
  stackable: boolean;
  iconColor: string;
  healHp?: number;
  restoreStamina?: number;
  sugarPoints?: number;
  cureMinorInjury?: boolean;
  staunchBleed?: boolean;
  staunchAllBleeds?: boolean;
  equipSlot?: EquipSlot;
  injuryRiskReduction?: number;
  maxStaminaBonus?: number;
}

export interface InventorySlot {
  itemId: string;
  quantity: number;
}

export interface InjuryInstance {
  id: string;
  type: InjuryType;
  severity: 1 | 2;
  bodyZoneKey: string;
  region: WoundRegion;
  bleedState?: WoundBleedState;
  bleedRatePerSec?: number;
  scarProgress?: number;
  scarDurationSec?: number;
}

export interface LimbBleedInstance {
  part: LimbPart;
  bleedState: 'bleeding' | 'bandaged' | 'scarred';
  bleedRatePerSec: number;
  scarProgress: number;
  scarDurationSec: number;
}

export interface PartyMember {
  id: string;
  name: string;
  role: PartyRole;
  roleKey: string;
  bioKey: string;
  perkKey: string;
  spriteKey: string;
  isPlayer: boolean;
  accentColor: string;
}

export interface ShopOffer {
  itemId: string;
  price: number;
}

export interface IntelOffer {
  id: string;
  personId: string;
  zoneId: ZoneId;
  price: number;
  nameKey: string;
  descKey: string;
}

export interface UpgradeRecipe {
  tier: 2 | 3;
  nameKey: string;
  descKey: string;
  credits: number;
  materials: Array<{ itemId: string; quantity: number }>;
}

export interface ProstheticOffer {
  part: LimbPart;
  nameKey: string;
  descKey: string;
  credits: number;
}

export interface NpcDefinition {
  id: string;
  name: string;
  kind: NpcKind;
  roleKey: string;
  greetingKey: string;
  spriteKey: string;
  tileX: number;
  tileY: number;
  aptTileX?: number;
  aptTileY?: number;
  aptGreetingKey?: string;
  fieldZoneId?: ZoneId;
  fieldLeadPersonId?: string;
  fieldReportKey?: string;
  inFieldMission?: boolean;
  buyCategories?: ItemCategory[];
  shopOffers?: ShopOffer[];
  intelOffers?: IntelOffer[];
  sellMultiplier?: number;
}

export interface MissingPersonDefinition {
  id: string;
  name: string;
  zoneId: ZoneId;
  tileX: number;
  tileY: number;
  fixedFate?: MissingPersonFate;
  clueTileX: number;
  clueTileY: number;
  clueItemId: string;
  clueNoteKey: string;
  recoveryItemId?: string;
  rewardCredits: number;
  hintKey: string;
  aliveDialogueKey: string;
  deceasedDialogueKey: string;
  resolvedAliveKey: string;
  resolvedDeceasedKey: string;
  requiredObstacleId?: string;
}

export interface MissingPersonRecord {
  id: string;
  name: string;
  zoneId: ZoneId;
  tileX: number;
  tileY: number;
  fate: MissingPersonFate;
  status: MissingPersonStatus;
  clueDiscovered: boolean;
  sectorRevealed: boolean;
  clueNoteKey: string;
  hintKey: string;
  rewardCredits: number;
  recoveryItemId?: string;
  aliveDialogueKey: string;
  deceasedDialogueKey: string;
  resolvedAliveKey: string;
  resolvedDeceasedKey: string;
}

export interface WorldPickupDef {
  id: string;
  itemId: string;
  quantity: number;
  tileX: number;
  tileY: number;
  spriteKey: 'pickup_generic' | 'pickup_med' | 'pickup_scrap' | 'pickup_relic';
}

export interface ObstacleDef {
  id: string;
  kind: ObstacleKind;
  tileX: number;
  tileY: number;
  nameKey: string;
  baseStaminaCost: number;
  baseInjuryChance: number;
  minToolTier: 1 | 2 | 3;
  loot: Array<{ itemId: string; quantity: number }>;
}

export interface HazardDef {
  id: string;
  kind: HazardKind;
  tileX: number;
  tileY: number;
  damage: number;
  injuryType: InjuryType;
  intervalMs: number;
  phaseOffsetMs: number;
}

export interface ZoneDef {
  id: ZoneId;
  nameKey: string;
  minTileX: number;
  minTileY: number;
  maxTileX: number;
  maxTileY: number;
  mapColor: string;
}

export interface ClueNodeDef {
  id: string;
  personId: string;
  tileX: number;
  tileY: number;
  itemId: string;
}

export interface WoundState {
  id: string;
  injuryId: string | null;
  type: InjuryType;
  region: WoundRegion;
  bodyZoneKey: string;
  consequence: SurgicalConsequence;
  targetPart?: EyeSide | LimbPart | 'tooth';
  lost: boolean;
  x: number;
  y: number;
  steps: MedicalTool[];
  currentStepIndex: number;
  stepProgress: number;
  stitchNodesHit: number;
  treated: boolean;
  isPractice: boolean;
}

export type DoctorGrade = 'S' | 'A' | 'B' | 'C';

export interface DoctorMinigameResult {
  completed: boolean;
  aborted: boolean;
  failed: boolean;
  patientDied: boolean;
  fatalWrongTool?: MedicalTool;
  fatalExpectedTool?: MedicalTool;
  lostEyes: EyeSide[];
  lostTeethGained: number;
  lostLimbs: LimbPart[];
  persistedInfections: Array<{ injuryId: string | null; zoneKey: string }>;
  grade: DoctorGrade;
  stabilityRemaining: number;
  mistakes: number;
  hpRestored: number;
  staminaRestored: number;
  curedInjuryIds: string[];
  woundsTreated: number;
  totalWounds: number;
}

export interface PromptTarget {
  key: 'F' | 'I';
  labelKey: string;
  labelParams?: Record<string, string | number>;
  worldX: number;
  worldY: number;
}

export type ModalState =
  | { type: 'none' }
  | { type: 'inventory' }
  | { type: 'party'; initialTab?: 'squad' | 'cases' }
  | { type: 'medical_sheet'; isIntro?: boolean }
  | { type: 'npc'; npcId: string }
  | { type: 'person'; personId: string }
  | { type: 'clue'; personId: string; alreadyDiscovered: boolean }
  | { type: 'victory' }
  | { type: 'blood_death'; bloodPercent: number }
  | { type: 'transport_van' };

export interface GameStateSnapshot {
  hp: number;
  maxHp: number;
  bloodPercent: number;
  isDeadByBloodLoss: boolean;
  inApartment: boolean;
  missionStarted: boolean;
  stamina: number;
  maxStamina: number;
  credits: number;
  toolTier: 1 | 2 | 3;
  injuries: InjuryInstance[];
  limbBleeds: LimbBleedInstance[];
  totalBleedRatePerSec: number;
  activeBleedCount: number;
  isBleeding: boolean;
  permanentLosses: PermanentLosses;
  prostheticLimbs: LimbPart[];
  conjunctivitisCount: number;
  sugarIntake: number;
  isTotallyBlind: boolean;
  medicalSheet: PlayerMedicalSheet;
  inventory: InventorySlot[];
  equipped: Partial<Record<EquipSlot, string>>;
  currentZone: ZoneId;
  playerX: number;
  playerY: number;
  missingPersons: MissingPersonRecord[];
  clearedObstacleIds: string[];
  collectedPickupIds: string[];
  discoveredCluePersonIds: string[];
  purchasedIntelIds: string[];
  defeatedEnemyIds: string[];
  expeditionComplete: boolean;
  rescuedCount: number;
  recoveredCount: number;
  resolvedCount: number;
  totalPersons: number;
  inDoctorMinigame: boolean;
  inCombat: boolean;
}

export interface ToastPayload {
  message: string;
  kind?: 'info' | 'success' | 'warn' | 'error';
  durationMs?: number;
}

// --- Final Fantasy-Inspired ATB Strategic Combat Types ---

export type FighterId = 'alex' | 'scorch' | 'frostbite' | 'volt' | 'ironjaw' | 'shade';

export type EnemyFighterId = Exclude<FighterId, 'alex'>;

export type CombatMode = 'rpg' | 'arena';

export type CombatElement = 'physical' | 'fire' | 'cryo' | 'shock' | 'heal' | 'support';

export type CombatStatusId =
  | 'defending'
  | 'haste'
  | 'atk_up'
  | 'armor_break'
  | 'blind'
  | 'burn'
  | 'frozen';

export type CombatTargetScope =
  | 'single_enemy'
  | 'all_enemies'
  | 'single_ally'
  | 'all_allies'
  | 'self';

export type CombatHeroId = 'alex' | 'elena' | 'marcus';

export type CombatEnemyUnitId =
  | EnemyFighterId
  | 'ember_scout'
  | 'frost_drone'
  | 'arc_turret'
  | 'scrap_bruiser'
  | 'signal_phantom';

export type CombatPhase =
  | 'atb_charging'
  | 'awaiting_command'
  | 'victory'
  | 'defeat'
  | 'fled';

export interface CombatFighterColors {
  primary: string;
  secondary: string;
  accent: string;
  skin: string;
  mask: string;
  energy: string;
}

export interface CombatSkillDef {
  id: string;
  nameKey: string;
  descKey: string;
  spCost: number;
  element: CombatElement;
  targetScope: CombatTargetScope;
  power: number;
  isLimitBreak?: boolean;
  scanTarget?: boolean;
  healAmount?: number;
  critBonus?: number;
  ignoreDef?: boolean;
  inflictStatus?: { id: CombatStatusId; turns: number; chance?: number };
  grantStatus?: { id: CombatStatusId; turns: number };
  atbDelay?: number;
}

export interface CombatHeroDef {
  id: CombatHeroId;
  nameKey: string;
  titleKey: string;
  maxHp: number;
  maxSp: number;
  atk: number;
  def: number;
  spd: number;
  skills: CombatSkillDef[];
  limitBreak: CombatSkillDef;
  colors: CombatFighterColors;
}

export interface CombatEnemyArchetype {
  id: CombatEnemyUnitId;
  nameKey: string;
  titleKey: string;
  quoteKey?: string;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  difficulty: 1 | 2 | 3 | 4 | 5;
  weakTo: CombatElement[];
  resists: CombatElement[];
  skills: CombatSkillDef[];
  colors: CombatFighterColors;
  spriteKey: string;
  isBoss?: boolean;
}

export interface CombatFighterDef {
  id: FighterId;
  nameKey: string;
  titleKey: string;
  colors: CombatFighterColors;
  spriteKey: string;
}

export interface WorldEnemyDef {
  id: EnemyFighterId;
  zoneId: ZoneId;
  tileX: number;
  tileY: number;
  patrolRadiusPx: number;
  rewardCredits: number;
  loot: Array<{ itemId: string; quantity: number }>;
}

export interface CombatLaunchData {
  mode: CombatMode;
  enemyId: EnemyFighterId;
  zoneId: ZoneId;
  allowSelect?: boolean;
}

export interface CombatResult {
  mode: CombatMode;
  enemyId: EnemyFighterId;
  won: boolean;
  fled: boolean;
  turnsTaken: number;
  weaknessesHit: number;
  limitBreaksUsed: number;
  playerHpRatio: number;
  injuriesSustained: InjuryType[];
  rewardCredits: number;
  rewardLoot: Array<{ itemId: string; quantity: number }>;
  consumedItems: Array<{ itemId: string; quantity: number }>;
}
