import Phaser from 'phaser';
import { EventBus } from '../core/EventBus';
import { GameState } from '../core/GameState';
import { SoundManager } from '../core/SoundManager';
import type {
  CombatLaunchData,
  CombatMode,
  CombatResult,
  EnemyFighterId,
  ZoneId,
} from '../core/types';
import { ENEMY_LIST, getFighterDef } from '../data/enemies';
import { getItemDef } from '../data/items';
import { I18nManager, t } from '../i18n/I18nManager';
import {
  ARENA_FLOOR_Y,
  ARENA_WIDTH,
  CombatSystem,
  emptyCombatInput,
  MAX_METER,
  type CombatEvent,
  type CombatInput,
  type CombatProjectile,
} from '../systems/CombatSystem';
import { drawFighter } from './FighterRenderer';

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
}

const ZONE_FOR_ENEMY: Record<EnemyFighterId, ZoneId> = {
  scorch: 'sunken_highway',
  frostbite: 'whispering_pines',
  volt: 'rusted_foundry',
  ironjaw: 'quarry_overlook',
  shade: 'dead_signal_ridge',
};

export class CombatScene extends Phaser.Scene {
  private mode: CombatMode = 'rpg';
  private enemyId: EnemyFighterId = 'scorch';
  private zoneId: ZoneId = 'sunken_highway';
  private allowSelect = false;
  private showingSelect = false;
  private selectedIndex = 0;

  private system!: CombatSystem;
  private bgGraphics!: Phaser.GameObjects.Graphics;
  private fighterGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private hudGraphics!: Phaser.GameObjects.Graphics;

  private playerDrainHp = 1;
  private enemyDrainHp = 1;

  private playerNameText!: Phaser.GameObjects.Text;
  private enemyNameText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private roundLabelText!: Phaser.GameObjects.Text;
  private playerMeterText!: Phaser.GameObjects.Text;
  private enemyMeterText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private bannerText!: Phaser.GameObjects.Text;
  private subBannerText!: Phaser.GameObjects.Text;
  private finishHintText!: Phaser.GameObjects.Text;
  private controlsStripText!: Phaser.GameObjects.Text;
  private toastyContainer!: Phaser.GameObjects.Container;
  private toastyLabel!: Phaser.GameObjects.Text;

  private moveListContainer: Phaser.GameObjects.Container | null = null;
  private moveListOpen = false;
  private selectContainer: Phaser.GameObjects.Container | null = null;
  private resultContainer: Phaser.GameObjects.Container | null = null;
  private resultShown = false;

  private xrayContainer!: Phaser.GameObjects.Container;
  private xrayTimerMs = 0;
  private fatalityDimRect!: Phaser.GameObjects.Rectangle;
  private bannerTimerMs = 0;
  private sparks: SparkParticle[] = [];

  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private edgeQueue = {
    highPunch: false,
    lowPunch: false,
    highKick: false,
    lowKick: false,
    special: false,
    xray: false,
    mercy: false,
    up: false,
  };
  private unsubLocale?: () => void;

  constructor() {
    super('CombatScene');
  }

  init(data?: CombatLaunchData): void {
    this.mode = data?.mode ?? 'arena';
    this.enemyId = data?.enemyId ?? 'scorch';
    this.zoneId = data?.zoneId ?? ZONE_FOR_ENEMY[this.enemyId];
    this.allowSelect = Boolean(data?.allowSelect);
    this.selectedIndex = Math.max(0, ENEMY_LIST.indexOf(this.enemyId));
    this.showingSelect = this.mode === 'arena' && this.allowSelect;
    this.moveListOpen = false;
    this.resultShown = false;
    this.sparks = [];
    this.xrayTimerMs = 0;
    this.bannerTimerMs = 0;
    this.resetEdgeQueue();
  }

  private resetEdgeQueue(): void {
    this.edgeQueue = {
      highPunch: false,
      lowPunch: false,
      highKick: false,
      lowKick: false,
      special: false,
      xray: false,
      mercy: false,
      up: false,
    };
  }

  create(): void {
    const { width, height } = this.scale;

    this.bgGraphics = this.add.graphics().setDepth(0);
    this.fatalityDimRect = this.add
      .rectangle(width / 2, height / 2, width, height, 0x160004, 0)
      .setDepth(4);
    this.fighterGraphics = this.add.graphics().setDepth(8);
    this.fxGraphics = this.add.graphics().setDepth(12);
    this.hudGraphics = this.add.graphics().setDepth(18);

    this.buildHudTexts(width, height);
    this.buildToastyAndXray(width, height);
    this.setupInputs();

    this.unsubLocale = EventBus.on('locale:changed', () => {
      this.refreshLocalizedTexts();
      if (this.showingSelect) this.openFighterSelect();
      if (this.moveListOpen) this.rebuildMoveList();
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubLocale?.();
      this.input.keyboard?.removeAllListeners();
    });

    this.drawArenaBackdrop();

    if (this.showingSelect) {
      this.setCombatHudVisible(false);
      this.openFighterSelect();
    } else {
      this.startMatch(this.enemyId);
    }
  }

  private startMatch(enemyId: EnemyFighterId): void {
    this.showingSelect = false;
    this.enemyId = enemyId;
    this.zoneId = this.mode === 'arena' ? ZONE_FOR_ENEMY[enemyId] : this.zoneId;
    this.selectContainer?.destroy();
    this.selectContainer = null;
    this.resultContainer?.destroy();
    this.resultContainer = null;
    this.resultShown = false;
    this.sparks = [];
    this.xrayTimerMs = 0;
    this.playerDrainHp = 1;
    this.enemyDrainHp = 1;
    this.fatalityDimRect.setAlpha(0);
    this.resetEdgeQueue();

    this.system = new CombatSystem(enemyId, {
      mode: this.mode,
      toolTier: this.mode === 'rpg' ? GameState.party.getToolTier() : 1,
      permanentLosses: this.mode === 'rpg' ? GameState.permanentLosses : undefined,
      prostheticLimbs: this.mode === 'rpg' ? GameState.prostheticLimbs : [],
    });

    this.drawArenaBackdrop();
    this.setCombatHudVisible(true);
    this.refreshLocalizedTexts();
    this.drainSystemEvents();
  }

  private buildHudTexts(width: number, height: number): void {
    this.playerNameText = this.add.text(36, 18, '', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#fef08a',
      stroke: '#000000',
      strokeThickness: 4,
    }).setDepth(22);

    this.enemyNameText = this.add.text(width - 36, 18, '', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#fef08a',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(1, 0).setDepth(22);

    this.timerText = this.add.text(width / 2, 46, '99', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '42px',
      fontStyle: 'bold',
      color: '#fef08a',
      stroke: '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5).setDepth(23);

    this.roundLabelText = this.add.text(width / 2, 84, '', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#fca5a5',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(23);

    this.playerMeterText = this.add.text(38, 636, '', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#e0f2fe',
      stroke: '#000000',
      strokeThickness: 3,
    }).setDepth(22);

    this.enemyMeterText = this.add.text(width - 38, 636, '', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#fee2e2',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(1, 0).setDepth(22);

    this.comboText = this.add.text(46, 170, '', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '28px',
      fontStyle: 'bold',
      color: '#fbbf24',
      stroke: '#450a0a',
      strokeThickness: 6,
    }).setDepth(25).setVisible(false);

    this.bannerText = this.add.text(width / 2, height * 0.37, '', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '64px',
      fontStyle: 'bold',
      color: '#fef08a',
      stroke: '#7f1d1d',
      strokeThickness: 10,
      align: 'center',
    }).setOrigin(0.5).setDepth(32).setVisible(false);

    this.subBannerText = this.add.text(width / 2, height * 0.47, '', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '24px',
      fontStyle: 'bold',
      color: '#f8fafc',
      stroke: '#000000',
      strokeThickness: 6,
      align: 'center',
    }).setOrigin(0.5).setDepth(32).setVisible(false);

    this.finishHintText = this.add.text(width / 2, height * 0.56, '', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#fca5a5',
      backgroundColor: 'rgba(20,0,4,0.82)',
      padding: { x: 14, y: 6 },
    }).setOrigin(0.5).setDepth(32).setVisible(false);

    this.controlsStripText = this.add.text(width / 2, height - 22, '', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '12px',
      color: '#cbd5e1',
      backgroundColor: 'rgba(9,13,20,0.78)',
      padding: { x: 14, y: 4 },
    }).setOrigin(0.5).setDepth(24);
  }

  private buildToastyAndXray(width: number, height: number): void {
    // Classic MK "TOASTY!" cameo popup in bottom-right corner
    const card = this.add.rectangle(0, 0, 150, 74, 0x1e293b, 0.95)
      .setStrokeStyle(3, 0xfacc15, 1);
    const face = this.add.circle(-42, 0, 22, 0xf0c5a0, 1)
      .setStrokeStyle(2, 0x0f172a, 1);
    this.toastyLabel = this.add.text(18, 0, 'TOASTY!', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#facc15',
      stroke: '#713f12',
      strokeThickness: 4,
    }).setOrigin(0.5);
    this.toastyContainer = this.add
      .container(width + 180, height - 125, [card, face, this.toastyLabel])
      .setDepth(35);

    // X-Ray bone fracture overlay
    const xBg = this.add.rectangle(width / 2, height / 2, width, height, 0x020617, 0.72);
    const xg = this.add.graphics();
    xg.lineStyle(6, 0x67e8f9, 0.9);
    xg.strokeCircle(width / 2, height / 2 - 48, 48);
    // Ribcage bars
    for (let i = 0; i < 4; i += 1) {
      const ry = height / 2 + 12 + i * 22;
      xg.strokeRoundedRect(width / 2 - 64 + i * 4, ry, 128 - i * 8, 12, 6);
    }
    // Red fracture bolt
    xg.lineStyle(7, 0xef4444, 1);
    xg.beginPath();
    xg.moveTo(width / 2 - 22, height / 2 - 20);
    xg.lineTo(width / 2 + 10, height / 2 + 24);
    xg.lineTo(width / 2 - 14, height / 2 + 44);
    xg.lineTo(width / 2 + 28, height / 2 + 86);
    xg.strokePath();

    const xLabel = this.add.text(width / 2, height * 0.24, t('combat.xray'), {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '48px',
      fontStyle: 'bold',
      color: '#ef4444',
      stroke: '#fef08a',
      strokeThickness: 6,
    }).setOrigin(0.5);

    this.xrayContainer = this.add
      .container(0, 0, [xBg, xg, xLabel])
      .setDepth(34)
      .setVisible(false);
  }

  private setupInputs(): void {
    const kb = this.input.keyboard;
    if (!kb) return;
    const Codes = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {
      a: kb.addKey(Codes.A),
      d: kb.addKey(Codes.D),
      w: kb.addKey(Codes.W),
      s: kb.addKey(Codes.S),
      left: kb.addKey(Codes.LEFT),
      right: kb.addKey(Codes.RIGHT),
      up: kb.addKey(Codes.UP),
      down: kb.addKey(Codes.DOWN),
      j: kb.addKey(Codes.J),
      k: kb.addKey(Codes.K),
      u: kb.addKey(Codes.U),
      i: kb.addKey(Codes.I),
      f: kb.addKey(Codes.F),
      o: kb.addKey(Codes.O),
      h: kb.addKey(Codes.H),
      space: kb.addKey(Codes.SPACE),
      tab: kb.addKey(Codes.TAB),
      esc: kb.addKey(Codes.ESC),
      enter: kb.addKey(Codes.ENTER),
      l: kb.addKey(Codes.L),
    };

    kb.on('keydown-J', () => {
      if (!this.showingSelect && !this.moveListOpen) this.edgeQueue.highPunch = true;
    });
    kb.on('keydown-K', () => {
      if (!this.showingSelect && !this.moveListOpen) {
        this.edgeQueue.lowPunch = true;
        this.edgeQueue.mercy = true;
      }
    });
    kb.on('keydown-U', () => {
      if (!this.showingSelect && !this.moveListOpen) this.edgeQueue.highKick = true;
    });
    kb.on('keydown-I', () => {
      if (!this.showingSelect && !this.moveListOpen) this.edgeQueue.lowKick = true;
    });
    kb.on('keydown-F', () => {
      if (!this.showingSelect && !this.moveListOpen) this.edgeQueue.special = true;
    });
    kb.on('keydown-O', () => {
      if (!this.showingSelect && !this.moveListOpen) this.edgeQueue.xray = true;
    });
    kb.on('keydown-W', () => {
      if (!this.showingSelect && !this.moveListOpen) this.edgeQueue.up = true;
    });
    kb.on('keydown-UP', () => {
      if (!this.showingSelect && !this.moveListOpen) this.edgeQueue.up = true;
    });

    kb.on('keydown-A', () => {
      if (this.showingSelect) {
        this.selectedIndex = (this.selectedIndex + ENEMY_LIST.length - 1) % ENEMY_LIST.length;
        SoundManager.uiClick();
        this.openFighterSelect();
      }
    });
    kb.on('keydown-LEFT', () => {
      if (this.showingSelect) {
        this.selectedIndex = (this.selectedIndex + ENEMY_LIST.length - 1) % ENEMY_LIST.length;
        SoundManager.uiClick();
        this.openFighterSelect();
      }
    });
    kb.on('keydown-D', () => {
      if (this.showingSelect) {
        this.selectedIndex = (this.selectedIndex + 1) % ENEMY_LIST.length;
        SoundManager.uiClick();
        this.openFighterSelect();
      }
    });
    kb.on('keydown-RIGHT', () => {
      if (this.showingSelect) {
        this.selectedIndex = (this.selectedIndex + 1) % ENEMY_LIST.length;
        SoundManager.uiClick();
        this.openFighterSelect();
      }
    });

    kb.on('keydown-ENTER', () => {
      if (this.showingSelect) {
        SoundManager.uiClick();
        this.startMatch(ENEMY_LIST[this.selectedIndex]);
      } else if (this.resultShown && this.mode === 'rpg') {
        this.finishRpgCombat(false);
      }
    });

    kb.on('keydown-TAB', (ev: KeyboardEvent) => {
      ev.preventDefault();
      if (this.showingSelect || this.resultShown) return;
      SoundManager.uiClick();
      this.moveListOpen = !this.moveListOpen;
      if (this.moveListOpen) {
        this.rebuildMoveList();
      } else {
        this.moveListContainer?.destroy();
        this.moveListContainer = null;
      }
    });

    kb.on('keydown-L', () => {
      SoundManager.uiClick();
      I18nManager.toggleLocale();
    });

    kb.on('keydown-ESC', () => {
      SoundManager.uiClick();
      if (this.moveListOpen) {
        this.moveListOpen = false;
        this.moveListContainer?.destroy();
        this.moveListContainer = null;
        return;
      }
      if (this.showingSelect) {
        this.scene.start('TitleScene');
        return;
      }
      if (this.mode === 'rpg') {
        this.finishRpgCombat(!this.resultShown);
      } else {
        this.scene.start('TitleScene');
      }
    });
  }

  private setCombatHudVisible(visible: boolean): void {
    this.playerNameText.setVisible(visible);
    this.enemyNameText.setVisible(visible);
    this.timerText.setVisible(visible);
    this.roundLabelText.setVisible(visible);
    this.playerMeterText.setVisible(visible);
    this.enemyMeterText.setVisible(visible);
    this.controlsStripText.setVisible(visible);
    if (!visible) {
      this.comboText.setVisible(false);
      this.bannerText.setVisible(false);
      this.subBannerText.setVisible(false);
      this.finishHintText.setVisible(false);
      this.hudGraphics.clear();
      this.fighterGraphics.clear();
      this.fxGraphics.clear();
    }
  }

  private refreshLocalizedTexts(): void {
    if (this.system) {
      const pName = t(this.system.playerDef.nameKey).toUpperCase();
      const pTitle = t(this.system.playerDef.titleKey);
      const eName = t(this.system.enemyDef.nameKey).toUpperCase();
      const eTitle = t(this.system.enemyDef.titleKey);
      this.playerNameText.setText(`${pName}  •  ${pTitle}`);
      this.enemyNameText.setText(`${eTitle}  •  ${eName}`);
      this.roundLabelText.setText(
        this.system.roundNumber >= 3
          ? t('combat.finalRound')
          : t('combat.round', { num: this.system.roundNumber }),
      );
    }
    this.controlsStripText.setText(t('combat.ui.controlsBar'));
    this.toastyLabel.setText(t('combat.toasty'));
  }

  private openFighterSelect(): void {
    this.selectContainer?.destroy();
    const { width, height } = this.scale;
    const container = this.add.container(0, 0).setDepth(40);

    container.add(this.add.rectangle(width / 2, height / 2, width, height, 0x060a10, 0.86));
    container.add(
      this.add.text(width / 2, 76, t('combat.select.title'), {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '42px',
        fontStyle: 'bold',
        color: '#facc15',
        stroke: '#7f1d1d',
        strokeThickness: 8,
      }).setOrigin(0.5),
    );
    container.add(
      this.add.text(width / 2, 126, t('combat.select.subtitle'), {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '16px',
        color: '#cbd5e1',
      }).setOrigin(0.5),
    );

    const cardW = 200;
    const gap = 18;
    const startX = width / 2 - ((ENEMY_LIST.length - 1) * (cardW + gap)) / 2;

    ENEMY_LIST.forEach((id, idx) => {
      const def = getFighterDef(id);
      const cx = startX + idx * (cardW + gap);
      const cy = height / 2 - 12;
      const isSelected = idx === this.selectedIndex;

      const card = this.add
        .rectangle(cx, cy, cardW, 278, isSelected ? 0x2a1016 : 0x0f1722, 0.96)
        .setStrokeStyle(isSelected ? 4 : 2, isSelected ? 0xfacc15 : 0x334155, 1)
        .setInteractive({ useHandCursor: true });

      card.on('pointerdown', () => {
        SoundManager.uiClick();
        if (this.selectedIndex === idx) {
          this.startMatch(id);
        } else {
          this.selectedIndex = idx;
          this.openFighterSelect();
        }
      });

      const avatar = this.add.image(cx, cy - 68, def.spriteKey).setScale(2.1);
      const name = this.add.text(cx, cy + 4, t(def.nameKey).toUpperCase(), {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: isSelected ? '#fef08a' : '#f1f5f9',
      }).setOrigin(0.5);
      const title = this.add.text(cx, cy + 30, t(def.titleKey), {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '12px',
        color: def.colors.accent,
      }).setOrigin(0.5);
      const stars = '★'.repeat(def.difficulty) + '☆'.repeat(5 - def.difficulty);
      const diffTxt = this.add.text(cx, cy + 56, stars, {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '16px',
        color: '#facc15',
      }).setOrigin(0.5);
      const quote = this.add.text(cx, cy + 96, t(def.quoteKey), {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '11px',
        color: '#94a3b8',
        align: 'center',
        wordWrap: { width: cardW - 22 },
      }).setOrigin(0.5);

      container.add([card, avatar, name, title, diffTxt, quote]);
    });

    // Fight & Back buttons
    const fightBtn = this.add
      .rectangle(width / 2 - 115, height - 118, 210, 52, 0xdc2626)
      .setStrokeStyle(2, 0xfacc15, 1)
      .setInteractive({ useHandCursor: true });
    const fightTxt = this.add.text(width / 2 - 115, height - 118, t('combat.select.fightBtn'), {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#fef08a',
    }).setOrigin(0.5);
    fightBtn.on('pointerdown', () => {
      SoundManager.uiClick();
      this.startMatch(ENEMY_LIST[this.selectedIndex]);
    });

    const backBtn = this.add
      .rectangle(width / 2 + 125, height - 118, 190, 52, 0x1e293b)
      .setStrokeStyle(2, 0x64748b, 1)
      .setInteractive({ useHandCursor: true });
    const backTxt = this.add.text(width / 2 + 125, height - 118, t('combat.select.backBtn'), {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '17px',
      fontStyle: 'bold',
      color: '#e2e8f0',
    }).setOrigin(0.5);
    backBtn.on('pointerdown', () => {
      SoundManager.uiClick();
      this.scene.start('TitleScene');
    });

    container.add([fightBtn, fightTxt, backBtn, backTxt]);
    container.add(
      this.add.text(width / 2, height - 54, t('combat.select.hint'), {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '13px',
        color: '#94a3b8',
      }).setOrigin(0.5),
    );

    this.selectContainer = container;
  }

  private rebuildMoveList(): void {
    this.moveListContainer?.destroy();
    const { width, height } = this.scale;
    const c = this.add.container(0, 0).setDepth(42);
    c.add(this.add.rectangle(width / 2, height / 2, width, height, 0x05090e, 0.78));
    c.add(
      this.add.rectangle(width / 2, height / 2, 640, 460, 0x0f1722, 0.98)
        .setStrokeStyle(2, 0xfacc15, 0.9),
    );
    c.add(
      this.add.text(width / 2, height / 2 - 196, t('combat.movelist.title'), {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#fef08a',
      }).setOrigin(0.5),
    );

    const lines = [
      t('combat.movelist.move'),
      t('combat.movelist.jumpCrouch'),
      t('combat.movelist.block'),
      t('combat.movelist.punches'),
      t('combat.movelist.uppercut'),
      t('combat.movelist.kicks'),
      t('combat.movelist.sweep'),
      t('combat.movelist.special'),
      t('combat.movelist.motions'),
      t('combat.movelist.xray'),
      t('combat.movelist.fatality'),
      t('combat.movelist.combos'),
    ];
    c.add(
      this.add.text(width / 2 - 280, height / 2 - 148, lines.join('\n'), {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '16px',
        color: '#e2e8f0',
        lineSpacing: 10,
      }),
    );
    c.add(
      this.add.text(width / 2, height / 2 + 196, t('combat.movelist.closeHint'), {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '13px',
        color: '#94a3b8',
      }).setOrigin(0.5),
    );
    this.moveListContainer = c;
  }

  private drawArenaBackdrop(): void {
    const g = this.bgGraphics;
    const w = this.scale.width;
    const h = this.scale.height;
    g.clear();

    if (this.zoneId === 'rusted_foundry') {
      g.fillGradientStyle(0x1a0905, 0x1a0905, 0x451a03, 0x2a0a04, 1);
      g.fillRect(0, 0, w, h);
      // Molten forge glow behind floor
      g.fillStyle(0xf97316, 0.22);
      g.fillEllipse(w / 2, ARENA_FLOOR_Y - 10, 960, 220);
      // Industrial pillars & hanging chains
      g.fillStyle(0x1f1410, 0.9);
      for (const px of [180, 480, 800, 1100]) {
        g.fillRect(px - 28, 0, 56, ARENA_FLOOR_Y);
      }
      g.lineStyle(5, 0x4b5563, 0.7);
      for (const cx of [310, 640, 970]) {
        g.beginPath();
        g.moveTo(cx, 0);
        g.lineTo(cx, 290);
        g.strokePath();
      }
    } else if (this.zoneId === 'whispering_pines') {
      g.fillGradientStyle(0x06131c, 0x06131c, 0x12322d, 0x0c1e24, 1);
      g.fillRect(0, 0, w, h);
      g.fillStyle(0xe2e8f0, 0.14);
      g.fillCircle(960, 150, 72);
      g.fillStyle(0x0b1f1b, 0.95);
      for (let x = 20; x < w; x += 88) {
        g.fillTriangle(x, ARENA_FLOOR_Y, x + 52, 230 + (x % 3) * 45, x + 104, ARENA_FLOOR_Y);
      }
    } else if (this.zoneId === 'dead_signal_ridge') {
      g.fillGradientStyle(0x0f0721, 0x0f0721, 0x2e1065, 0x1e1b4b, 1);
      g.fillRect(0, 0, w, h);
      // Distant relay tower silhouette
      g.lineStyle(6, 0x090414, 0.9);
      g.beginPath();
      g.moveTo(w / 2 - 70, ARENA_FLOOR_Y);
      g.lineTo(w / 2, 110);
      g.lineTo(w / 2 + 70, ARENA_FLOOR_Y);
      g.strokePath();
      g.fillStyle(0xa855f7, 0.35);
      g.fillCircle(w / 2, 110, 16);
    } else if (this.zoneId === 'sunken_highway') {
      g.fillGradientStyle(0x1f1120, 0x1f1120, 0x5c2d1f, 0x2b1d2e, 1);
      g.fillRect(0, 0, w, h);
      g.fillStyle(0xf59e0b, 0.18);
      g.fillCircle(640, 340, 160);
      // Broken overpass piers
      g.fillStyle(0x22222b, 0.92);
      g.fillRect(150, 220, 80, ARENA_FLOOR_Y - 220);
      g.fillRect(1040, 220, 80, ARENA_FLOOR_Y - 220);
      g.fillRect(0, 200, w, 34);
    } else {
      g.fillGradientStyle(0x14171c, 0x14171c, 0x2d323b, 0x181c22, 1);
      g.fillRect(0, 0, w, h);
      g.fillStyle(0x94a3b8, 0.1);
      g.fillEllipse(w / 2, 180, 720, 240);
    }

    // Arena fighting pit floor
    g.fillStyle(0x181d26, 1);
    g.fillRect(0, ARENA_FLOOR_Y, w, h - ARENA_FLOOR_Y);
    g.fillStyle(0x262f3c, 1);
    g.fillRect(0, ARENA_FLOOR_Y, w, 16);
    g.lineStyle(3, 0xfacc15, 0.35);
    g.beginPath();
    g.moveTo(0, ARENA_FLOOR_Y + 2);
    g.lineTo(w, ARENA_FLOOR_Y + 2);
    g.strokePath();

    // Subtle stone perspective grid lines on floor
    g.lineStyle(2, 0x0f172a, 0.7);
    for (let x = -200; x <= w + 200; x += 120) {
      g.beginPath();
      g.moveTo(x, ARENA_FLOOR_Y + 16);
      g.lineTo(w / 2 + (x - w / 2) * 1.45, h);
      g.strokePath();
    }
  }

  update(_time: number, delta: number): void {
    if (this.showingSelect || !this.system) return;

    const dtMs = Math.min(50, delta);

    if (this.xrayTimerMs > 0) {
      this.xrayTimerMs = Math.max(0, this.xrayTimerMs - dtMs);
      if (this.xrayTimerMs <= 0) {
        this.xrayContainer.setVisible(false);
      }
    }

    if (this.bannerTimerMs > 0) {
      this.bannerTimerMs = Math.max(0, this.bannerTimerMs - dtMs);
      if (this.bannerTimerMs <= 0 && this.system.phase !== 'finish_him' && this.system.phase !== 'fatality_anim') {
        this.bannerText.setVisible(false);
        this.subBannerText.setVisible(false);
      }
    }

    if (!this.moveListOpen) {
      const input = this.samplePlayerInput();
      this.system.step(dtMs, input);
      this.drainSystemEvents();
    }

    this.updateSparks(dtMs);
    this.renderFrame(dtMs);
  }

  private samplePlayerInput(): CombatInput {
    const inp = emptyCombatInput();
    inp.left = this.keys.a.isDown || this.keys.left.isDown;
    inp.right = this.keys.d.isDown || this.keys.right.isDown;
    inp.down = this.keys.s.isDown || this.keys.down.isDown;
    inp.block = this.keys.space.isDown || this.keys.h.isDown;
    inp.up = this.edgeQueue.up;
    inp.highPunch = this.edgeQueue.highPunch;
    inp.lowPunch = this.edgeQueue.lowPunch;
    inp.highKick = this.edgeQueue.highKick;
    inp.lowKick = this.edgeQueue.lowKick;
    inp.special = this.edgeQueue.special;
    inp.xray = this.edgeQueue.xray;
    inp.mercy = this.edgeQueue.mercy;
    this.resetEdgeQueue();
    return inp;
  }

  private drainSystemEvents(): void {
    const events: CombatEvent[] = this.system.consumeEvents();
    for (const ev of events) {
      switch (ev.type) {
        case 'round_start':
          this.roundLabelText.setText(
            ev.round >= 3 ? t('combat.finalRound') : t('combat.round', { num: ev.round }),
          );
          this.showBanner(
            ev.round >= 3 ? t('combat.finalRound') : t('combat.round', { num: ev.round }),
            t('combat.ready'),
            '#fef08a',
            1150,
          );
          SoundManager.combatGong();
          break;
        case 'fight_start':
          this.showBanner(t('combat.fight'), '', '#ef4444', 820);
          SoundManager.combatGong();
          break;
        case 'hit':
          this.spawnSparks(
            ev.x,
            ev.y,
            ev.isFreeze ? 0x67e8f9 : 0xdc2626,
            ev.moveId === 'uppercut' || ev.moveId === 'xray' ? 22 : 12,
          );
          this.cameras.main.shake(
            ev.moveId === 'uppercut' || ev.moveId === 'xray' ? 200 : 85,
            ev.moveId === 'uppercut' || ev.moveId === 'xray' ? 0.011 : 0.004,
          );
          if (ev.isPull) SoundManager.combatChain();
          else if (ev.isFreeze) SoundManager.combatFreeze();
          else if (ev.moveId === 'uppercut') SoundManager.combatUppercut();
          else if (ev.moveId === 'high_kick' || ev.moveId === 'low_kick' || ev.moveId === 'sweep' || ev.moveId === 'jump_kick') SoundManager.combatKick();
          else SoundManager.combatPunch(ev.moveId === 'special_dash' || ev.moveId === 'special_shadow');
          break;
        case 'block':
          this.spawnSparks(ev.x, ev.y, 0x38bdf8, 8);
          SoundManager.combatBlock();
          break;
        case 'projectile':
          if (ev.kind === 'spear') SoundManager.combatChain();
          else if (ev.kind === 'cryo') SoundManager.combatFreeze();
          else SoundManager.combatProjectile();
          break;
        case 'xray':
          this.xrayTimerMs = 420;
          this.xrayContainer.setVisible(true);
          this.cameras.main.flash(180, 220, 40, 40);
          this.cameras.main.shake(320, 0.016);
          SoundManager.combatXray();
          break;
        case 'toasty':
          this.triggerToasty();
          break;
        case 'flawless':
          this.showBanner(t('combat.flawless'), '', '#facc15', 1400);
          break;
        case 'ko':
          this.showBanner(t('combat.ko'), '', '#ef4444', 1200);
          SoundManager.combatGong();
          break;
        case 'time_over':
          this.showBanner(t('combat.timeOver'), '', '#facc15', 1400);
          break;
        case 'finish_him':
          this.fatalityDimRect.setAlpha(0.55);
          this.showBanner(t('combat.finishHim'), '', '#ef4444', 6500);
          this.finishHintText.setText(t('combat.ui.finishHint')).setVisible(true);
          SoundManager.combatFinishHim();
          break;
        case 'fatality':
          this.finishHintText.setVisible(false);
          this.fatalityDimRect.setAlpha(0.8);
          this.showBanner(t('combat.fatality'), t(this.system.playerDef.nameKey).toUpperCase(), '#dc2626', 2500);
          this.cameras.main.flash(320, 200, 0, 20);
          this.cameras.main.shake(450, 0.018);
          this.spawnSparks(this.system.enemy.x, this.system.enemy.y - 96, 0xdc2626, 46);
          SoundManager.combatFatality();
          break;
        case 'mercy':
          this.finishHintText.setVisible(false);
          this.showBanner(t('combat.mercy'), '', '#5eead4', 1600);
          SoundManager.rescue();
          break;
        case 'match_over':
          this.finishHintText.setVisible(false);
          if (!this.resultShown) {
            this.resultShown = true;
            this.openResultOverlay(this.system.buildResult(false));
          }
          break;
      }
    }
  }

  private showBanner(title: string, subtitle: string, color: string, durationMs: number): void {
    this.bannerText.setText(title).setColor(color).setVisible(true).setScale(1.35);
    this.tweens.add({
      targets: this.bannerText,
      scale: 1,
      duration: 210,
      ease: 'Back.easeOut',
    });
    if (subtitle) {
      this.subBannerText.setText(subtitle).setVisible(true);
    } else {
      this.subBannerText.setVisible(false);
    }
    this.bannerTimerMs = durationMs;
  }

  private triggerToasty(): void {
    const { width } = this.scale;
    SoundManager.combatToasty();
    this.tweens.killTweensOf(this.toastyContainer);
    this.toastyContainer.x = width + 180;
    this.tweens.add({
      targets: this.toastyContainer,
      x: width - 92,
      duration: 180,
      ease: 'Back.easeOut',
      hold: 750,
      yoyo: true,
    });
  }

  private spawnSparks(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 340;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        size: 3 + Math.random() * 5,
        color,
      });
    }
  }

  private updateSparks(dtMs: number): void {
    const dt = dtMs / 1000;
    for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
      const s = this.sparks[i];
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 680 * dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
  }

  private renderFrame(dtMs: number): void {
    const sys = this.system;
    const fg = this.fighterGraphics;
    const fx = this.fxGraphics;
    const hg = this.hudGraphics;

    fg.clear();
    fx.clear();
    hg.clear();

    // Draw fighters
    drawFighter(
      fg,
      sys.player,
      sys.playerDef,
      sys.matchTimeMs,
      this.mode === 'rpg' ? GameState.permanentLosses : undefined,
      this.mode === 'rpg' ? GameState.prostheticLimbs : [],
    );
    drawFighter(fg, sys.enemy, sys.enemyDef, sys.matchTimeMs);

    // Draw projectiles (including Scorpion Spear chain back to attacker!)
    for (const p of sys.projectiles) {
      this.drawProjectile(fx, p);
    }

    // Draw sparks
    for (const s of this.sparks) {
      const alpha = Math.max(0, s.life / s.maxLife);
      fx.fillStyle(s.color, alpha);
      fx.fillCircle(s.x, s.y, s.size * alpha);
    }

    // Smooth delayed damage drain bars (classic fighting game feel)
    const pRatio = Math.max(0, sys.player.hp / sys.player.maxHp);
    const eRatio = Math.max(0, sys.enemy.hp / sys.enemy.maxHp);
    this.playerDrainHp = pRatio < this.playerDrainHp
      ? Math.max(pRatio, this.playerDrainHp - dtMs * 0.00045)
      : pRatio;
    this.enemyDrainHp = eRatio < this.enemyDrainHp
      ? Math.max(eRatio, this.enemyDrainHp - dtMs * 0.00045)
      : eRatio;

    // Top-left Alex Health Bar (410x26)
    const barW = 420;
    const barH = 26;
    const barY = 48;
    hg.fillStyle(0x090c12, 0.92);
    hg.lineStyle(3, 0xfacc15, 0.95);
    hg.fillRect(36, barY, barW, barH);
    hg.fillStyle(0xdc2626, 0.85);
    hg.fillRect(36, barY, barW * this.playerDrainHp, barH);
    hg.fillStyle(pRatio < 0.25 ? 0xf97316 : 0x22c55e, 1);
    hg.fillRect(36, barY, barW * pRatio, barH);
    hg.strokeRect(36, barY, barW, barH);

    // Top-right Enemy Health Bar (drains inward)
    const eBarX = ARENA_WIDTH - 36 - barW;
    hg.fillStyle(0x090c12, 0.92);
    hg.fillRect(eBarX, barY, barW, barH);
    const eDrainW = barW * this.enemyDrainHp;
    hg.fillStyle(0xfacc15, 0.85);
    hg.fillRect(eBarX + (barW - eDrainW), barY, eDrainW, barH);
    const eFillW = barW * eRatio;
    hg.fillStyle(0xef4444, 1);
    hg.fillRect(eBarX + (barW - eFillW), barY, eFillW, barH);
    hg.strokeRect(eBarX, barY, barW, barH);

    // Round Win Medallions
    for (let i = 0; i < 2; i += 1) {
      hg.fillStyle(i < sys.player.roundsWon ? 0xfacc15 : 0x1e293b, 1);
      hg.lineStyle(2, 0xfef08a, 0.8);
      hg.fillCircle(50 + i * 28, 96, 9);
      hg.strokeCircle(50 + i * 28, 96, 9);

      hg.fillStyle(i < sys.enemy.roundsWon ? 0xfacc15 : 0x1e293b, 1);
      hg.fillCircle(ARENA_WIDTH - 50 - i * 28, 96, 9);
      hg.strokeCircle(ARENA_WIDTH - 50 - i * 28, 96, 9);
    }

    // Center timer box
    hg.fillStyle(0x1f090d, 0.95);
    hg.lineStyle(3, 0xfacc15, 1);
    hg.fillRoundedRect(ARENA_WIDTH / 2 - 42, 16, 84, 58, 10);
    hg.strokeRoundedRect(ARENA_WIDTH / 2 - 42, 16, 84, 58, 10);
    this.timerText.setText(String(Math.ceil(sys.roundTimeSec)).padStart(2, '0'));

    // Bottom Kombat Meters (0-100%)
    const mW = 300;
    const mH = 18;
    const mY = 656;
    const pMeter = sys.player.meter / MAX_METER;
    const eMeter = sys.enemy.meter / MAX_METER;
    const pReady = sys.player.meter >= MAX_METER;

    hg.fillStyle(0x090c12, 0.9);
    hg.lineStyle(2, pReady ? 0xfef08a : 0x38bdf8, 1);
    hg.fillRect(36, mY, mW, mH);
    hg.fillStyle(pReady ? 0xfacc15 : 0x38bdf8, 1);
    hg.fillRect(36, mY, mW * pMeter, mH);
    hg.strokeRect(36, mY, mW, mH);

    hg.lineStyle(2, eMeter >= 1 ? 0xfef08a : 0xf87171, 1);
    hg.fillRect(ARENA_WIDTH - 36 - mW, mY, mW, mH);
    hg.fillStyle(eMeter >= 1 ? 0xfacc15 : 0xef4444, 1);
    hg.fillRect(ARENA_WIDTH - 36 - mW * eMeter, mY, mW * eMeter, mH);
    hg.strokeRect(ARENA_WIDTH - 36 - mW, mY, mW, mH);

    this.playerMeterText.setText(
      pReady
        ? t('combat.ui.xrayReady')
        : t('combat.ui.meterLabel', { pct: Math.round(sys.player.meter) }),
    );
    this.enemyMeterText.setText(
      t('combat.ui.meterLabel', { pct: Math.round(sys.enemy.meter) }),
    );

    // Live Combo Callout
    if (sys.player.comboCount >= 2) {
      this.comboText
        .setOrigin(0, 0.5)
        .setPosition(44, 168)
        .setText(
          t('combat.combo', {
            hits: sys.player.comboCount,
            dmg: sys.player.comboDamage,
          }),
        )
        .setVisible(true);
    } else if (sys.enemy.comboCount >= 2) {
      this.comboText
        .setOrigin(1, 0.5)
        .setPosition(ARENA_WIDTH - 44, 168)
        .setText(
          t('combat.combo', {
            hits: sys.enemy.comboCount,
            dmg: sys.enemy.comboDamage,
          }),
        )
        .setVisible(true);
    } else {
      this.comboText.setVisible(false);
    }
  }

  private drawProjectile(g: Phaser.GameObjects.Graphics, p: CombatProjectile): void {
    const color = parseInt(p.color.replace('#', ''), 16);
    if (p.kind === 'spear') {
      // Metallic chain line connecting spear back to attacker
      g.lineStyle(5, 0x94a3b8, 0.95);
      g.beginPath();
      g.moveTo(p.originX, p.originY);
      g.lineTo(p.x, p.y);
      g.strokePath();
      g.fillStyle(0xfef08a, 1);
      g.fillTriangle(
        p.x + p.facing * 22,
        p.y,
        p.x - p.facing * 8,
        p.y - 10,
        p.x - p.facing * 8,
        p.y + 10,
      );
    } else if (p.kind === 'cryo') {
      g.fillStyle(0x67e8f9, 0.92);
      g.lineStyle(2, 0xe0f2fe, 1);
      g.fillCircle(p.x, p.y, 18);
      g.strokeCircle(p.x, p.y, 20);
    } else if (p.kind === 'bolt') {
      g.lineStyle(6, 0x67e8f9, 1);
      g.beginPath();
      g.moveTo(p.x - p.facing * 36, p.y - 8);
      g.lineTo(p.x - p.facing * 12, p.y + 10);
      g.lineTo(p.x + p.facing * 14, p.y - 6);
      g.lineTo(p.x + p.facing * 36, p.y + 4);
      g.strokePath();
    } else {
      g.fillStyle(color, 0.95);
      g.fillCircle(p.x, p.y, 16);
      g.fillStyle(0xffffff, 0.7);
      g.fillCircle(p.x + p.facing * 5, p.y - 3, 6);
    }
  }

  private openResultOverlay(result: CombatResult): void {
    this.resultContainer?.destroy();
    const { width, height } = this.scale;
    const c = this.add.container(0, 0).setDepth(45);

    c.add(this.add.rectangle(width / 2, height / 2, width, height, 0x05070b, 0.72));
    c.add(
      this.add.rectangle(width / 2, height / 2, 620, 420, 0x111827, 0.97)
        .setStrokeStyle(3, result.won ? 0xfacc15 : 0xef4444, 1),
    );

    const winnerName = result.won
      ? t(this.system.playerDef.nameKey).toUpperCase()
      : t(this.system.enemyDef.nameKey).toUpperCase();

    c.add(
      this.add.text(width / 2, height / 2 - 150, t('combat.wins', { name: winnerName }), {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '36px',
        fontStyle: 'bold',
        color: result.won ? '#fef08a' : '#f87171',
        stroke: '#000000',
        strokeThickness: 6,
      }).setOrigin(0.5),
    );

    const badgeLines: string[] = [];
    if (result.performedFatality) badgeLines.push(`☠ ${t('combat.fatality')}`);
    if (result.performedMercy) badgeLines.push(`✦ ${t('combat.mercy')}`);
    if (result.flawlessVictory) badgeLines.push(`★ ${t('combat.flawless')}`);

    const statsLines = [
      t('combat.result.rounds', { p: result.playerRounds, e: result.enemyRounds }),
      t('combat.result.maxCombo', { hits: result.maxCombo }),
    ];
    if (this.mode === 'rpg' && result.won) {
      statsLines.push(t('combat.result.credits', { amount: result.rewardCredits }));
      if (result.rewardLoot.length > 0) {
        const names = result.rewardLoot
          .map((l) => {
            const def = getItemDef(l.itemId);
            return `${def ? t(def.nameKey) : l.itemId} x${l.quantity}`;
          })
          .join(', ');
        statsLines.push(t('combat.result.loot', { items: names }));
      }
    }
    if (this.mode === 'rpg' && result.injuriesSustained.length > 0) {
      const injNames = result.injuriesSustained.map((i) => t(`injury.${i}`)).join(', ');
      statsLines.push(t('combat.result.injuries', { list: injNames }));
    }

    if (badgeLines.length > 0) {
      c.add(
        this.add.text(width / 2, height / 2 - 98, badgeLines.join('   •   '), {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#facc15',
        }).setOrigin(0.5),
      );
    }

    c.add(
      this.add.text(width / 2, height / 2 - 14, statsLines.join('\n'), {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '17px',
        color: '#e2e8f0',
        align: 'center',
        lineSpacing: 10,
      }).setOrigin(0.5),
    );

    if (this.mode === 'rpg') {
      const btn = this.add
        .rectangle(width / 2, height / 2 + 132, 310, 52, 0x22c55e)
        .setStrokeStyle(2, 0xfef08a, 1)
        .setInteractive({ useHandCursor: true });
      const txt = this.add.text(width / 2, height / 2 + 132, t('combat.result.returnBtn'), {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#052e16',
      }).setOrigin(0.5);
      btn.on('pointerdown', () => this.finishRpgCombat(false));
      c.add([btn, txt]);
    } else {
      const btns: Array<{ x: number; label: string; color: number; action: () => void }> = [
        {
          x: width / 2 - 190,
          label: t('combat.result.rematchBtn'),
          color: 0xdc2626,
          action: () => this.startMatch(this.enemyId),
        },
        {
          x: width / 2,
          label: t('combat.result.nextBtn'),
          color: 0x0284c7,
          action: () => {
            const nextIdx = (ENEMY_LIST.indexOf(this.enemyId) + 1) % ENEMY_LIST.length;
            this.selectedIndex = nextIdx;
            this.startMatch(ENEMY_LIST[nextIdx]);
          },
        },
        {
          x: width / 2 + 190,
          label: t('combat.result.selectBtn'),
          color: 0x334155,
          action: () => {
            this.resultContainer?.destroy();
            this.resultContainer = null;
            this.resultShown = false;
            this.showingSelect = true;
            this.setCombatHudVisible(false);
            this.openFighterSelect();
          },
        },
      ];

      for (const b of btns) {
        const rect = this.add
          .rectangle(b.x, height / 2 + 116, 174, 46, b.color)
          .setStrokeStyle(2, 0xfacc15, 0.85)
          .setInteractive({ useHandCursor: true });
        const lbl = this.add.text(b.x, height / 2 + 116, b.label, {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#fef08a',
        }).setOrigin(0.5);
        rect.on('pointerdown', () => {
          SoundManager.uiClick();
          b.action();
        });
        c.add([rect, lbl]);
      }

      const menuBtn = this.add
        .rectangle(width / 2, height / 2 + 174, 210, 38, 0x1e293b)
        .setStrokeStyle(1.5, 0x64748b, 1)
        .setInteractive({ useHandCursor: true });
      const menuLbl = this.add.text(width / 2, height / 2 + 174, t('combat.result.menuBtn'), {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#e2e8f0',
      }).setOrigin(0.5);
      menuBtn.on('pointerdown', () => {
        SoundManager.uiClick();
        this.scene.start('TitleScene');
      });
      c.add([menuBtn, menuLbl]);
    }

    this.resultContainer = c;
  }

  private finishRpgCombat(fled: boolean): void {
    const result = this.system.buildResult(fled);
    this.scene.stop('CombatScene');
    EventBus.emit('combat:complete', result);
  }
}
