import Phaser from 'phaser';
import { EventBus } from '../core/EventBus';
import { GameState } from '../core/GameState';
import { SoundManager } from '../core/SoundManager';
import type { MedicalTool, WoundRegion, WoundState } from '../core/types';
import { getAllergenDef } from '../data/allergies';
import { I18nManager, t } from '../i18n/I18nManager';
import {
  DoctorMinigameSystem,
  REQUIRED_STITCH_NODES,
} from '../systems/DoctorMinigameSystem';

const TOOL_ORDER: MedicalTool[] = [
  'forceps',
  'antiseptic',
  'suture',
  'bandage',
  'eyedrops',
  'dental_drill',
  'cold_compress',
];

const TOOL_COLORS: Record<MedicalTool, number> = {
  forceps: 0xb8c8d8,
  antiseptic: 0x57d6be,
  suture: 0x6aa9f5,
  bandage: 0xf0f4f8,
  eyedrops: 0x4fd2ff,
  dental_drill: 0xf2c94c,
  cold_compress: 0x8be2ff,
};

interface WoundVisual {
  wound: WoundState;
  container: Phaser.GameObjects.Container;
  hitRing: Phaser.GameObjects.Arc;
  progressGraphics: Phaser.GameObjects.Graphics;
  coreSprite: Phaser.GameObjects.Graphics;
  stitchCircles: Phaser.GameObjects.Arc[];
  stitchLines: Phaser.GameObjects.Graphics;
  stepLabel: Phaser.GameObjects.Text;
}

export class DoctorMinigameScene extends Phaser.Scene {
  private system!: DoctorMinigameSystem;
  private viewMode: WoundRegion = 'body';
  private bodyViewContainer!: Phaser.GameObjects.Container;
  private faceViewContainer!: Phaser.GameObjects.Container;
  private bodyLossGraphics!: Phaser.GameObjects.Graphics;
  private faceLossGraphics!: Phaser.GameObjects.Graphics;
  private woundVisuals: WoundVisual[] = [];
  private trayButtons = new Map<
    MedicalTool,
    { bg: Phaser.GameObjects.Rectangle; text: Phaser.GameObjects.Text }
  >();

  private ecgGraphics!: Phaser.GameObjects.Graphics;
  private ecgBpmText!: Phaser.GameObjects.Text;
  private ecgTime = 0;
  private ecgSpikeTimer = 0;

  private stabilityFill!: Phaser.GameObjects.Rectangle;
  private stabilityText!: Phaser.GameObjects.Text;
  private zeroTolText!: Phaser.GameObjects.Text;
  private clipboardText!: Phaser.GameObjects.Text;
  private allergyBoxText!: Phaser.GameObjects.Text;
  private allergyBoxTitle!: Phaser.GameObjects.Text;
  private headerTitle!: Phaser.GameObjects.Text;
  private patientLabel!: Phaser.GameObjects.Text;
  private trayTitle!: Phaser.GameObjects.Text;
  private feedbackText!: Phaser.GameObjects.Text;
  private langBtnText!: Phaser.GameObjects.Text;
  private abortBtnText!: Phaser.GameObjects.Text;
  private cursorBadge!: Phaser.GameObjects.Text;
  private faceHintText!: Phaser.GameObjects.Text;
  private faceHitZone!: Phaser.GameObjects.Arc;
  private backBtnText!: Phaser.GameObjects.Text;
  private viewSwitchBadge!: Phaser.GameObjects.Text;

  private activeHoldWound: WoundVisual | null = null;
  private finished = false;
  private resultContainer: Phaser.GameObjects.Container | null = null;
  private unsubLocale?: () => void;

  constructor() {
    super('DoctorMinigameScene');
  }

  create(): void {
    this.woundVisuals = [];
    this.trayButtons.clear();
    this.activeHoldWound = null;
    this.finished = false;
    this.resultContainer = null;
    this.ecgTime = 0;
    this.ecgSpikeTimer = 0;
    this.viewMode = 'body';

    this.system = new DoctorMinigameSystem(
      GameState.injuries,
      GameState.hp,
      GameState.maxHp,
      Math.random,
      GameState.permanentLosses,
    );

    const { width, height } = this.scale;

    // Clinic room background (top-down doctor POV)
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0d1a22, 0x0d1a22, 0x132733, 0x0b151c, 1);
    bg.fillRect(0, 0, width, height);

    bg.fillStyle(0x88e6d8, 0.06);
    bg.fillCircle(width / 2, height / 2 + 12, 290);
    bg.fillStyle(0x88e6d8, 0.05);
    bg.fillCircle(width / 2, height / 2 + 12, 195);

    this.buildHeaderBar(width);
    this.buildBodyView(width, height);
    this.buildFaceView(width);
    this.buildClipboardPanel();
    this.buildEcgAndAllergyPanel(width);
    this.buildSurgicalTray(width, height);
    this.buildWounds();
    this.buildFeedbackAndCursor();

    this.setupInputs();
    this.applyViewMode('body', false);
    this.drawPermanentLossOverlays();
    this.refreshAllTexts();
    this.refreshTrayHighlight();

    this.unsubLocale = EventBus.on('locale:changed', () => {
      this.refreshAllTexts();
      this.refreshWoundVisuals();
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubLocale?.();
    });
  }

  private buildHeaderBar(width: number): void {
    this.add
      .rectangle(width / 2, 34, width, 68, 0x09131a, 0.96)
      .setStrokeStyle(1, 0x315061, 0.8);

    this.headerTitle = this.add.text(24, 15, '', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#57d6be',
    });

    this.patientLabel = this.add.text(24, 40, '', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '12px',
      color: '#a9c2d1',
    });

    // Stability bar in center top
    this.stabilityText = this.add
      .text(width / 2 - 42, 16, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#dce9f2',
      })
      .setOrigin(0.5);

    this.zeroTolText = this.add
      .text(width / 2 + 86, 16, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#ff8a8a',
      })
      .setOrigin(0.5);

    this.add.rectangle(width / 2, 42, 260, 14, 0x1a2a36).setStrokeStyle(1, 0x45677a, 0.8);
    this.stabilityFill = this.add
      .rectangle(width / 2 - 128, 42, 256, 10, 0x58cf85)
      .setOrigin(0, 0.5);

    // Language toggle button
    const langBtn = this.add
      .rectangle(width - 190, 34, 96, 34, 0x152532)
      .setStrokeStyle(1.5, 0x57d6be, 0.7)
      .setInteractive({ useHandCursor: true });
    this.langBtnText = this.add
      .text(width - 190, 34, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#57d6be',
      })
      .setOrigin(0.5);
    langBtn.on('pointerdown', () => {
      SoundManager.uiClick();
      I18nManager.toggleLocale();
    });

    // Abort button
    const abortBtn = this.add
      .rectangle(width - 80, 34, 100, 34, 0x381c22)
      .setStrokeStyle(1.5, 0xea6161, 0.7)
      .setInteractive({ useHandCursor: true });
    this.abortBtnText = this.add
      .text(width - 80, 34, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffb4b4',
      })
      .setOrigin(0.5);
    abortBtn.on('pointerdown', () => {
      if (!this.finished) {
        this.finishSession(true);
      }
    });
  }

  private buildBodyView(width: number, height: number): void {
    this.bodyViewContainer = this.add.container(0, 0);
    const bodyImg = this.add.image(width / 2, height / 2 + 24, 'patient_body').setScale(1.06);

    // Clickable head/face zoom-in hotspot aligned to patient_body head at (640, 208)
    this.faceHitZone = this.add
      .circle(width / 2, 208, 48, 0x57d6be, 0.14)
      .setStrokeStyle(2.5, 0x57d6be, 0.9)
      .setInteractive({ useHandCursor: true });

    this.tweens.add({
      targets: this.faceHitZone,
      scale: 1.09,
      alpha: 0.75,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.faceHitZone.on('pointerdown', () => {
      if (this.finished) return;
      SoundManager.uiClick();
      this.applyViewMode('face', true);
    });

    this.faceHintText = this.add
      .text(width / 2, 146, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#071916',
        backgroundColor: '#57d6be',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5);

    this.bodyLossGraphics = this.add.graphics();
    this.bodyViewContainer.add([bodyImg, this.bodyLossGraphics, this.faceHitZone, this.faceHintText]);
  }

  private buildFaceView(width: number): void {
    this.faceViewContainer = this.add.container(0, 0);
    // Centered close-up face image (460x440 at 640,355 -> TL 410,135)
    const faceImg = this.add.image(width / 2, 355, 'patient_face_closeup');

    const backBg = this.add
      .rectangle(width / 2, 108, 178, 34, 0x152836)
      .setStrokeStyle(1.5, 0x57d6be, 0.85)
      .setInteractive({ useHandCursor: true });
    this.backBtnText = this.add
      .text(width / 2, 108, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#57d6be',
      })
      .setOrigin(0.5);

    backBg.on('pointerover', () => backBg.setFillStyle(0x213c4f));
    backBg.on('pointerout', () => backBg.setFillStyle(0x152836));
    backBg.on('pointerdown', () => {
      if (this.finished) return;
      SoundManager.uiClick();
      this.applyViewMode('body', true);
    });

    this.faceLossGraphics = this.add.graphics();
    this.faceViewContainer.add([faceImg, this.faceLossGraphics, backBg, this.backBtnText]);
  }

  private drawPermanentLossOverlays(): void {
    const losses = this.system.getCombinedLosses();

    // Body amputation overlays aligned to patient_body scaled 1.06 centered at (640,384)
    const bg = this.bodyLossGraphics;
    bg.clear();
    const drawAmputation = (x: number, y: number, w: number, h: number) => {
      bg.fillStyle(0x203340, 0.96);
      bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 14);
      bg.fillStyle(0xe8eef5, 0.95);
      bg.fillRoundedRect(x - w / 2 + 4, y - h / 2, w - 8, 16, 6);
      bg.lineStyle(2, 0xea6161, 0.9);
      bg.strokeRoundedRect(x - w / 2 + 4, y - h / 2, w - 8, 16, 6);
    };

    if (losses.lostLimbs.includes('left_arm')) drawAmputation(526, 405, 54, 150);
    if (losses.lostLimbs.includes('right_arm')) drawAmputation(754, 405, 54, 150);
    if (losses.lostLimbs.includes('left_leg')) drawAmputation(601, 548, 64, 118);
    if (losses.lostLimbs.includes('right_leg')) drawAmputation(679, 548, 64, 118);

    // Installed cybernetic metal prosthetics
    const drawMetalLimb = (x: number, y: number, w: number, h: number) => {
      bg.fillStyle(0x64748b, 0.96);
      bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 14);
      bg.lineStyle(2.5, 0xcbd5e1, 0.95);
      bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 14);
      bg.fillStyle(0xcbd5e1, 0.45);
      bg.fillRoundedRect(x - w / 4, y - h / 2 + 8, w / 2 - 4, h - 16, 6);
      // Glowing hydraulic joint ring
      bg.fillStyle(0x57d6be, 0.95);
      bg.fillCircle(x, y, 8);
      bg.lineStyle(2, 0x0f172a, 0.85);
      bg.strokeCircle(x, y, 8);
    };
    const prosthetics = GameState.prostheticLimbs;
    if (prosthetics.includes('left_arm')) drawMetalLimb(526, 405, 50, 146);
    if (prosthetics.includes('right_arm')) drawMetalLimb(754, 405, 50, 146);
    if (prosthetics.includes('left_leg')) drawMetalLimb(601, 548, 60, 114);
    if (prosthetics.includes('right_leg')) drawMetalLimb(679, 548, 60, 114);

    // Face overlays for lost eyes and missing teeth
    const fg = this.faceLossGraphics;
    fg.clear();
    const drawLostEye = (cx: number, cy: number) => {
      fg.fillStyle(0x131720, 0.96);
      fg.fillEllipse(cx, cy, 74, 44);
      fg.lineStyle(3, 0xea6161, 0.85);
      fg.strokeEllipse(cx, cy, 74, 44);
      fg.lineStyle(3, 0x3b2a2a, 0.95);
      fg.beginPath();
      fg.moveTo(cx - 24, cy - 8);
      fg.lineTo(cx + 24, cy + 8);
      fg.strokePath();
    };
    if (losses.lostEyes.includes('left_eye')) drawLostEye(574, 308);
    if (losses.lostEyes.includes('right_eye')) drawLostEye(706, 308);

    // Black tooth gaps inside open mouth (max 6 visible upper teeth)
    const gaps = Math.min(6, losses.lostTeeth);
    for (let i = 0; i < gaps; i += 1) {
      const gx = 410 + 186 + i * 15;
      const gy = 135 + 290;
      fg.fillStyle(0x2a0f14, 0.98);
      fg.fillRoundedRect(gx, gy, 13, 14, 2);
    }
  }

  private applyViewMode(mode: WoundRegion, animate: boolean): void {
    this.viewMode = mode;
    this.activeHoldWound = null;
    const isFace = mode === 'face';

    this.bodyViewContainer.setVisible(!isFace);
    this.faceViewContainer.setVisible(isFace);

    if (animate && isFace) {
      this.faceViewContainer.setScale(0.92).setAlpha(0.7);
      this.tweens.add({
        targets: this.faceViewContainer,
        scale: 1,
        alpha: 1,
        duration: 180,
        ease: 'Quad.easeOut',
      });
    } else if (animate && !isFace) {
      this.bodyViewContainer.setScale(0.96).setAlpha(0.8);
      this.tweens.add({
        targets: this.bodyViewContainer,
        scale: 1,
        alpha: 1,
        duration: 160,
        ease: 'Quad.easeOut',
      });
    }

    this.refreshAllTexts();
  }

  private buildClipboardPanel(): void {
    this.add
      .rectangle(168, 326, 288, 438, 0x101c26, 0.94)
      .setStrokeStyle(1.5, 0x45677a, 0.85);

    this.add
      .text(40, 122, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#57d6be',
      })
      .setData('label', 'clipboard');

    this.viewSwitchBadge = this.add.text(210, 122, '', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#f2b450',
    });

    this.clipboardText = this.add.text(40, 150, '', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '12px',
      color: '#e2edf5',
      lineSpacing: 5,
      wordWrap: { width: 256 },
    });
  }

  private buildEcgAndAllergyPanel(width: number): void {
    const mx = width - 168;

    // ECG monitor
    this.add
      .rectangle(mx, 224, 288, 224, 0x08131a, 0.96)
      .setStrokeStyle(1.5, 0x3b7a6f, 0.9);

    this.ecgBpmText = this.add.text(mx - 128, 124, 'ECG  •  BPM 78', {
      fontFamily: 'ui-monospace, Consolas, monospace',
      fontSize: '12px',
      color: '#58cf85',
    });

    this.ecgGraphics = this.add.graphics();

    // Patient Allergy Sheet mini-card
    this.add
      .rectangle(mx, 444, 288, 192, 0x151824, 0.95)
      .setStrokeStyle(1.5, 0xea6161, 0.65);

    this.allergyBoxTitle = this.add.text(mx - 128, 362, '', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#ff9d9d',
    });

    this.allergyBoxText = this.add.text(mx - 128, 388, '', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '12px',
      color: '#e8eef5',
      lineSpacing: 7,
      wordWrap: { width: 256 },
    });
  }

  private buildSurgicalTray(width: number, height: number): void {
    const ty = height - 66;
    this.add
      .rectangle(width / 2, ty, 1080, 92, 0x121e28, 0.96)
      .setStrokeStyle(1.5, 0x526e82, 0.85);

    this.trayTitle = this.add
      .text(width / 2, ty - 34, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#9eb8ca',
      })
      .setOrigin(0.5);

    const spacing = 148;
    const startX = width / 2 - ((TOOL_ORDER.length - 1) * spacing) / 2;
    TOOL_ORDER.forEach((tool, idx) => {
      const bx = startX + idx * spacing;
      const bg = this.add
        .rectangle(bx, ty + 8, 138, 48, 0x1c2c38)
        .setStrokeStyle(2, TOOL_COLORS[tool], 0.45)
        .setInteractive({ useHandCursor: true });
      const text = this.add
        .text(bx, ty + 8, `[${idx + 1}] ${t(`doctor.tool.${tool}`)}`, {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#e6f0f7',
          align: 'center',
        })
        .setOrigin(0.5);

      bg.on('pointerdown', () => {
        if (this.finished) return;
        SoundManager.uiClick();
        this.system.selectTool(tool);
        this.refreshTrayHighlight();
      });

      this.trayButtons.set(tool, { bg, text });
    });
  }

  private buildWounds(): void {
    for (const wound of this.system.getWounds()) {
      const isFace = wound.region === 'face';
      const hitRadius = wound.type === 'cavity' ? 24 : wound.type === 'conjunctivitis' ? 32 : 34;

      const container = this.add.container(wound.x, wound.y);
      const hitRing = this.add
        .circle(0, 0, hitRadius, 0xea6161, 0.14)
        .setStrokeStyle(2.5, 0xf28b50, 0.9)
        .setInteractive({ useHandCursor: true });

      const coreSprite = this.add.graphics();
      const stitchLines = this.add.graphics();
      const progressGraphics = this.add.graphics();

      const stitchCircles: Phaser.GameObjects.Arc[] = [];
      for (let i = 0; i < REQUIRED_STITCH_NODES; i += 1) {
        const offsetX = -20 + i * 20;
        const offsetY = i === 1 ? -4 : 4;
        const node = this.add
          .circle(offsetX, offsetY, 9, 0x6aa9f5, 0.92)
          .setStrokeStyle(2, 0xffffff, 0.95)
          .setVisible(false)
          .setInteractive({ useHandCursor: true });
        stitchCircles.push(node);
      }

      const stepLabel = this.add
        .text(0, hitRadius + 12, '', {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#fff',
          backgroundColor: 'rgba(9,16,24,0.88)',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5);

      container.add([
        hitRing,
        coreSprite,
        stitchLines,
        progressGraphics,
        ...stitchCircles,
        stepLabel,
      ]);

      const wv: WoundVisual = {
        wound,
        container,
        hitRing,
        progressGraphics,
        coreSprite,
        stitchCircles,
        stitchLines,
        stepLabel,
      };

      stitchCircles.forEach((node, idx) => {
        node.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
          pointer.event?.stopPropagation?.();
          this.handleStitchClick(wv, idx);
        });
      });

      hitRing.on('pointerdown', () => this.onWoundPointerDown(wv));

      if (isFace) {
        this.faceViewContainer.add(container);
      } else {
        this.bodyViewContainer.add(container);
      }
      this.woundVisuals.push(wv);
    }

    this.refreshWoundVisuals();
  }

  private buildFeedbackAndCursor(): void {
    this.feedbackText = this.add
      .text(this.scale.width / 2, 82, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#57d6be',
        backgroundColor: 'rgba(9,18,24,0.88)',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setAlpha(0)
      .setDepth(45);

    this.cursorBadge = this.add
      .text(0, 0, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#071916',
        backgroundColor: '#57d6be',
        padding: { x: 6, y: 2 },
      })
      .setDepth(50)
      .setVisible(false);
  }

  private setupInputs(): void {
    const kb = this.input.keyboard;
    if (kb) {
      kb.on('keydown-ONE', () => this.pickToolByHotkey('forceps'));
      kb.on('keydown-TWO', () => this.pickToolByHotkey('antiseptic'));
      kb.on('keydown-THREE', () => this.pickToolByHotkey('suture'));
      kb.on('keydown-FOUR', () => this.pickToolByHotkey('bandage'));
      kb.on('keydown-FIVE', () => this.pickToolByHotkey('eyedrops'));
      kb.on('keydown-SIX', () => this.pickToolByHotkey('dental_drill'));
      kb.on('keydown-SEVEN', () => this.pickToolByHotkey('cold_compress'));
      kb.on('keydown-BACKSPACE', () => {
        if (!this.finished && this.viewMode === 'face') {
          SoundManager.uiClick();
          this.applyViewMode('body', true);
        }
      });
      kb.on('keydown-L', () => {
        SoundManager.uiClick();
        I18nManager.toggleLocale();
      });
    }

    this.input.on('pointerup', () => {
      this.activeHoldWound = null;
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.finished) {
        this.cursorBadge.setVisible(false);
        return;
      }
      const tool = this.system.getSelectedTool();
      this.cursorBadge
        .setText(t(`doctor.tool.${tool}`))
        .setPosition(pointer.x + 14, pointer.y + 14)
        .setVisible(true);
    });
  }

  private pickToolByHotkey(tool: MedicalTool): void {
    if (this.finished) return;
    SoundManager.uiClick();
    this.system.selectTool(tool);
    this.refreshTrayHighlight();
  }

  private onWoundPointerDown(wv: WoundVisual): void {
    if (this.finished || wv.wound.treated) return;
    const tool = this.system.getSelectedTool();
    const check = this.system.validateToolOnWound(wv.wound.id, tool);
    if (!check.valid) {
      this.handleWoundMistake(wv, tool, check.expectedTool);
      return;
    }

    if (tool === 'suture') {
      return;
    }

    this.activeHoldWound = wv;
  }

  private handleStitchClick(wv: WoundVisual, nodeIndex: number): void {
    if (this.finished || wv.wound.treated) return;
    const tool = this.system.getSelectedTool();
    if (nodeIndex !== wv.wound.stitchNodesHit) {
      this.handleWoundMistake(wv, tool, 'suture');
      return;
    }

    const result = this.system.hitStitchNode(wv.wound.id, tool);
    if (result.status === 'invalid') {
      this.handleWoundMistake(wv, tool, result.expectedTool);
      return;
    }

    SoundManager.medicalSuccess();
    this.refreshWoundVisuals();
    this.refreshAllTexts();

    if (result.status === 'step_complete' || result.status === 'wound_complete') {
      this.showFeedback(
        result.status === 'wound_complete'
          ? t('doctor.feedback.woundTreated')
          : t('doctor.feedback.stepDone'),
        '#58cf85',
      );
      this.checkCompletion();
    }
  }

  /**
   * Context-aware surgical mistake handling:
   * - Vital wounds (chest, rib, facial skin): fatal flatline.
   * - Eye, tooth, or limb wounds: permanently loses that organ/limb while patient survives.
   */
  private handleWoundMistake(
    wv: WoundVisual,
    wrongTool: MedicalTool,
    expectedTool: MedicalTool | null,
  ): void {
    if (this.finished) return;
    this.activeHoldWound = null;
    const outcome = this.system.registerWoundMistake(wv.wound.id, wrongTool, expectedTool);

    if (outcome.fatal) {
      SoundManager.flatline();
      this.cameras.main.shake(320, 0.015);
      this.cameras.main.flash(260, 220, 25, 25);
      const msg = expectedTool
        ? t('doctor.err.wrongTool', {
            wrong: t(`doctor.tool.${wrongTool}`),
            tool: t(`doctor.tool.${expectedTool}`),
          })
        : t('doctor.err.noWound');
      this.showFeedback(msg, '#ff8e8e');
      this.refreshAllTexts();
      this.finishSession(false);
      return;
    }

    // Non-fatal surgical consequence (infection, or permanent loss of eye/tooth/limb)
    if (outcome.consequence === 'infect_limb' && outcome.lostPart) {
      SoundManager.allergyAlert();
      this.ecgSpikeTimer = 0.75;
      this.cameras.main.shake(200, 0.01);
      this.cameras.main.flash(200, 175, 200, 45);
      const msg = t('doctor.err.infectedLimb', {
        wrong: t(`doctor.tool.${wrongTool}`),
        tool: expectedTool ? t(`doctor.tool.${expectedTool}`) : '?',
        part: t(`loss.${outcome.lostPart}`),
      });
      this.refreshWoundVisuals();
      this.refreshAllTexts();
      this.showFeedback(msg, '#f2d05c');
      return;
    }

    SoundManager.injury();
    this.ecgSpikeTimer = 0.85;
    this.cameras.main.shake(240, 0.012);
    this.cameras.main.flash(220, 200, 35, 35);

    const wrongLabel = t(`doctor.tool.${wrongTool}`);
    const expectedLabel = expectedTool ? t(`doctor.tool.${expectedTool}`) : '?';
    let msg = '';
    if (outcome.consequence === 'lose_eye' && outcome.lostPart) {
      msg = t('doctor.err.lostEye', {
        wrong: wrongLabel,
        tool: expectedLabel,
        part: t(`loss.${outcome.lostPart}`),
      });
    } else if (outcome.consequence === 'lose_tooth') {
      msg = t('doctor.err.lostTooth', {
        wrong: wrongLabel,
        tool: expectedLabel,
      });
    } else if (outcome.consequence === 'lose_limb' && outcome.lostPart) {
      msg = t('doctor.err.lostLimb', {
        wrong: wrongLabel,
        tool: expectedLabel,
        part: t(`loss.${outcome.lostPart}`),
      });
    }

    this.drawPermanentLossOverlays();
    this.refreshWoundVisuals();
    this.refreshAllTexts();
    this.showFeedback(msg, '#ff9d9d');
    this.checkCompletion();
  }

  private showFeedback(message: string, color: string): void {
    this.feedbackText.setText(message).setColor(color).setAlpha(1);
    this.tweens.killTweensOf(this.feedbackText);
    this.tweens.add({
      targets: this.feedbackText,
      alpha: 0,
      delay: 1500,
      duration: 500,
    });
  }

  private refreshTrayHighlight(): void {
    const selected = this.system.getSelectedTool();
    TOOL_ORDER.forEach((tool, idx) => {
      const btn = this.trayButtons.get(tool);
      if (!btn) return;
      const isSelected = tool === selected;
      btn.bg.setFillStyle(isSelected ? 0x264454 : 0x1a2834);
      btn.bg.setStrokeStyle(isSelected ? 3 : 1.5, TOOL_COLORS[tool], isSelected ? 1 : 0.45);
      btn.text.setText(`[${idx + 1}] ${t(`doctor.tool.${tool}`)}`);
      btn.text.setColor(isSelected ? '#ffffff' : '#b7cad9');
    });
  }

  private refreshWoundVisuals(): void {
    for (const wv of this.woundVisuals) {
      const w = wv.wound;
      const g = wv.coreSprite;
      g.clear();
      wv.stitchLines.clear();
      wv.progressGraphics.clear();

      const radius = w.type === 'cavity' ? 24 : w.type === 'conjunctivitis' ? 32 : 34;

      if (w.treated) {
        if (w.lost) {
          wv.hitRing.setStrokeStyle(2, 0xea6161, 0.55).setFillStyle(0xea6161, 0.08);
          wv.stitchCircles.forEach((c) => c.setVisible(false));
          wv.stepLabel.setVisible(false);
          continue;
        }
        wv.hitRing.setStrokeStyle(2, 0x58cf85, 0.72).setFillStyle(0x58cf85, 0.08);
        if (w.type === 'conjunctivitis') {
          // Clean soothing white sclera highlight
          g.fillStyle(0x88f0ff, 0.25);
          g.fillCircle(0, 0, 14);
        } else if (w.type === 'cavity') {
          // Clean white dental filling
          g.fillStyle(0xffffff, 0.96);
          g.fillRoundedRect(-7, -7, 14, 14, 3);
        } else if (w.type === 'bruise' || w.type === 'face_burn') {
          // Soothed skin overlay
          g.fillStyle(0x8be2ff, 0.22);
          g.fillCircle(0, 0, 18);
        } else {
          // Sterile bandage pad
          g.fillStyle(0xf0f4f8, 0.96);
          g.fillRoundedRect(-24, -16, 48, 32, 7);
          g.fillStyle(0xdbe6f0, 1);
          g.fillRect(-9, -16, 18, 32);
          g.lineStyle(2, 0x8ea6b8, 0.9);
          g.strokeRoundedRect(-24, -16, 48, 32, 7);
        }
        wv.stitchCircles.forEach((c) => c.setVisible(false));
        wv.stepLabel.setVisible(false);
        continue;
      }

      const stepTool = this.system.getCurrentToolForWound(w);
      wv.hitRing.setStrokeStyle(2.5, stepTool ? TOOL_COLORS[stepTool] : 0xffffff, 0.95);
      wv.hitRing.setFillStyle(0xea6161, 0.14);

      // Distinct visual per injury type
      if (w.type === 'shrapnel') {
        g.fillStyle(0x9e2c2c, 0.85);
        g.fillCircle(0, 0, 18);
        if (stepTool === 'forceps') {
          g.fillStyle(0x98a6b5, 1);
          g.fillTriangle(-9, -6, 12, -2, -2, 10);
        }
      } else if (w.type === 'laceration') {
        g.lineStyle(7, 0x9c2828, 0.92);
        g.beginPath();
        g.moveTo(-24, 2);
        g.lineTo(0, -3);
        g.lineTo(24, 3);
        g.strokePath();
      } else if (w.type === 'burn' || w.type === 'face_burn') {
        g.fillStyle(0xd94f2a, 0.68);
        g.fillCircle(0, 0, 22);
        g.fillStyle(0xf59f56, 0.58);
        g.fillCircle(-4, -3, 12);
      } else if (w.type === 'contusion' || w.type === 'bruise') {
        g.fillStyle(0x5e3b85, 0.72);
        g.fillCircle(0, 0, 21);
        g.fillStyle(0x3a2c6b, 0.45);
        g.fillCircle(5, 4, 12);
      } else if (w.type === 'allergic_rash') {
        // Cluster of red-pink allergic hives
        g.fillStyle(0xe85a8b, 0.52);
        const hives = [
          [-12, -8, 8],
          [8, -10, 7],
          [-2, 4, 10],
          [14, 6, 6],
          [-14, 10, 6],
        ] as const;
        for (const [hx, hy, hr] of hives) {
          g.fillCircle(hx, hy, hr);
        }
      } else if (w.type === 'limb_infection') {
        // Inflamed necrotic infection patch (must be cleaned with antiseptic & bandaged!)
        g.fillStyle(0x6e8a2e, 0.65);
        g.fillCircle(0, 0, 26);
        g.fillStyle(0xc8d948, 0.55);
        g.fillCircle(-6, -4, 10);
        g.fillCircle(8, 6, 8);
        g.lineStyle(3, 0xa82020, 0.92);
        g.strokeCircle(0, 0, 26);
      } else if (w.type === 'conjunctivitis') {
        // Red inflamed veins & watery pink halo over eye
        g.fillStyle(0xe84848, 0.34);
        g.fillEllipse(0, 0, 54, 28);
        g.lineStyle(2, 0xd42222, 0.9);
        g.beginPath();
        g.moveTo(-24, -4);
        g.lineTo(-10, -2);
        g.moveTo(-20, 6);
        g.lineTo(-8, 4);
        g.moveTo(24, -5);
        g.lineTo(11, -1);
        g.moveTo(21, 6);
        g.lineTo(9, 4);
        g.strokePath();
      } else if (w.type === 'scratch') {
        // 3 diagonal claw/scrape marks
        g.lineStyle(3, 0xb82424, 0.92);
        for (const offset of [-10, 0, 10]) {
          g.beginPath();
          g.moveTo(offset - 12, -16);
          g.lineTo(offset + 12, 16);
          g.strokePath();
        }
      } else if (w.type === 'cavity') {
        // Dark decay pit on tooth
        g.fillStyle(0x2a1c14, 0.95);
        g.fillCircle(0, 0, 8);
        g.lineStyle(2, 0x734b28, 0.9);
        g.strokeCircle(0, 0, 10);
      }

      if (w.stitchNodesHit > 0) {
        wv.stitchLines.lineStyle(3, 0x1e2c3d, 1);
        for (let i = 0; i < w.stitchNodesHit; i += 1) {
          const sx = -20 + i * 20;
          wv.stitchLines.beginPath();
          wv.stitchLines.moveTo(sx, -12);
          wv.stitchLines.lineTo(sx, 12);
          wv.stitchLines.strokePath();
        }
      }

      wv.stitchCircles.forEach((circle, idx) => {
        const show = stepTool === 'suture' && idx === w.stitchNodesHit;
        circle.setVisible(show);
      });

      if (w.stepProgress > 0 && stepTool && stepTool !== 'suture') {
        wv.progressGraphics.lineStyle(5, TOOL_COLORS[stepTool], 1);
        wv.progressGraphics.beginPath();
        wv.progressGraphics.arc(
          0,
          0,
          radius,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * w.stepProgress,
          false,
        );
        wv.progressGraphics.strokePath();
      }

      if (stepTool) {
        const labelText =
          stepTool === 'suture'
            ? t('doctor.step.suture', { done: w.stitchNodesHit })
            : `${t(`doctor.tool.${stepTool}`)}`;
        wv.stepLabel.setText(labelText).setVisible(true);
      }
    }
  }

  private refreshAllTexts(): void {
    this.headerTitle.setText(t('doctor.scene.title'));
    this.patientLabel.setText(
      this.system.isPracticeSession()
        ? `${t('doctor.scene.patient')}  •  ${t('doctor.scene.practiceNote')}`
        : t('doctor.scene.patient'),
    );
    this.trayTitle.setText(t('doctor.scene.trayTitle'));
    this.langBtnText.setText(I18nManager.getLocale() === 'es' ? 'ES | en' : 'EN | es');
    this.abortBtnText.setText(t('doctor.scene.abort'));
    this.zeroTolText.setText(t('doctor.scene.zeroToleranceWarn'));
    this.backBtnText.setText(t('doctor.scene.backToBody'));
    this.viewSwitchBadge.setText(
      this.viewMode === 'face' ? t('doctor.scene.viewFace') : t('doctor.scene.viewBody'),
    );

    const faceRemaining = this.system.getUntreatedCount('face');
    this.faceHintText.setText(t('doctor.scene.clickFaceHint', { count: faceRemaining }));
    this.faceHitZone.setStrokeStyle(
      faceRemaining > 0 ? 3 : 2,
      faceRemaining > 0 ? 0xf2b450 : 0x58cf85,
      0.95,
    );

    const stability = this.system.getStability();
    this.stabilityText.setText(`${t('doctor.scene.stability')}: ${stability}%`);
    this.stabilityFill.setSize((256 * stability) / 100, 10);
    this.stabilityFill.setFillStyle(
      stability >= 70 ? 0x58cf85 : stability >= 40 ? 0xf2b450 : 0xea6161,
    );

    this.ecgBpmText.setText(
      this.system.isDead() ? 'ECG  •  FLATLINE  0 BPM' : 'ECG  •  BPM 78',
    );
    this.ecgBpmText.setColor(this.system.isDead() ? '#ff7070' : '#58cf85');

    this.children.each((child) => {
      if (child.getData('label') === 'clipboard' && child instanceof Phaser.GameObjects.Text) {
        child.setText(t('doctor.scene.clipboard'));
      }
    });

    const { done, total } = this.system.getProgressCounts();
    const lines: string[] = [t('doctor.scene.woundsLeft', { done, total }), ''];

    const formatRegion = (region: WoundRegion, titleKey: string) => {
      const list = this.system.getWoundsByRegion(region);
      lines.push(`[ ${t(titleKey)} (${list.filter((w) => !w.treated).length}) ]`);
      if (list.length === 0) {
        lines.push(`  ✓ ${t('ui.none')}`);
      } else {
        for (const w of list) {
          const mark = w.lost ? '✗' : w.treated ? '✓' : '•';
          const riskTag =
            w.consequence === 'fatal'
              ? t('doctor.risk.fatal')
              : w.consequence === 'lose_eye'
                ? t('doctor.risk.eye')
                : w.consequence === 'lose_tooth'
                  ? t('doctor.risk.tooth')
                  : w.consequence === 'infect_limb'
                    ? t('doctor.risk.infect')
                    : t('doctor.risk.amputate');
          const stepTool = this.system.getCurrentToolForWound(w);
          lines.push(`${mark} ${t(`injury.${w.type}`)} [${riskTag}]`);
          if (!w.treated && stepTool) {
            lines.push(`   → ${t(`doctor.tool.${stepTool}`)}`);
          }
        }
      }
      lines.push('');
    };

    formatRegion('body', 'doctor.scene.viewBody');
    formatRegion('face', 'doctor.scene.viewFace');
    this.clipboardText.setText(lines.join('\n'));

    // Allergy sheet summary inside clinic
    const sheet = GameState.allergy.getProfile();
    this.allergyBoxTitle.setText(
      `${t('doctor.scene.allergiesTitle')} (${sheet.bloodType})`,
    );
    this.allergyBoxText.setText(
      sheet.allergies
        .map((id) => `• ${t(getAllergenDef(id).nameKey)}`)
        .join('\n'),
    );

    this.refreshTrayHighlight();
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;
    this.updateEcg(dt);

    if (this.finished || !this.activeHoldWound) return;

    const pointer = this.input.activePointer;
    if (!pointer.isDown) {
      this.activeHoldWound = null;
      return;
    }

    const wv = this.activeHoldWound;
    const dist = Phaser.Math.Distance.Between(pointer.x, pointer.y, wv.wound.x, wv.wound.y);
    if (dist > 64) return;

    const tool = this.system.getSelectedTool();
    const speed =
      tool === 'forceps'
        ? 0.9
        : tool === 'antiseptic'
          ? 1.1
          : tool === 'dental_drill'
            ? 0.95
            : 1.25;
    const res = this.system.advanceStepProgress(wv.wound.id, tool, dt * speed);

    if (res.status === 'invalid') {
      this.activeHoldWound = null;
      this.handleWoundMistake(wv, tool, res.expectedTool);
      return;
    }

    if (res.status === 'step_complete' || res.status === 'wound_complete') {
      this.activeHoldWound = null;
      SoundManager.medicalSuccess();
      this.showFeedback(
        res.status === 'wound_complete'
          ? t('doctor.feedback.woundTreated')
          : t('doctor.feedback.stepDone'),
        '#58cf85',
      );
      this.refreshAllTexts();
      this.checkCompletion();
    }

    this.refreshWoundVisuals();
  }

  private updateEcg(dt: number): void {
    this.ecgTime += dt;
    this.ecgSpikeTimer = Math.max(0, this.ecgSpikeTimer - dt);

    const g = this.ecgGraphics;
    const left = this.scale.width - 296;
    const top = 148;
    const w = 256;
    const midY = top + 78;

    g.clear();
    g.lineStyle(1, 0x1d3b37, 0.55);
    for (let x = 0; x <= w; x += 32) {
      g.beginPath();
      g.moveTo(left + x, top);
      g.lineTo(left + x, top + 160);
      g.strokePath();
    }

    if (this.system.isDead()) {
      g.lineStyle(3, 0xea6161, 1);
      g.beginPath();
      g.moveTo(left, midY);
      g.lineTo(left + w, midY);
      g.strokePath();
      return;
    }

    const stressed = this.ecgSpikeTimer > 0 || this.system.getStability() < 45;
    g.lineStyle(2.5, stressed ? 0xea6161 : 0x58cf85, 1);
    g.beginPath();

    const speed = stressed ? 2.2 : 1.3;
    for (let x = 0; x <= w; x += 3) {
      const phase = ((x / 90) - this.ecgTime * speed) % 1;
      const p = phase < 0 ? phase + 1 : phase;
      let yOffset = 0;
      if (p > 0.15 && p < 0.2) yOffset = -6;
      else if (p >= 0.22 && p < 0.25) yOffset = 10;
      else if (p >= 0.25 && p < 0.29) yOffset = stressed ? -54 : -38;
      else if (p >= 0.29 && p < 0.34) yOffset = 20;
      else if (p >= 0.42 && p < 0.52) yOffset = -9;
      if (x === 0) g.moveTo(left + x, midY + yOffset);
      else g.lineTo(left + x, midY + yOffset);
    }
    g.strokePath();
  }

  private checkCompletion(): void {
    if (this.system.isComplete()) {
      this.finishSession(false);
    }
  }

  private finishSession(aborted: boolean): void {
    if (this.finished) return;
    this.finished = true;
    this.activeHoldWound = null;
    this.cursorBadge.setVisible(false);

    const result = this.system.buildResult(aborted);

    if (aborted) {
      this.scene.stop('DoctorMinigameScene');
      EventBus.emit('doctor:complete', result);
      return;
    }

    if (!result.patientDied) {
      SoundManager.rescue();
    }

    const { width, height } = this.scale;
    this.resultContainer = this.add.container(width / 2, height / 2).setDepth(60);

    const overlay = this.add.rectangle(0, 0, width, height, 0x050a0f, 0.84);
    const card = this.add
      .rectangle(0, 0, 480, 310, 0x101c26, 0.98)
      .setStrokeStyle(2, result.patientDied ? 0xea6161 : 0x57d6be, 0.95);

    const title = this.add
      .text(
        0,
        -102,
        result.patientDied ? t('doctor.result.diedTitle') : t('doctor.result.completeTitle'),
        {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontSize: '24px',
          fontStyle: 'bold',
          color: result.patientDied ? '#ff7c7c' : '#57d6be',
        },
      )
      .setOrigin(0.5);

    const subtitleText = result.patientDied
      ? t('doctor.result.diedSubtitle')
      : t('doctor.result.grade', { grade: result.grade });

    const subtitle = this.add
      .text(0, -64, subtitleText, {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: result.patientDied ? '#ffb8b8' : '#a9d5cc',
      })
      .setOrigin(0.5);

    const lossLabels: string[] = [
      ...result.lostEyes.map((e) => t(`loss.${e}`)),
      ...result.lostLimbs.map((l) => t(`loss.${l}`)),
    ];
    if (result.lostTeethGained > 0) {
      lossLabels.push(t('loss.teethCount', { count: result.lostTeethGained }));
    }

    const bodyText = result.patientDied
      ? t('doctor.result.diedDetail', {
          wrong: result.fatalWrongTool ? t(`doctor.tool.${result.fatalWrongTool}`) : '?',
          expected: result.fatalExpectedTool
            ? t(`doctor.tool.${result.fatalExpectedTool}`)
            : '?',
        })
      : [
          t('doctor.result.hp', { hp: result.hpRestored }),
          t('doctor.result.stamina', { stamina: result.staminaRestored }),
          t('doctor.result.cured', { count: result.curedInjuryIds.length }),
          lossLabels.length > 0
            ? t('doctor.result.permanentLosses', { list: lossLabels.join(', ') })
            : t('doctor.result.noLosses'),
        ].join('\n');

    const summary = this.add
      .text(0, -2, bodyText, {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '15px',
        color: '#edf4f9',
        align: 'center',
        lineSpacing: 10,
        wordWrap: { width: 410 },
      })
      .setOrigin(0.5);

    const btnBg = this.add
      .rectangle(0, 102, 260, 48, result.patientDied ? 0xea6161 : 0x57d6be)
      .setInteractive({ useHandCursor: true });
    const btnText = this.add
      .text(
        0,
        102,
        result.patientDied ? t('doctor.result.restartBtn') : t('doctor.result.returnBtn'),
        {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: result.patientDied ? '#ffffff' : '#071a16',
        },
      )
      .setOrigin(0.5);

    btnBg.on('pointerdown', () => {
      SoundManager.uiClick();
      this.scene.stop('DoctorMinigameScene');
      EventBus.emit('doctor:complete', result);
    });

    this.resultContainer.add([overlay, card, title, subtitle, summary, btnBg, btnText]);
  }
}
