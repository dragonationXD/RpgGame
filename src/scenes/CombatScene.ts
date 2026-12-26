import Phaser from 'phaser';
import { EventBus } from '../core/EventBus';
import { GameState } from '../core/GameState';
import { SoundManager } from '../core/SoundManager';
import type {
  CombatElement,
  CombatLaunchData,
  CombatMode,
  CombatResult,
  CombatSkillDef,
  CombatStatusId,
  EnemyFighterId,
  ZoneId,
} from '../core/types';
import { getItemDef } from '../data/items';
import { I18nManager, t } from '../i18n/I18nManager';
import {
  CombatSystem,
  MAX_ATB,
  MAX_LIMIT,
  type CombatEvent,
} from '../systems/CombatSystem';
import { drawBattleUnit, type BattleAnimState } from './FighterRenderer';

interface FloatingText {
  text: string;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface SpellEffect {
  kind: CombatElement;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: number;
}

interface UnitSlotPos {
  x: number;
  y: number;
}

type MenuMode = 'root' | 'skills' | 'items' | 'target_enemy' | 'target_ally';

interface MenuOption {
  label: string;
  sub?: string;
  enabled: boolean;
  isGold?: boolean;
  action: () => void;
}

const HERO_POSITIONS: UnitSlotPos[] = [
  { x: 920, y: 268 },
  { x: 985, y: 344 },
  { x: 1050, y: 420 },
];

const ENEMY_POSITIONS: UnitSlotPos[] = [
  { x: 310, y: 300 },
  { x: 255, y: 404 },
];

const ELEMENT_COLORS: Record<CombatElement, number> = {
  physical: 0xf8fafc,
  fire: 0xf97316,
  cryo: 0x38bdf8,
  shock: 0xfacc15,
  heal: 0x4ade80,
  support: 0xc084fc,
};

export class CombatScene extends Phaser.Scene {
  private mode: CombatMode = 'rpg';
  private enemyId: EnemyFighterId = 'scorch';
  private zoneId: ZoneId = 'sunken_highway';
  private system!: CombatSystem;

  private bgGraphics!: Phaser.GameObjects.Graphics;
  private unitGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private hudGraphics!: Phaser.GameObjects.Graphics;

  private actionText!: Phaser.GameObjects.Text;
  private enemyLabels: Phaser.GameObjects.Text[] = [];
  private enemyScanTexts: Phaser.GameObjects.Text[] = [];
  private enemyHitZones: Phaser.GameObjects.Zone[] = [];
  private heroHitZones: Phaser.GameObjects.Zone[] = [];
  private heroRowTexts: Array<{
    name: Phaser.GameObjects.Text;
    hp: Phaser.GameObjects.Text;
    sp: Phaser.GameObjects.Text;
    status: Phaser.GameObjects.Text;
    limitBadge: Phaser.GameObjects.Text;
  }> = [];
  private hudHeaderText!: Phaser.GameObjects.Text;
  private controlsText!: Phaser.GameObjects.Text;

  private menuContainer!: Phaser.GameObjects.Container;
  private menuMode: MenuMode = 'root';
  private menuIndex = 0;
  private menuOptions: MenuOption[] = [];
  private pendingAction:
    | { kind: 'attack' }
    | { kind: 'skill'; skill: CombatSkillDef }
    | { kind: 'item'; itemId: string }
    | null = null;
  private lastMenuSignature = '';

  private unitAnims = new Map<string, { state: BattleAnimState; timerMs: number }>();
  private floats: FloatingText[] = [];
  private effects: SpellEffect[] = [];
  private floatPool: Phaser.GameObjects.Text[] = [];
  private screenFlashAlpha = 0;
  private screenFlashColor = 0xffffff;

  private resultContainer: Phaser.GameObjects.Container | null = null;
  private resultShown = false;
  private timeMs = 0;
  private unsubLocale?: () => void;

  constructor() {
    super('CombatScene');
  }

  init(data?: CombatLaunchData): void {
    this.mode = data?.mode ?? 'rpg';
    this.enemyId = data?.enemyId ?? 'scorch';
    this.zoneId = data?.zoneId ?? 'sunken_highway';
    this.menuMode = 'root';
    this.menuIndex = 0;
    this.menuOptions = [];
    this.pendingAction = null;
    this.lastMenuSignature = '';
    this.unitAnims.clear();
    this.floats = [];
    this.effects = [];
    this.resultShown = false;
    this.screenFlashAlpha = 0;
    this.timeMs = 0;
  }

  create(): void {
    const { width, height } = this.scale;

    this.bgGraphics = this.add.graphics().setDepth(0);
    this.unitGraphics = this.add.graphics().setDepth(6);
    this.fxGraphics = this.add.graphics().setDepth(12);
    this.hudGraphics = this.add.graphics().setDepth(16);
    this.menuContainer = this.add.container(0, 0).setDepth(22);

    this.system = new CombatSystem(this.enemyId, {
      mode: this.mode,
      toolTier: this.mode === 'rpg' ? GameState.party.getToolTier() : 1,
      playerHp: this.mode === 'rpg' ? GameState.hp : undefined,
      playerMaxHp: this.mode === 'rpg' ? GameState.maxHp : undefined,
      permanentLosses: this.mode === 'rpg' ? GameState.permanentLosses : undefined,
      prostheticLimbs: this.mode === 'rpg' ? GameState.prostheticLimbs : [],
      inventorySlots: this.mode === 'rpg' ? GameState.inventory.getSlots() : [],
    });

    this.drawArenaBackdrop();
    this.buildStaticHud(width, height);
    this.buildUnitLabelsAndHitZones();
    this.setupInputs();

    this.unsubLocale = EventBus.on('locale:changed', () => {
      this.refreshLocalizedHud();
      this.rebuildCommandMenu(true);
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubLocale?.();
      this.input.keyboard?.removeAllListeners();
    });

    this.actionText.setText(t('ff.msg.battleStart'));
    this.refreshLocalizedHud();
    this.rebuildCommandMenu(true);
  }

  private drawArenaBackdrop(): void {
    const g = this.bgGraphics;
    const w = this.scale.width;
    const h = this.scale.height;
    g.clear();

    if (this.zoneId === 'rusted_foundry') {
      g.fillGradientStyle(0x1f0a06, 0x1f0a06, 0x4c1d07, 0x26100a, 1);
      g.fillRect(0, 0, w, h);
      g.fillStyle(0xf97316, 0.22);
      g.fillEllipse(w * 0.45, 290, 900, 200);
    } else if (this.zoneId === 'whispering_pines') {
      g.fillGradientStyle(0x06131c, 0x06131c, 0x13352f, 0x0c1e24, 1);
      g.fillRect(0, 0, w, h);
      g.fillStyle(0xe2e8f0, 0.14);
      g.fillCircle(960, 128, 56);
      g.fillStyle(0x0b1f1b, 0.9);
      for (let x = 20; x < w; x += 88) {
        g.fillTriangle(x, 260, x + 48, 120 + (x % 3) * 28, x + 96, 260);
      }
    } else if (this.zoneId === 'dead_signal_ridge') {
      g.fillGradientStyle(0x0f0721, 0x0f0721, 0x2e1065, 0x1e1b4b, 1);
      g.fillRect(0, 0, w, h);
      g.lineStyle(5, 0x0b0518, 0.9);
      g.beginPath();
      g.moveTo(w / 2 - 58, 260);
      g.lineTo(w / 2, 72);
      g.lineTo(w / 2 + 58, 260);
      g.strokePath();
    } else if (this.zoneId === 'sunken_highway') {
      g.fillGradientStyle(0x1f1120, 0x1f1120, 0x5c2d1f, 0x2b1d2e, 1);
      g.fillRect(0, 0, w, h);
      g.fillStyle(0xf59e0b, 0.16);
      g.fillCircle(640, 210, 130);
    } else {
      g.fillGradientStyle(0x14171c, 0x14171c, 0x2d323b, 0x181c22, 1);
      g.fillRect(0, 0, w, h);
    }

    // Scenic RPG battlefield floor plane
    g.fillGradientStyle(0x1f2b38, 0x1f2b38, 0x0f1722, 0x131d29, 1);
    g.fillRect(0, 224, w, 250);
    g.lineStyle(2, 0x475569, 0.55);
    g.beginPath();
    g.moveTo(0, 224);
    g.lineTo(w, 224);
    g.strokePath();
    g.lineStyle(1, 0x334155, 0.45);
    for (let y = 264; y < 470; y += 52) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.strokePath();
    }
    for (let x = -120; x <= w + 120; x += 140) {
      g.beginPath();
      g.moveTo(x, 224);
      g.lineTo(w / 2 + (x - w / 2) * 1.4, 474);
      g.strokePath();
    }
  }

  private drawBlueBox(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    w: number,
    h: number,
  ): void {
    g.fillGradientStyle(0x102a71, 0x102a71, 0x050e2b, 0x07153d, 0.96);
    g.fillRoundedRect(x, y, w, h, 10);
    g.lineStyle(3, 0xe2e8f0, 0.95);
    g.strokeRoundedRect(x, y, w, h, 10);
    g.lineStyle(1.5, 0x60a5fa, 0.6);
    g.strokeRoundedRect(x + 4, y + 4, w - 8, h - 8, 7);
  }

  private buildStaticHud(width: number, height: number): void {
    // Top Action Message Bar
    this.actionText = this.add.text(width / 2, 36, '', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#f8fafc',
      stroke: '#020617',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(20);

    // Party status table column header
    this.hudHeaderText = this.add.text(476, 488, '', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#93c5fd',
    }).setDepth(20);

    // 3 hero rows inside right FF status panel
    this.heroRowTexts = this.system.heroes.map((_, idx) => {
      const ry = 524 + idx * 54;
      const name = this.add.text(476, ry, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#f8fafc',
      }).setDepth(20);
      const status = this.add.text(476, ry + 20, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '11px',
        color: '#fbbf24',
      }).setDepth(20);
      const hp = this.add.text(650, ry, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#e2e8f0',
      }).setDepth(20);
      const sp = this.add.text(792, ry, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#7dd3fc',
      }).setDepth(20);
      const limitBadge = this.add.text(1105, ry - 2, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fef08a',
      }).setDepth(20);
      return { name, hp, sp, status, limitBadge };
    });

    // Subtle control strip at bottom
    this.controlsText = this.add.text(width / 2, height - 11, '', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '11px',
      color: '#cbd5e1',
    }).setOrigin(0.5).setDepth(24);
  }

  private buildUnitLabelsAndHitZones(): void {
    // Enemy overhead labels & direct-click hit zones
    this.enemyLabels = [];
    this.enemyScanTexts = [];
    this.enemyHitZones = [];
    this.system.enemies.forEach((enemy, idx) => {
      const pos = ENEMY_POSITIONS[idx] ?? ENEMY_POSITIONS[0];
      const lbl = this.add.text(pos.x, pos.y - 134, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#000000',
        strokeThickness: 4,
      }).setOrigin(0.5).setDepth(18);
      const scan = this.add.text(pos.x, pos.y + 18, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#bae6fd',
        backgroundColor: 'rgba(6,16,44,0.82)',
        padding: { x: 6, y: 2 },
      }).setOrigin(0.5).setDepth(18).setVisible(false);

      const zone = this.add
        .zone(pos.x, pos.y - 54, 128, 148)
        .setInteractive({ useHandCursor: true })
        .setDepth(14);
      zone.on('pointerdown', () => {
        if (!enemy.alive || this.system.phase !== 'awaiting_command') return;
        if (this.menuMode === 'target_enemy' && this.pendingAction) {
          this.confirmTarget(enemy.uid);
        } else if (this.menuMode === 'root') {
          SoundManager.combatConfirm();
          this.system.executeAttack(enemy.uid);
          this.afterCommand();
        }
      });

      this.enemyLabels.push(lbl);
      this.enemyScanTexts.push(scan);
      this.enemyHitZones.push(zone);
    });

    // Ally direct-click hit zones (for items / healing)
    this.heroHitZones = [];
    this.system.heroes.forEach((hero, idx) => {
      const pos = HERO_POSITIONS[idx];
      const zone = this.add
        .zone(pos.x, pos.y - 52, 110, 128)
        .setInteractive({ useHandCursor: true })
        .setDepth(14);
      zone.on('pointerdown', () => {
        if (!hero.alive || this.system.phase !== 'awaiting_command') return;
        if (this.menuMode === 'target_ally' && this.pendingAction) {
          this.confirmTarget(hero.uid);
        }
      });
      this.heroHitZones.push(zone);
    });
  }

  private setupInputs(): void {
    const kb = this.input.keyboard;
    if (!kb) return;

    kb.on('keydown-UP', () => this.moveMenu(-1));
    kb.on('keydown-W', () => this.moveMenu(-1));
    kb.on('keydown-DOWN', () => this.moveMenu(1));
    kb.on('keydown-S', () => this.moveMenu(1));

    kb.on('keydown-ENTER', () => {
      if (this.resultShown) {
        this.finishCombat();
      } else {
        this.activateMenuOption();
      }
    });
    kb.on('keydown-SPACE', () => {
      if (!this.resultShown) this.activateMenuOption();
    });

    kb.on('keydown-ESC', () => {
      if (this.resultShown) {
        this.finishCombat();
        return;
      }
      if (this.menuMode !== 'root') {
        SoundManager.combatCursor();
        this.menuMode = 'root';
        this.pendingAction = null;
        this.menuIndex = 0;
        this.rebuildCommandMenu(true);
      } else {
        this.system.executeFlee();
        this.drainEvents();
      }
    });
    kb.on('keydown-BACKSPACE', () => {
      if (!this.resultShown && this.menuMode !== 'root') {
        SoundManager.combatCursor();
        this.menuMode = 'root';
        this.pendingAction = null;
        this.menuIndex = 0;
        this.rebuildCommandMenu(true);
      }
    });

    kb.on('keydown-L', () => {
      SoundManager.uiClick();
      I18nManager.toggleLocale();
    });
  }

  private moveMenu(delta: number): void {
    if (this.resultShown || this.system.phase !== 'awaiting_command') return;
    if (this.menuOptions.length === 0) return;
    SoundManager.combatCursor();
    this.menuIndex =
      (this.menuIndex + delta + this.menuOptions.length) % this.menuOptions.length;
    this.rebuildCommandMenu(true);
  }

  private activateMenuOption(): void {
    if (this.system.phase !== 'awaiting_command') return;
    const opt = this.menuOptions[this.menuIndex];
    if (!opt || !opt.enabled) return;
    opt.action();
  }

  private confirmTarget(targetUid: string): void {
    const pending = this.pendingAction;
    if (!pending) return;
    SoundManager.combatConfirm();
    let ok = false;
    if (pending.kind === 'attack') {
      ok = this.system.executeAttack(targetUid);
    } else if (pending.kind === 'skill') {
      ok = this.system.executeSkill(pending.skill.id, targetUid);
    } else if (pending.kind === 'item') {
      ok = this.system.executeItem(pending.itemId, targetUid);
    }
    if (ok) {
      this.afterCommand();
    }
  }

  private afterCommand(): void {
    this.pendingAction = null;
    this.menuMode = 'root';
    this.menuIndex = 0;
    this.drainEvents();
    this.rebuildCommandMenu(true);
  }

  private refreshLocalizedHud(): void {
    this.hudHeaderText.setText(t('ff.hud.columns'));
    this.controlsText.setText(t('ff.hud.controls'));
    this.system.enemies.forEach((enemy, idx) => {
      this.enemyLabels[idx]?.setText(t(enemy.nameKey).toUpperCase());
    });
    this.system.heroes.forEach((hero, idx) => {
      this.heroRowTexts[idx]?.name.setText(t(hero.nameKey));
    });
  }

  private getStatusLabel(status: CombatStatusId): string {
    return t(`status.${status}`);
  }

  private rebuildCommandMenu(force = false): void {
    const hero = this.system.getActiveHero();
    const sig = `${this.system.phase}|${hero?.uid ?? 'none'}|${this.menuMode}|${this.menuIndex}|${hero?.sp ?? 0}|${hero?.limit ?? 0}`;
    if (!force && sig === this.lastMenuSignature) return;
    this.lastMenuSignature = sig;

    this.menuContainer.removeAll(true);
    this.menuOptions = [];

    if (!hero || this.system.phase !== 'awaiting_command') {
      const waitTxt = this.add.text(230, 588, t('ff.hud.charging'), {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#93c5fd',
      }).setOrigin(0.5);
      this.menuContainer.add(waitTxt);
      return;
    }

    if (this.menuMode === 'root') {
      this.menuOptions.push({
        label: t('ff.cmd.attack'),
        enabled: true,
        action: () => {
          SoundManager.combatCursor();
          this.pendingAction = { kind: 'attack' };
          this.menuMode = 'target_enemy';
          this.menuIndex = 0;
          this.rebuildCommandMenu(true);
        },
      });
      this.menuOptions.push({
        label: t('ff.cmd.skills'),
        sub: `${hero.sp} SP`,
        enabled: true,
        action: () => {
          SoundManager.combatCursor();
          this.menuMode = 'skills';
          this.menuIndex = 0;
          this.rebuildCommandMenu(true);
        },
      });
      if (hero.limitBreak && hero.limit >= MAX_LIMIT) {
        this.menuOptions.push({
          label: `★ ${t('ff.cmd.limit')}`,
          sub: t(hero.limitBreak.nameKey),
          enabled: true,
          isGold: true,
          action: () => {
            const lb = hero.limitBreak!;
            if (lb.targetScope === 'all_enemies' || lb.targetScope === 'all_allies') {
              SoundManager.combatConfirm();
              this.system.executeSkill(lb.id);
              this.afterCommand();
            } else {
              SoundManager.combatCursor();
              this.pendingAction = { kind: 'skill', skill: lb };
              this.menuMode = 'target_enemy';
              this.menuIndex = 0;
              this.rebuildCommandMenu(true);
            }
          },
        });
      }
      const usableItems = this.system.getUsableItems();
      this.menuOptions.push({
        label: t('ff.cmd.items'),
        sub: `${usableItems.reduce((acc, i) => acc + i.quantity, 0)}`,
        enabled: usableItems.length > 0,
        action: () => {
          SoundManager.combatCursor();
          this.menuMode = 'items';
          this.menuIndex = 0;
          this.rebuildCommandMenu(true);
        },
      });
      this.menuOptions.push({
        label: t('ff.cmd.defend'),
        sub: '+5 SP',
        enabled: true,
        action: () => {
          SoundManager.combatConfirm();
          this.system.executeDefend();
          this.afterCommand();
        },
      });
      this.menuOptions.push({
        label: t('ff.cmd.flee'),
        enabled: true,
        action: () => {
          SoundManager.combatCursor();
          this.system.executeFlee();
          this.drainEvents();
        },
      });
    } else if (this.menuMode === 'skills') {
      for (const skill of hero.skills) {
        const canAfford = hero.sp >= skill.spCost;
        this.menuOptions.push({
          label: t(skill.nameKey),
          sub: `${skill.spCost} SP • ${t(`elem.${skill.element}`)}`,
          enabled: canAfford,
          action: () => {
            if (
              skill.targetScope === 'all_enemies' ||
              skill.targetScope === 'all_allies'
            ) {
              SoundManager.combatConfirm();
              this.system.executeSkill(skill.id);
              this.afterCommand();
            } else {
              SoundManager.combatCursor();
              this.pendingAction = { kind: 'skill', skill };
              this.menuMode =
                skill.targetScope === 'single_ally'
                  ? 'target_ally'
                  : 'target_enemy';
              this.menuIndex = 0;
              this.rebuildCommandMenu(true);
            }
          },
        });
      }
      this.menuOptions.push({
        label: `← ${t('ff.cmd.back')}`,
        enabled: true,
        action: () => {
          SoundManager.combatCursor();
          this.menuMode = 'root';
          this.menuIndex = 0;
          this.rebuildCommandMenu(true);
        },
      });
    } else if (this.menuMode === 'items') {
      for (const entry of this.system.getUsableItems()) {
        const def = getItemDef(entry.itemId);
        this.menuOptions.push({
          label: def ? t(def.nameKey) : entry.itemId,
          sub: `x${entry.quantity}`,
          enabled: true,
          action: () => {
            SoundManager.combatCursor();
            this.pendingAction = { kind: 'item', itemId: entry.itemId };
            this.menuMode = 'target_ally';
            this.menuIndex = 0;
            this.rebuildCommandMenu(true);
          },
        });
      }
      this.menuOptions.push({
        label: `← ${t('ff.cmd.back')}`,
        enabled: true,
        action: () => {
          SoundManager.combatCursor();
          this.menuMode = 'root';
          this.menuIndex = 0;
          this.rebuildCommandMenu(true);
        },
      });
    } else if (this.menuMode === 'target_enemy') {
      for (const enemy of this.system.enemies) {
        if (!enemy.alive) continue;
        this.menuOptions.push({
          label: t(enemy.nameKey),
          sub: enemy.scanned ? `${enemy.hp}/${enemy.maxHp} HP` : '??? HP',
          enabled: true,
          action: () => this.confirmTarget(enemy.uid),
        });
      }
      this.menuOptions.push({
        label: `← ${t('ff.cmd.back')}`,
        enabled: true,
        action: () => {
          SoundManager.combatCursor();
          this.menuMode = 'root';
          this.pendingAction = null;
          this.menuIndex = 0;
          this.rebuildCommandMenu(true);
        },
      });
    } else if (this.menuMode === 'target_ally') {
      for (const ally of this.system.heroes) {
        if (!ally.alive) continue;
        this.menuOptions.push({
          label: t(ally.nameKey),
          sub: `${ally.hp}/${ally.maxHp} HP`,
          enabled: true,
          action: () => this.confirmTarget(ally.uid),
        });
      }
      this.menuOptions.push({
        label: `← ${t('ff.cmd.back')}`,
        enabled: true,
        action: () => {
          SoundManager.combatCursor();
          this.menuMode = 'root';
          this.pendingAction = null;
          this.menuIndex = 0;
          this.rebuildCommandMenu(true);
        },
      });
    }

    if (this.menuIndex >= this.menuOptions.length) {
      this.menuIndex = 0;
    }

    // Menu header showing active hero name
    const headerLabel =
      this.menuMode === 'target_enemy'
        ? t('ff.hud.selectEnemy')
        : this.menuMode === 'target_ally'
          ? t('ff.hud.selectAlly')
          : t(hero.nameKey).toUpperCase();
    this.menuContainer.add(
      this.add.text(40, 488, headerLabel, {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fef08a',
      }),
    );

    const rowH = this.menuOptions.length > 5 ? 28 : 32;
    this.menuOptions.forEach((opt, idx) => {
      const y = 514 + idx * rowH;
      const selected = idx === this.menuIndex;

      const bg = this.add
        .rectangle(230, y + 11, 390, rowH - 3, selected ? 0x2563eb : 0x000000, selected ? 0.55 : 0.01)
        .setInteractive({ useHandCursor: opt.enabled });
      bg.on('pointerover', () => {
        if (this.menuIndex !== idx) {
          this.menuIndex = idx;
          SoundManager.combatCursor();
          this.rebuildCommandMenu(true);
        }
      });
      bg.on('pointerdown', () => {
        if (opt.enabled) opt.action();
      });

      const prefix = selected ? '▶ ' : '   ';
      const labelColor = !opt.enabled
        ? '#64748b'
        : opt.isGold
          ? '#facc15'
          : '#f8fafc';
      const txt = this.add.text(44, y + 2, `${prefix}${opt.label}`, {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: selected ? 'bold' : 'normal',
        color: labelColor,
      });

      this.menuContainer.add([bg, txt]);
      if (opt.sub) {
        const subTxt = this.add.text(416, y + 4, opt.sub, {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontSize: '12px',
          color: opt.enabled ? '#93c5fd' : '#475569',
        }).setOrigin(1, 0);
        this.menuContainer.add(subTxt);
      }
    });
  }

  private getUnitScreenPos(uid: string): UnitSlotPos {
    const hIdx = this.system.heroes.findIndex((h) => h.uid === uid);
    if (hIdx >= 0) return HERO_POSITIONS[hIdx];
    const eIdx = this.system.enemies.findIndex((e) => e.uid === uid);
    if (eIdx >= 0) return ENEMY_POSITIONS[eIdx] ?? ENEMY_POSITIONS[0];
    return { x: 640, y: 320 };
  }

  private setUnitAnim(uid: string, state: BattleAnimState, durationMs: number): void {
    this.unitAnims.set(uid, { state, timerMs: durationMs });
  }

  private spawnFloat(
    text: string,
    x: number,
    y: number,
    color: string,
    size = 24,
  ): void {
    this.floats.push({
      text,
      x: x + (Math.random() - 0.5) * 24,
      y: y - 78,
      vy: -56,
      life: 1.05,
      maxLife: 1.05,
      color,
      size,
    });
  }

  private spawnEffect(uid: string, element: CombatElement): void {
    const pos = this.getUnitScreenPos(uid);
    this.effects.push({
      kind: element,
      x: pos.x,
      y: pos.y - 54,
      life: 0.42,
      maxLife: 0.42,
      color: ELEMENT_COLORS[element],
    });
  }

  private drainEvents(): void {
    const events: CombatEvent[] = this.system.consumeEvents();
    for (const ev of events) {
      switch (ev.type) {
        case 'hero_ready':
          SoundManager.combatCursor();
          this.actionText.setText(
            t('ff.msg.heroReady', { name: t(ev.nameKey) }),
          );
          this.rebuildCommandMenu(true);
          break;
        case 'action':
          this.actionText.setText(
            t('ff.msg.uses', {
              actor: t(ev.actorNameKey),
              action: t(ev.labelKey),
            }),
          );
          if (ev.isLimitBreak) {
            this.screenFlashColor = 0xfacc15;
            this.screenFlashAlpha = 0.55;
            SoundManager.combatLimitBreak();
            this.setUnitAnim(ev.actorUid, 'cast', 520);
          } else if (ev.element === 'physical') {
            this.setUnitAnim(ev.actorUid, 'attack', 320);
            SoundManager.combatSlash();
          } else if (ev.element === 'fire') {
            this.setUnitAnim(ev.actorUid, 'cast', 360);
            SoundManager.combatFire();
          } else if (ev.element === 'shock') {
            this.setUnitAnim(ev.actorUid, 'cast', 360);
            SoundManager.combatShock();
          } else if (ev.element === 'cryo') {
            this.setUnitAnim(ev.actorUid, 'cast', 360);
            SoundManager.combatFreeze();
          } else if (ev.element === 'heal') {
            this.setUnitAnim(ev.actorUid, 'cast', 340);
            SoundManager.combatHeal();
          }
          break;
        case 'damage': {
          const pos = this.getUnitScreenPos(ev.targetUid);
          if (ev.isMiss) {
            this.spawnFloat(t('ff.msg.miss'), pos.x, pos.y, '#cbd5e1', 20);
          } else {
            this.setUnitAnim(ev.targetUid, 'hit', 260);
            this.spawnEffect(ev.targetUid, ev.element);
            const tag = ev.isWeak
              ? `${t('ff.msg.weak')} ${ev.amount}`
              : ev.isResist
                ? `${t('ff.msg.resist')} ${ev.amount}`
                : ev.isCrit
                  ? `${t('ff.msg.crit')} ${ev.amount}`
                  : `${ev.amount}`;
            const col = ev.isWeak
              ? '#facc15'
              : ev.isResist
                ? '#94a3b8'
                : ev.isCrit
                  ? '#fb923c'
                  : '#f8fafc';
            this.spawnFloat(tag, pos.x, pos.y, col, ev.isWeak || ev.isCrit ? 26 : 22);
            this.cameras.main.shake(ev.isWeak || ev.isCrit ? 150 : 75, ev.isWeak ? 0.008 : 0.003);
          }
          break;
        }
        case 'heal': {
          const pos = this.getUnitScreenPos(ev.targetUid);
          this.spawnEffect(ev.targetUid, 'heal');
          this.spawnFloat(
            ev.isSp ? `+${ev.amount} SP` : `+${ev.amount} HP`,
            pos.x,
            pos.y,
            ev.isSp ? '#7dd3fc' : '#4ade80',
            22,
          );
          break;
        }
        case 'scan': {
          const pos = this.getUnitScreenPos(ev.targetUid);
          SoundManager.combatScan();
          this.spawnEffect(ev.targetUid, 'support');
          this.spawnFloat(t('ff.msg.scanned'), pos.x, pos.y, '#7dd3fc', 20);
          break;
        }
        case 'status': {
          if (ev.applied && ev.status !== 'defending') {
            const pos = this.getUnitScreenPos(ev.targetUid);
            this.spawnFloat(this.getStatusLabel(ev.status), pos.x, pos.y - 24, '#e879f9', 16);
          }
          break;
        }
        case 'defend':
          this.setUnitAnim(ev.actorUid, 'defend', 500);
          SoundManager.combatBlock();
          break;
        case 'victory':
          if (!this.resultShown) {
            this.resultShown = true;
            this.actionText.setText(t('ff.msg.victory'));
            SoundManager.combatVictoryFanfare();
            this.openResultOverlay(this.system.buildResult());
          }
          break;
        case 'defeat':
          if (!this.resultShown) {
            this.resultShown = true;
            this.actionText.setText(t('ff.msg.defeat'));
            this.openResultOverlay(this.system.buildResult());
          }
          break;
        case 'fled':
          this.finishCombat();
          break;
      }
    }
  }

  update(_time: number, delta: number): void {
    const dtMs = Math.min(50, delta);
    const dt = dtMs / 1000;
    this.timeMs += dtMs;

    if (!this.resultShown) {
      this.system.step(dtMs);
      this.drainEvents();
    }

    // Decrement anim timers
    for (const [uid, anim] of this.unitAnims.entries()) {
      anim.timerMs -= dtMs;
      if (anim.timerMs <= 0) this.unitAnims.delete(uid);
    }

    // Update floating texts
    for (let i = this.floats.length - 1; i >= 0; i -= 1) {
      const fl = this.floats[i];
      fl.life -= dt;
      fl.y += fl.vy * dt;
      fl.vy *= 0.94;
      if (fl.life <= 0) this.floats.splice(i, 1);
    }

    // Update spell VFX
    for (let i = this.effects.length - 1; i >= 0; i -= 1) {
      this.effects[i].life -= dt;
      if (this.effects[i].life <= 0) this.effects.splice(i, 1);
    }

    if (this.screenFlashAlpha > 0) {
      this.screenFlashAlpha = Math.max(0, this.screenFlashAlpha - dt * 1.4);
    }

    this.renderFrame();
    this.rebuildCommandMenu(false);
  }

  private renderFrame(): void {
    const ug = this.unitGraphics;
    const fx = this.fxGraphics;
    const hg = this.hudGraphics;

    ug.clear();
    fx.clear();
    hg.clear();

    const activeHero = this.system.getActiveHero();

    // Draw enemies (left formation)
    this.system.enemies.forEach((enemy, idx) => {
      const pos = ENEMY_POSITIONS[idx] ?? ENEMY_POSITIONS[0];
      const overrideAnim = this.unitAnims.get(enemy.uid)?.state;
      const anim: BattleAnimState = !enemy.alive
        ? 'dead'
        : overrideAnim ?? 'idle';

      drawBattleUnit(ug, enemy, pos.x, pos.y, this.timeMs, anim);

      // Highlight targeted enemy with golden diamond pointer
      const isTargeted =
        this.menuMode === 'target_enemy' &&
        this.menuOptions[this.menuIndex]?.label === t(enemy.nameKey);
      if (isTargeted && enemy.alive) {
        const py = pos.y - 148 + Math.sin(this.timeMs * 0.01) * 5;
        fx.fillStyle(0xfacc15, 1);
        fx.fillTriangle(pos.x, py + 14, pos.x - 10, py, pos.x + 10, py);
      }

      // Enemy overhead HP bar
      const bw = enemy.isBoss ? 116 : 86;
      const bx = pos.x - bw / 2;
      const by = pos.y - 122;
      this.enemyLabels[idx]?.setVisible(enemy.alive);
      if (enemy.alive) {
        hg.fillStyle(0x020617, 0.9);
        hg.fillRect(bx, by, bw, 8);
        const pct = Math.max(0, enemy.hp / enemy.maxHp);
        hg.fillStyle(pct < 0.3 ? 0xef4444 : 0x22c55e, 1);
        hg.fillRect(bx + 1, by + 1, (bw - 2) * pct, 6);
        hg.lineStyle(1, 0xe2e8f0, 0.8);
        hg.strokeRect(bx, by, bw, 8);
      }

      // Revealed Libra Scan info
      const scanTxt = this.enemyScanTexts[idx];
      if (scanTxt) {
        if (enemy.alive && enemy.scanned) {
          const weak = enemy.weakTo.map((e) => t(`elem.${e}`)).join(', ') || '—';
          const res = enemy.resists.map((e) => t(`elem.${e}`)).join(', ') || '—';
          scanTxt
            .setText(`${enemy.hp}/${enemy.maxHp} HP  •  ${t('ff.hud.weak')}: ${weak}  •  ${t('ff.hud.resist')}: ${res}`)
            .setVisible(true);
        } else {
          scanTxt.setVisible(false);
        }
      }
    });

    // Draw heroes (right formation)
    this.system.heroes.forEach((hero, idx) => {
      const pos = HERO_POSITIONS[idx];
      const isReady = activeHero?.uid === hero.uid;
      const overrideAnim = this.unitAnims.get(hero.uid)?.state;
      const anim: BattleAnimState = !hero.alive
        ? 'dead'
        : overrideAnim ?? (isReady ? 'step_forward' : 'idle');

      drawBattleUnit(
        ug,
        hero,
        pos.x,
        pos.y,
        this.timeMs,
        anim,
        hero.id === 'alex' && this.mode === 'rpg' ? GameState.permanentLosses : undefined,
        hero.id === 'alex' && this.mode === 'rpg' ? GameState.prostheticLimbs : [],
      );

      if (isReady && hero.alive) {
        const py = pos.y - 128 + Math.sin(this.timeMs * 0.01) * 5;
        fx.fillStyle(0xfacc15, 1);
        fx.fillTriangle(pos.x - 32, py + 14, pos.x - 42, py, pos.x - 22, py);
      }
      const isAllyTargeted =
        this.menuMode === 'target_ally' &&
        this.menuOptions[this.menuIndex]?.label === t(hero.nameKey);
      if (isAllyTargeted && hero.alive) {
        const py = pos.y - 134 + Math.sin(this.timeMs * 0.012) * 5;
        fx.fillStyle(0x4ade80, 1);
        fx.fillTriangle(pos.x, py + 14, pos.x - 10, py, pos.x + 10, py);
      }
    });

    // Spell VFX bursts
    for (const ef of this.effects) {
      const p = ef.life / ef.maxLife;
      const r = 24 + (1 - p) * 54;
      if (ef.kind === 'shock') {
        fx.lineStyle(5 * p, ef.color, p);
        fx.beginPath();
        fx.moveTo(ef.x - 14, ef.y - 120);
        fx.lineTo(ef.x + 18, ef.y - 60);
        fx.lineTo(ef.x - 10, ef.y - 18);
        fx.lineTo(ef.x + 8, ef.y + 18);
        fx.strokePath();
      } else if (ef.kind === 'physical') {
        fx.lineStyle(7 * p, ef.color, p);
        fx.beginPath();
        fx.moveTo(ef.x - 42, ef.y - 36);
        fx.lineTo(ef.x + 42, ef.y + 36);
        fx.strokePath();
      } else {
        fx.fillStyle(ef.color, p * 0.48);
        fx.fillCircle(ef.x, ef.y, r);
        fx.lineStyle(3, 0xffffff, p * 0.8);
        fx.strokeCircle(ef.x, ef.y, r * 0.72);
      }
    }

    if (this.screenFlashAlpha > 0) {
      fx.fillStyle(this.screenFlashColor, this.screenFlashAlpha);
      fx.fillRect(0, 0, this.scale.width, this.scale.height);
    }

    // Classic FF Blue-Gradient Panels
    this.drawBlueBox(hg, 20, 12, 1240, 48);
    this.drawBlueBox(hg, 20, 476, 420, 218);
    this.drawBlueBox(hg, 456, 476, 804, 218);

    // Draw Hero Gauges (HP / SP / ATB / LIMIT)
    this.system.heroes.forEach((hero, idx) => {
      const ry = 524 + idx * 54;
      const row = this.heroRowTexts[idx];
      const isReady = activeHero?.uid === hero.uid;
      row.name.setColor(!hero.alive ? '#64748b' : isReady ? '#fef08a' : '#f8fafc');
      row.hp.setText(`${hero.hp}/${hero.maxHp}`);
      row.sp.setText(`${hero.sp}/${hero.maxSp}`);
      const statuses = Object.keys(hero.statuses)
        .map((s) => this.getStatusLabel(s as CombatStatusId))
        .join(' · ');
      row.status.setText(statuses);

      // HP bar
      const hpPct = Math.max(0, hero.hp / hero.maxHp);
      hg.fillStyle(0x020617, 0.9);
      hg.fillRect(650, ry + 21, 122, 8);
      hg.fillStyle(hpPct < 0.25 ? 0xef4444 : hpPct < 0.55 ? 0xfacc15 : 0x22c55e, 1);
      hg.fillRect(651, ry + 22, 120 * hpPct, 6);

      // SP bar
      const spPct = Math.max(0, hero.sp / hero.maxSp);
      hg.fillStyle(0x020617, 0.9);
      hg.fillRect(792, ry + 21, 98, 8);
      hg.fillStyle(0x38bdf8, 1);
      hg.fillRect(793, ry + 22, 96 * spPct, 6);

      // ATB gauge
      const atbPct = Math.max(0, hero.atb / MAX_ATB);
      hg.fillStyle(0x020617, 0.9);
      hg.fillRect(916, ry + 13, 166, 12);
      hg.fillStyle(isReady || atbPct >= 1 ? 0xfacc15 : 0x38bdf8, 1);
      hg.fillRect(917, ry + 14, 164 * atbPct, 10);
      hg.lineStyle(1, 0xe2e8f0, 0.75);
      hg.strokeRect(916, ry + 13, 166, 12);

      // LIMIT Break gauge
      const limPct = Math.max(0, hero.limit / MAX_LIMIT);
      hg.fillStyle(0x020617, 0.9);
      hg.fillRect(1105, ry + 13, 132, 12);
      hg.fillStyle(limPct >= 1 ? (Math.floor(this.timeMs / 180) % 2 === 0 ? 0xfef08a : 0xf97316) : 0xd97706, 1);
      hg.fillRect(1106, ry + 14, 130 * limPct, 10);
      hg.lineStyle(1, limPct >= 1 ? 0xfef08a : 0x94a3b8, 0.85);
      hg.strokeRect(1105, ry + 13, 132, 12);
      row.limitBadge.setText(limPct >= 1 ? 'LIMIT!' : '');
    });

    // Pool-rendered floating numbers
    while (this.floatPool.length < this.floats.length) {
      this.floatPool.push(
        this.add.text(0, 0, '', {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontStyle: 'bold',
          stroke: '#000000',
          strokeThickness: 5,
        }).setOrigin(0.5).setDepth(30),
      );
    }
    this.floatPool.forEach((txt, idx) => {
      const fl = this.floats[idx];
      if (!fl) {
        txt.setVisible(false);
        return;
      }
      txt
        .setVisible(true)
        .setPosition(fl.x, fl.y)
        .setText(fl.text)
        .setColor(fl.color)
        .setFontSize(fl.size)
        .setAlpha(Math.max(0, Math.min(1, fl.life / fl.maxLife)));
    });
  }

  private openResultOverlay(result: CombatResult): void {
    this.resultContainer?.destroy();
    const { width, height } = this.scale;
    const c = this.add.container(0, 0).setDepth(42);
    c.add(this.add.rectangle(width / 2, height / 2, width, height, 0x020617, 0.72));

    const box = this.add.graphics();
    this.drawBlueBox(box, width / 2 - 290, height / 2 - 190, 580, 380);
    c.add(box);

    c.add(
      this.add.text(
        width / 2,
        height / 2 - 140,
        result.won ? t('ff.result.victory') : t('ff.result.defeat'),
        {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontSize: '36px',
          fontStyle: 'bold',
          color: result.won ? '#fef08a' : '#f87171',
          stroke: '#000000',
          strokeThickness: 6,
        },
      ).setOrigin(0.5),
    );

    const lines = [
      t('ff.result.turns', { count: result.turnsTaken }),
      t('ff.result.weaknesses', { count: result.weaknessesHit }),
      t('ff.result.limits', { count: result.limitBreaksUsed }),
    ];
    if (this.mode === 'rpg' && result.won) {
      lines.push(t('combat.result.credits', { amount: result.rewardCredits }));
      if (result.rewardLoot.length > 0) {
        const names = result.rewardLoot
          .map((l) => {
            const def = getItemDef(l.itemId);
            return `${def ? t(def.nameKey) : l.itemId} x${l.quantity}`;
          })
          .join(', ');
        lines.push(t('combat.result.loot', { items: names }));
      }
    }
    if (this.mode === 'rpg' && result.injuriesSustained.length > 0) {
      lines.push(
        t('combat.result.injuries', {
          list: result.injuriesSustained.map((i) => t(`injury.${i}`)).join(', '),
        }),
      );
    }

    c.add(
      this.add.text(width / 2, height / 2 - 12, lines.join('\n'), {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '17px',
        color: '#e2e8f0',
        align: 'center',
        lineSpacing: 10,
      }).setOrigin(0.5),
    );

    const btn = this.add
      .rectangle(width / 2, height / 2 + 128, 310, 50, 0x2563eb)
      .setStrokeStyle(2, 0xfef08a, 1)
      .setInteractive({ useHandCursor: true });
    const txt = this.add.text(width / 2, height / 2 + 128, t('combat.result.returnBtn'), {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '17px',
      fontStyle: 'bold',
      color: '#fef08a',
    }).setOrigin(0.5);
    btn.on('pointerdown', () => this.finishCombat());
    c.add([btn, txt]);

    this.resultContainer = c;
  }

  private finishCombat(): void {
    const result = this.system.buildResult();
    if (this.mode === 'arena') {
      this.scene.start('TitleScene');
      return;
    }
    this.scene.stop('CombatScene');
    EventBus.emit('combat:complete', result);
  }
}
