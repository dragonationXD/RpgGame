import type {
  CombatElement,
  CombatFighterColors,
  CombatMode,
  CombatPhase,
  CombatResult,
  CombatSkillDef,
  CombatStatusId,
  EnemyFighterId,
  InjuryType,
  InventorySlot,
  LimbPart,
  PermanentLosses,
} from '../core/types';
import {
  COMBAT_ENEMY_ARCHETYPES,
  COMBAT_HEROES,
  COMBAT_ITEM_EFFECTS,
  ENEMY_ENCOUNTERS,
  getWorldEnemyDef,
} from '../data/enemies';

export const MAX_ATB = 100;
export const MAX_LIMIT = 100;
const ATB_CHARGE_RATE = 2.1;

export interface CombatUnit {
  uid: string;
  id: string;
  side: 'hero' | 'enemy';
  nameKey: string;
  titleKey: string;
  hp: number;
  maxHp: number;
  sp: number;
  maxSp: number;
  atk: number;
  def: number;
  spd: number;
  atb: number;
  limit: number;
  alive: boolean;
  scanned: boolean;
  weakTo: CombatElement[];
  resists: CombatElement[];
  statuses: Partial<Record<CombatStatusId, number>>;
  skills: CombatSkillDef[];
  limitBreak?: CombatSkillDef;
  colors: CombatFighterColors;
  powerMultiplier: number;
  speedMultiplier: number;
  isBoss?: boolean;
}

export interface CombatSystemOptions {
  mode?: CombatMode;
  toolTier?: 1 | 2 | 3;
  playerHp?: number;
  playerMaxHp?: number;
  permanentLosses?: PermanentLosses;
  prostheticLimbs?: LimbPart[];
  inventorySlots?: InventorySlot[];
  rng?: () => number;
}

export type CombatEvent =
  | { type: 'hero_ready'; heroUid: string; nameKey: string }
  | {
      type: 'action';
      actorUid: string;
      actorSide: 'hero' | 'enemy';
      actorNameKey: string;
      labelKey: string;
      element: CombatElement;
      isLimitBreak?: boolean;
    }
  | {
      type: 'damage';
      targetUid: string;
      amount: number;
      element: CombatElement;
      isWeak?: boolean;
      isResist?: boolean;
      isCrit?: boolean;
      isMiss?: boolean;
    }
  | { type: 'heal'; targetUid: string; amount: number; isSp?: boolean }
  | { type: 'scan'; targetUid: string }
  | { type: 'status'; targetUid: string; status: CombatStatusId; applied: boolean }
  | { type: 'defend'; actorUid: string }
  | { type: 'defeat_unit'; targetUid: string }
  | { type: 'victory' }
  | { type: 'defeat' }
  | { type: 'fled' };

export class CombatSystem {
  readonly enemyId: EnemyFighterId;
  readonly mode: CombatMode;
  readonly heroes: CombatUnit[];
  readonly enemies: CombatUnit[];

  phase: CombatPhase = 'atb_charging';
  activeHeroIndex = -1;
  turnsTaken = 0;
  weaknessesHit = 0;
  limitBreaksUsed = 0;

  private rng: () => number;
  private events: CombatEvent[] = [];
  private itemStock: Record<string, number> = {};
  private consumedItemsMap: Record<string, number> = {};
  private alexDamageTaken = 0;

  constructor(enemyId: EnemyFighterId, options: CombatSystemOptions = {}) {
    this.enemyId = enemyId;
    this.mode = options.mode ?? 'rpg';
    this.rng = options.rng ?? Math.random;

    const toolTier = options.toolTier ?? 1;
    const losses = options.permanentLosses;
    const lostLegs = losses
      ? losses.lostLimbs.filter((l) => l === 'left_leg' || l === 'right_leg').length
      : 0;
    const metalLegs = (options.prostheticLimbs ?? []).filter(
      (l) => l === 'left_leg' || l === 'right_leg',
    ).length;
    const metalArms = (options.prostheticLimbs ?? []).filter(
      (l) => l === 'left_arm' || l === 'right_arm',
    ).length;

    const alexPower =
      (toolTier === 3 ? 1.24 : toolTier === 2 ? 1.12 : 1.0) + metalArms * 0.06;
    const alexSpeed = Math.max(0.72, 1 - lostLegs * 0.14 + metalLegs * 0.04);

    this.heroes = COMBAT_HEROES.map((def, idx) => {
      const isAlex = def.id === 'alex';
      const maxHp = isAlex && options.playerMaxHp ? options.playerMaxHp : def.maxHp;
      const startHp = isAlex && options.playerHp !== undefined
        ? Math.max(25, Math.min(maxHp, options.playerHp))
        : maxHp;
      return {
        uid: `hero_${def.id}`,
        id: def.id,
        side: 'hero',
        nameKey: def.nameKey,
        titleKey: def.titleKey,
        hp: startHp,
        maxHp,
        sp: def.maxSp,
        maxSp: def.maxSp,
        atk: def.atk,
        def: def.def,
        spd: def.spd,
        atb: 48 - idx * 9,
        limit: 0,
        alive: true,
        scanned: false,
        weakTo: [],
        resists: [],
        statuses: {},
        skills: def.skills.map((s) => ({ ...s })),
        limitBreak: { ...def.limitBreak },
        colors: { ...def.colors },
        powerMultiplier: isAlex ? alexPower : 1.0,
        speedMultiplier: isAlex ? alexSpeed : 1.0,
      };
    });

    const encounterIds = ENEMY_ENCOUNTERS[enemyId] ?? [enemyId];
    this.enemies = encounterIds.map((unitId, idx) => {
      const arch = COMBAT_ENEMY_ARCHETYPES[unitId];
      return {
        uid: `enemy_${unitId}_${idx}`,
        id: arch.id,
        side: 'enemy',
        nameKey: arch.nameKey,
        titleKey: arch.titleKey,
        hp: arch.maxHp,
        maxHp: arch.maxHp,
        sp: 99,
        maxSp: 99,
        atk: arch.atk,
        def: arch.def,
        spd: arch.spd,
        atb: 28 - idx * 10,
        limit: 0,
        alive: true,
        scanned: false,
        weakTo: [...arch.weakTo],
        resists: [...arch.resists],
        statuses: {},
        skills: arch.skills.map((s) => ({ ...s })),
        colors: { ...arch.colors },
        powerMultiplier: 1.0,
        speedMultiplier: 1.0,
        isBoss: arch.isBoss,
      };
    });

    if (options.inventorySlots) {
      for (const slot of options.inventorySlots) {
        if (COMBAT_ITEM_EFFECTS[slot.itemId] && slot.quantity > 0) {
          this.itemStock[slot.itemId] =
            (this.itemStock[slot.itemId] ?? 0) + slot.quantity;
        }
      }
    }
  }

  /** Convenience getter for Alex Mercer (party leader). */
  get player(): CombatUnit {
    return this.heroes[0];
  }

  getActiveHero(): CombatUnit | null {
    if (this.phase !== 'awaiting_command' || this.activeHeroIndex < 0) return null;
    const hero = this.heroes[this.activeHeroIndex];
    return hero && hero.alive ? hero : null;
  }

  getUsableItems(): Array<{ itemId: string; quantity: number }> {
    return Object.entries(this.itemStock)
      .filter(([, qty]) => qty > 0)
      .map(([itemId, quantity]) => ({ itemId, quantity }));
  }

  consumeEvents(): CombatEvent[] {
    if (this.events.length === 0) return [];
    const out = this.events;
    this.events = [];
    return out;
  }

  private tickTurnStartStatuses(unit: CombatUnit): { skipTurn: boolean } {
    // Clear previous defend stance on turn start
    if (unit.statuses.defending) {
      delete unit.statuses.defending;
      this.events.push({ type: 'status', targetUid: unit.uid, status: 'defending', applied: false });
    }

    // Burn damage over time (6% max HP)
    if (unit.statuses.burn) {
      const dmg = Math.max(4, Math.round(unit.maxHp * 0.06));
      this.applyHpDamage(unit, dmg);
      this.events.push({
        type: 'damage',
        targetUid: unit.uid,
        amount: dmg,
        element: 'fire',
      });
      if (!unit.alive) return { skipTurn: true };
    }

    const wasFrozen = Boolean(unit.statuses.frozen);

    // Decrement all turn-based status timers
    for (const key of Object.keys(unit.statuses) as CombatStatusId[]) {
      const left = (unit.statuses[key] ?? 0) - 1;
      if (left <= 0) {
        delete unit.statuses[key];
        this.events.push({ type: 'status', targetUid: unit.uid, status: key, applied: false });
      } else {
        unit.statuses[key] = left;
      }
    }

    return { skipTurn: wasFrozen };
  }

  /** Wait-mode ATB tick: pauses immediately while awaiting player command. */
  step(dtMs: number): void {
    if (this.phase !== 'atb_charging') return;
    const clampedDt = Math.max(0, Math.min(100, dtMs));
    const sec = clampedDt / 1000;

    // Charge all living units
    for (const unit of [...this.heroes, ...this.enemies]) {
      if (!unit.alive) continue;
      const hasteMult = unit.statuses.haste ? 1.45 : 1.0;
      unit.atb = Math.min(
        MAX_ATB,
        unit.atb + unit.spd * unit.speedMultiplier * hasteMult * sec * ATB_CHARGE_RATE,
      );
    }

    // Check heroes first (slight player priority on simultaneous ticks)
    for (let i = 0; i < this.heroes.length; i += 1) {
      const hero = this.heroes[i];
      if (!hero.alive || hero.atb < MAX_ATB) continue;

      const { skipTurn } = this.tickTurnStartStatuses(hero);
      if (this.checkBattleOutcome()) return;
      if (!hero.alive || skipTurn) {
        hero.atb = 0;
        continue;
      }

      this.activeHeroIndex = i;
      this.phase = 'awaiting_command';
      this.events.push({
        type: 'hero_ready',
        heroUid: hero.uid,
        nameKey: hero.nameKey,
      });
      return;
    }

    // Then check enemies
    for (const enemy of this.enemies) {
      if (!enemy.alive || enemy.atb < MAX_ATB) continue;

      const { skipTurn } = this.tickTurnStartStatuses(enemy);
      if (this.checkBattleOutcome()) return;
      if (!enemy.alive || skipTurn) {
        enemy.atb = 0;
        continue;
      }

      this.runEnemyTurn(enemy);
      enemy.atb = 0;
      this.turnsTaken += 1;
      this.checkBattleOutcome();
      return;
    }
  }

  executeAttack(targetUid: string): boolean {
    const hero = this.getActiveHero();
    if (!hero) return false;
    const target = this.enemies.find((e) => e.uid === targetUid && e.alive);
    if (!target) return false;

    this.events.push({
      type: 'action',
      actorUid: hero.uid,
      actorSide: 'hero',
      actorNameKey: hero.nameKey,
      labelKey: 'ff.cmd.attack',
      element: 'physical',
    });

    this.performStrike(hero, target, 'physical', 1.0, 0, false);
    this.finishHeroTurn(hero);
    return true;
  }

  executeSkill(skillId: string, targetUid?: string): boolean {
    const hero = this.getActiveHero();
    if (!hero) return false;

    const isLimit = hero.limitBreak && hero.limitBreak.id === skillId;
    const skill = isLimit
      ? hero.limitBreak
      : hero.skills.find((s) => s.id === skillId);
    if (!skill) return false;

    if (isLimit) {
      if (hero.limit < MAX_LIMIT) return false;
      hero.limit = 0;
      this.limitBreaksUsed += 1;
    } else {
      if (hero.sp < skill.spCost) return false;
      hero.sp -= skill.spCost;
    }

    this.events.push({
      type: 'action',
      actorUid: hero.uid,
      actorSide: 'hero',
      actorNameKey: hero.nameKey,
      labelKey: skill.nameKey,
      element: skill.element,
      isLimitBreak: Boolean(skill.isLimitBreak),
    });

    const livingEnemies = this.enemies.filter((e) => e.alive);
    const livingAllies = this.heroes.filter((h) => h.alive);

    if (skill.targetScope === 'all_allies') {
      for (const ally of livingAllies) {
        if (skill.healAmount) {
          this.applyHeal(ally, skill.healAmount);
        }
        if (skill.grantStatus) {
          this.applyStatus(ally, skill.grantStatus.id, skill.grantStatus.turns);
          if (skill.id === 'rally_squad') {
            this.applyStatus(ally, 'atk_up', skill.grantStatus.turns);
          }
        }
      }
    } else if (skill.targetScope === 'single_ally') {
      const ally =
        livingAllies.find((a) => a.uid === targetUid) ?? livingAllies[0];
      if (ally && skill.healAmount) this.applyHeal(ally, skill.healAmount);
      if (ally && skill.grantStatus) {
        this.applyStatus(ally, skill.grantStatus.id, skill.grantStatus.turns);
      }
    } else if (skill.targetScope === 'all_enemies') {
      for (const enemy of livingEnemies) {
        if (skill.power > 0) {
          this.performStrike(
            hero,
            enemy,
            skill.element,
            skill.power,
            skill.critBonus ?? 0,
            Boolean(skill.ignoreDef),
          );
        }
        if (enemy.alive && skill.atbDelay) {
          enemy.atb = Math.max(0, enemy.atb - skill.atbDelay);
        }
        if (enemy.alive && skill.inflictStatus) {
          const chance = skill.inflictStatus.chance ?? 1;
          if (this.rng() <= chance) {
            this.applyStatus(enemy, skill.inflictStatus.id, skill.inflictStatus.turns);
          }
        }
      }
      // Elena's Limit Break also heals the squad!
      if (skill.healAmount) {
        for (const ally of livingAllies) {
          this.applyHeal(ally, skill.healAmount);
        }
      }
    } else if (skill.targetScope === 'single_enemy') {
      const target =
        livingEnemies.find((e) => e.uid === targetUid) ?? livingEnemies[0];
      if (!target) return false;

      if (skill.scanTarget) {
        target.scanned = true;
        this.events.push({ type: 'scan', targetUid: target.uid });
      }
      if (skill.power > 0) {
        this.performStrike(
          hero,
          target,
          skill.element,
          skill.power,
          skill.critBonus ?? 0,
          Boolean(skill.ignoreDef),
        );
      }
      if (target.alive && skill.atbDelay) {
        target.atb = Math.max(0, target.atb - skill.atbDelay);
      }
      if (target.alive && skill.inflictStatus) {
        const chance = skill.inflictStatus.chance ?? 1;
        if (this.rng() <= chance) {
          this.applyStatus(target, skill.inflictStatus.id, skill.inflictStatus.turns);
        }
      }
    }

    this.finishHeroTurn(hero);
    return true;
  }

  executeItem(itemId: string, targetUid: string): boolean {
    const hero = this.getActiveHero();
    if (!hero) return false;
    const effect = COMBAT_ITEM_EFFECTS[itemId];
    if (!effect || (this.itemStock[itemId] ?? 0) <= 0) return false;
    const target = this.heroes.find((h) => h.uid === targetUid && h.alive);
    if (!target) return false;

    this.itemStock[itemId] -= 1;
    this.consumedItemsMap[itemId] = (this.consumedItemsMap[itemId] ?? 0) + 1;

    this.events.push({
      type: 'action',
      actorUid: hero.uid,
      actorSide: 'hero',
      actorNameKey: hero.nameKey,
      labelKey: `item.${itemId}.name`,
      element: effect.hp > 0 ? 'heal' : 'support',
    });

    if (effect.hp > 0) this.applyHeal(target, effect.hp);
    if (effect.sp > 0) {
      const gained = Math.min(target.maxSp - target.sp, effect.sp);
      target.sp = Math.min(target.maxSp, target.sp + effect.sp);
      this.events.push({ type: 'heal', targetUid: target.uid, amount: Math.max(0, gained), isSp: true });
    }
    if (effect.cleanse) {
      for (const bad of ['burn', 'blind', 'armor_break', 'frozen'] as CombatStatusId[]) {
        if (target.statuses[bad]) {
          delete target.statuses[bad];
          this.events.push({ type: 'status', targetUid: target.uid, status: bad, applied: false });
        }
      }
    }
    if (effect.haste) {
      this.applyStatus(target, 'haste', 3);
    }

    this.finishHeroTurn(hero);
    return true;
  }

  executeDefend(): boolean {
    const hero = this.getActiveHero();
    if (!hero) return false;

    this.applyStatus(hero, 'defending', 2);
    hero.sp = Math.min(hero.maxSp, hero.sp + 5);
    this.events.push({ type: 'defend', actorUid: hero.uid });
    this.events.push({
      type: 'action',
      actorUid: hero.uid,
      actorSide: 'hero',
      actorNameKey: hero.nameKey,
      labelKey: 'ff.cmd.defend',
      element: 'support',
    });
    this.finishHeroTurn(hero);
    return true;
  }

  executeFlee(): boolean {
    if (this.phase !== 'awaiting_command' && this.phase !== 'atb_charging') {
      return false;
    }
    this.phase = 'fled';
    this.activeHeroIndex = -1;
    this.events.push({ type: 'fled' });
    return true;
  }

  private finishHeroTurn(hero: CombatUnit): void {
    hero.atb = 0;
    this.activeHeroIndex = -1;
    this.turnsTaken += 1;
    if (!this.checkBattleOutcome()) {
      this.phase = 'atb_charging';
    }
  }

  private runEnemyTurn(enemy: CombatUnit): void {
    const livingHeroes = this.heroes.filter((h) => h.alive);
    if (livingHeroes.length === 0) return;

    const useSkill = enemy.skills.length > 0 && this.rng() < 0.42;
    if (useSkill) {
      const skill = enemy.skills[0];
      this.events.push({
        type: 'action',
        actorUid: enemy.uid,
        actorSide: 'enemy',
        actorNameKey: enemy.nameKey,
        labelKey: skill.nameKey,
        element: skill.element,
      });

      const targets =
        skill.targetScope === 'all_enemies'
          ? livingHeroes
          : [livingHeroes[Math.floor(this.rng() * livingHeroes.length)]];

      for (const target of targets) {
        this.performStrike(enemy, target, skill.element, skill.power, 0, false);
        if (target.alive && skill.inflictStatus) {
          const chance = skill.inflictStatus.chance ?? 1;
          if (this.rng() <= chance) {
            this.applyStatus(target, skill.inflictStatus.id, skill.inflictStatus.turns);
          }
        }
      }
      return;
    }

    const target = livingHeroes[Math.floor(this.rng() * livingHeroes.length)];
    this.events.push({
      type: 'action',
      actorUid: enemy.uid,
      actorSide: 'enemy',
      actorNameKey: enemy.nameKey,
      labelKey: 'ff.cmd.attack',
      element: 'physical',
    });
    this.performStrike(enemy, target, 'physical', 1.0, 0, false);
  }

  private performStrike(
    attacker: CombatUnit,
    target: CombatUnit,
    element: CombatElement,
    power: number,
    critBonus: number,
    ignoreDef: boolean,
  ): void {
    if (attacker.statuses.blind && this.rng() < 0.45) {
      this.events.push({
        type: 'damage',
        targetUid: target.uid,
        amount: 0,
        element,
        isMiss: true,
      });
      return;
    }

    const atkMult = attacker.statuses.atk_up ? 1.25 : 1.0;
    const defValue = ignoreDef ? 0 : target.def;
    let dmg = Math.max(
      4,
      Math.round(attacker.atk * attacker.powerMultiplier * power * atkMult - defValue * 0.45),
    );

    const isWeak = target.weakTo.includes(element);
    const isResist = target.resists.includes(element);
    const isCrit = this.rng() < 0.1 + critBonus;

    if (isWeak) {
      dmg = Math.round(dmg * 1.6);
      target.atb = Math.max(0, target.atb - 20);
      attacker.limit = Math.min(MAX_LIMIT, attacker.limit + 18);
      if (attacker.side === 'hero') this.weaknessesHit += 1;
    } else if (isResist) {
      dmg = Math.max(2, Math.round(dmg * 0.5));
    }

    if (target.scanned && attacker.side === 'hero') {
      dmg = Math.round(dmg * 1.2);
    }
    if (target.statuses.armor_break) {
      dmg = Math.round(dmg * 1.35);
    }
    if (target.statuses.defending) {
      dmg = Math.max(1, Math.round(dmg * 0.5));
    }
    if (isCrit) {
      dmg = Math.round(dmg * 1.45);
    }

    this.applyHpDamage(target, dmg);

    if (target.alive && target.side === 'hero') {
      target.limit = Math.min(
        MAX_LIMIT,
        target.limit + Math.round((dmg / target.maxHp) * 65),
      );
    }

    this.events.push({
      type: 'damage',
      targetUid: target.uid,
      amount: dmg,
      element,
      isWeak,
      isResist,
      isCrit,
    });
  }

  private applyHpDamage(target: CombatUnit, amount: number): void {
    const prev = target.hp;
    target.hp = Math.max(0, target.hp - amount);
    if (target.id === 'alex' && target.side === 'hero') {
      this.alexDamageTaken += prev - target.hp;
    }
    if (target.hp <= 0 && target.alive) {
      target.alive = false;
      target.atb = 0;
      this.events.push({ type: 'defeat_unit', targetUid: target.uid });
    }
  }

  private applyHeal(target: CombatUnit, amount: number): void {
    if (!target.alive) return;
    target.hp = Math.min(target.maxHp, target.hp + amount);
    this.events.push({ type: 'heal', targetUid: target.uid, amount });
  }

  private applyStatus(target: CombatUnit, status: CombatStatusId, turns: number): void {
    if (!target.alive) return;
    target.statuses[status] = turns;
    this.events.push({ type: 'status', targetUid: target.uid, status, applied: true });
  }

  private checkBattleOutcome(): boolean {
    if (this.enemies.every((e) => !e.alive)) {
      this.phase = 'victory';
      this.activeHeroIndex = -1;
      this.events.push({ type: 'victory' });
      return true;
    }
    if (this.heroes.every((h) => !h.alive)) {
      this.phase = 'defeat';
      this.activeHeroIndex = -1;
      this.events.push({ type: 'defeat' });
      return true;
    }
    return false;
  }

  buildResult(): CombatResult {
    const worldEnemy = getWorldEnemyDef(this.enemyId);
    const won = this.phase === 'victory';
    const fled = this.phase === 'fled';
    const alex = this.heroes[0];
    const hpRatio = Math.max(0, Math.min(1, alex.hp / alex.maxHp));

    let rewardCredits = 0;
    let rewardLoot: Array<{ itemId: string; quantity: number }> = [];
    const injuriesSustained: InjuryType[] = [];

    if (won && this.mode === 'rpg' && worldEnemy) {
      rewardCredits =
        worldEnemy.rewardCredits + Math.min(25, this.weaknessesHit * 5);
      rewardLoot = worldEnemy.loot.map((l) => ({ ...l }));
    }

    if (this.mode === 'rpg' && !fled && this.alexDamageTaken > 0) {
      if (this.alexDamageTaken >= 75) {
        injuriesSustained.push('laceration', 'bruise');
      } else if (this.alexDamageTaken >= 40) {
        injuriesSustained.push('contusion');
      } else if (this.alexDamageTaken >= 20) {
        injuriesSustained.push('bruise');
      }
    }

    const consumedItems = Object.entries(this.consumedItemsMap).map(
      ([itemId, quantity]) => ({ itemId, quantity }),
    );

    return {
      mode: this.mode,
      enemyId: this.enemyId,
      won,
      fled,
      turnsTaken: this.turnsTaken,
      weaknessesHit: this.weaknessesHit,
      limitBreaksUsed: this.limitBreaksUsed,
      playerHpRatio: hpRatio,
      injuriesSustained,
      rewardCredits,
      rewardLoot,
      consumedItems,
    };
  }
}
