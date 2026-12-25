import Phaser from 'phaser';
import { EventBus } from '../core/EventBus';
import { GameState } from '../core/GameState';
import { SoundManager } from '../core/SoundManager';
import type { MedicalTool, WoundState } from '../core/types';
import { I18nManager, t } from '../i18n/I18nManager';
import {
  DoctorMinigameSystem,
  REQUIRED_STITCH_NODES,
} from '../systems/DoctorMinigameSystem';

const TOOL_ORDER: MedicalTool[] = ['forceps', 'antiseptic', 'suture', 'bandage'];

const TOOL_COLORS: Record<MedicalTool, number> = {
  forceps: 0xb8c8d8,
  antiseptic: 0x57d6be,
  suture: 0x6aa9f5,
  bandage: 0xf0f4f8,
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
  private woundVisuals: WoundVisual[] = [];
  private trayButtons = new Map<MedicalTool, { bg: Phaser.GameObjects.Rectangle; text: Phaser.GameObjects.Text }>();

  private ecgGraphics!: Phaser.GameObjects.Graphics;
  private ecgTime = 0;
  private ecgSpikeTimer = 0;

  private stabilityFill!: Phaser.GameObjects.Rectangle;
  private stabilityText!: Phaser.GameObjects.Text;
  private clipboardText!: Phaser.GameObjects.Text;
  private headerTitle!: Phaser.GameObjects.Text;
  private patientLabel!: Phaser.GameObjects.Text;
  private trayTitle!: Phaser.GameObjects.Text;
  private feedbackText!: Phaser.GameObjects.Text;
  private langBtnText!: Phaser.GameObjects.Text;
  private abortBtnText!: Phaser.GameObjects.Text;
  private cursorBadge!: Phaser.GameObjects.Text;
  private tableContainer!: Phaser.GameObjects.Container;

  private activeHoldWound: WoundVisual | null = null;
  private finished = false;
  private resultContainer: Phaser.GameObjects.Container | null = null;
  private unsubLocale?: () => void;
  private mistakeCooldown = 0;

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
    this.mistakeCooldown = 0;

    this.system = new DoctorMinigameSystem(
      GameState.injuries,
      GameState.hp,
      GameState.maxHp,
    );

    const { width, height } = this.scale;

    // Clinic room background (top-down doctor POV)
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0d1a22, 0x0d1a22, 0x132733, 0x0b151c, 1);
    bg.fillRect(0, 0, width, height);

    // Subtle overhead surgical spotlight
    bg.fillStyle(0x88e6d8, 0.06);
    bg.fillCircle(width / 2, height / 2 + 20, 290);
    bg.fillStyle(0x88e6d8, 0.05);
    bg.fillCircle(width / 2, height / 2 + 20, 195);

    this.buildHeaderBar(width);
    this.buildOperatingTable(width, height);
    this.buildClipboardPanel();
    this.buildEcgMonitor(width);
    this.buildSurgicalTray(width, height);
    this.buildWounds();
    this.buildFeedbackAndCursor();

    this.setupInputs();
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
    this.add.rectangle(width / 2, 34, width, 68, 0x09131a, 0.96).setStrokeStyle(1, 0x315061, 0.8);

    this.headerTitle = this.add
      .text(24, 15, '', {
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
      .text(width / 2, 16, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#dce9f2',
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

  private buildOperatingTable(width: number, height: number): void {
    this.tableContainer = this.add.container(0, 0);
    const bodyImg = this.add.image(width / 2, height / 2 + 24, 'patient_body').setScale(1.06);
    this.tableContainer.add(bodyImg);
  }

  private buildClipboardPanel(): void {
    this.add
      .rectangle(168, 290, 286, 340, 0x101c26, 0.94)
      .setStrokeStyle(1.5, 0x45677a, 0.85);

    this.add
      .text(44, 140, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#57d6be',
      })
      .setData('label', 'clipboard');

    this.clipboardText = this.add.text(44, 170, '', {
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      fontSize: '13px',
      color: '#e2edf5',
      lineSpacing: 7,
      wordWrap: { width: 248 },
    });
  }

  private buildEcgMonitor(width: number): void {
    const mx = width - 168;
    this.add
      .rectangle(mx, 232, 286, 224, 0x08131a, 0.96)
      .setStrokeStyle(1.5, 0x3b7a6f, 0.9);

    this.add.text(mx - 126, 134, 'ECG  •  BPM 78', {
      fontFamily: 'ui-monospace, Consolas, monospace',
      fontSize: '12px',
      color: '#58cf85',
    });

    this.ecgGraphics = this.add.graphics();
  }

  private buildSurgicalTray(width: number, height: number): void {
    const ty = height - 68;
    this.add
      .rectangle(width / 2, ty, 660, 88, 0x121e28, 0.96)
      .setStrokeStyle(1.5, 0x526e82, 0.85);

    this.trayTitle = this.add
      .text(width / 2, ty - 33, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#9eb8ca',
      })
      .setOrigin(0.5);

    const startX = width / 2 - 230;
    TOOL_ORDER.forEach((tool, idx) => {
      const bx = startX + idx * 154;
      const bg = this.add
        .rectangle(bx, ty + 8, 140, 48, 0x1c2c38)
        .setStrokeStyle(2, TOOL_COLORS[tool], 0.45)
        .setInteractive({ useHandCursor: true });
      const text = this.add
        .text(bx, ty + 8, `[${idx + 1}] ${t(`doctor.tool.${tool}`)}`, {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#e6f0f7',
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
      const container = this.add.container(wound.x, wound.y);
      const hitRing = this.add
        .circle(0, 0, 38, 0xea6161, 0.14)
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
        node.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
          pointer.event?.stopPropagation?.();
          this.handleStitchClick(wv, i);
        });
        stitchCircles.push(node);
      }

      const stepLabel = this.add
        .text(0, 48, '', {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#fff',
          backgroundColor: 'rgba(9,16,24,0.85)',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5);

      container.add([hitRing, coreSprite, stitchLines, progressGraphics, ...stitchCircles, stepLabel]);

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

      hitRing.on('pointerdown', () => this.onWoundPointerDown(wv));
      this.woundVisuals.push(wv);
    }

    this.refreshWoundVisuals();
  }

  private buildFeedbackAndCursor(): void {
    this.feedbackText = this.add
      .text(this.scale.width / 2, 86, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#57d6be',
        backgroundColor: 'rgba(9,18,24,0.8)',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setAlpha(0);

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
      this.handleMistake(check.expectedTool);
      return;
    }

    if (tool === 'suture') {
      // Stitch nodes handle clicks directly.
      return;
    }

    this.activeHoldWound = wv;
  }

  private handleStitchClick(wv: WoundVisual, nodeIndex: number): void {
    if (this.finished || wv.wound.treated) return;
    const tool = this.system.getSelectedTool();
    if (nodeIndex !== wv.wound.stitchNodesHit) return;

    const result = this.system.hitStitchNode(wv.wound.id, tool);
    if (result.status === 'invalid') {
      this.handleMistake(result.expectedTool);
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

  private handleMistake(expectedTool: MedicalTool | null): void {
    if (this.mistakeCooldown > 0) return;
    this.mistakeCooldown = 0.45;
    this.system.registerMistake();
    this.ecgSpikeTimer = 0.65;
    SoundManager.medicalError();
    this.cameras.main.shake(150, 0.008);
    this.cameras.main.flash(140, 200, 40, 40);

    const msg = expectedTool
      ? t('doctor.err.wrongTool', { tool: t(`doctor.tool.${expectedTool}`) })
      : t('doctor.err.noWound');
    this.showFeedback(msg, '#ff8e8e');
    this.refreshAllTexts();

    if (this.system.isFailed()) {
      this.finishSession(false);
    }
  }

  private showFeedback(message: string, color: string): void {
    this.feedbackText.setText(message).setColor(color).setAlpha(1);
    this.tweens.killTweensOf(this.feedbackText);
    this.tweens.add({
      targets: this.feedbackText,
      alpha: 0,
      delay: 1400,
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

      if (w.treated) {
        wv.hitRing.setStrokeStyle(2, 0x58cf85, 0.7).setFillStyle(0x58cf85, 0.08);
        // Sterile bandage pad
        g.fillStyle(0xf0f4f8, 0.96);
        g.fillRoundedRect(-26, -18, 52, 36, 7);
        g.fillStyle(0xdbe6f0, 1);
        g.fillRect(-10, -18, 20, 36);
        g.lineStyle(2, 0x8ea6b8, 0.9);
        g.strokeRoundedRect(-26, -18, 52, 36, 7);
        wv.stitchCircles.forEach((c) => c.setVisible(false));
        wv.stepLabel.setVisible(false);
        continue;
      }

      const stepTool = this.system.getCurrentToolForWound(w);
      wv.hitRing.setStrokeStyle(2.5, stepTool ? TOOL_COLORS[stepTool] : 0xffffff, 0.95);
      wv.hitRing.setFillStyle(0xea6161, 0.14);

      // Draw wound graphic based on type & current step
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
      } else if (w.type === 'burn') {
        g.fillStyle(0xc95534, 0.65);
        g.fillCircle(0, 0, 22);
        g.fillStyle(0xe88b55, 0.55);
        g.fillCircle(-4, -3, 12);
      } else {
        g.fillStyle(0x5a457a, 0.72);
        g.fillCircle(0, 0, 21);
      }

      // Draw completed suture stitches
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

      // Toggle stitch target nodes when on suture step
      wv.stitchCircles.forEach((circle, idx) => {
        const show = stepTool === 'suture' && idx === w.stitchNodesHit;
        circle.setVisible(show);
      });

      // Radial progress ring for hold steps
      if (w.stepProgress > 0 && stepTool && stepTool !== 'suture') {
        wv.progressGraphics.lineStyle(5, TOOL_COLORS[stepTool], 1);
        wv.progressGraphics.beginPath();
        wv.progressGraphics.arc(
          0,
          0,
          38,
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

    const stability = this.system.getStability();
    this.stabilityText.setText(`${t('doctor.scene.stability')}: ${stability}%`);
    this.stabilityFill.setSize((256 * stability) / 100, 10);
    this.stabilityFill.setFillStyle(
      stability >= 70 ? 0x58cf85 : stability >= 40 ? 0xf2b450 : 0xea6161,
    );

    this.children.each((child) => {
      if (child.getData('label') === 'clipboard' && child instanceof Phaser.GameObjects.Text) {
        child.setText(t('doctor.scene.clipboard'));
      }
    });

    const { done, total } = this.system.getProgressCounts();
    const lines: string[] = [
      t('doctor.scene.woundsLeft', { done, total }),
      t('doctor.scene.mistakes', { count: this.system.getMistakes() }),
      '',
    ];

    for (const w of this.system.getWounds()) {
      const statusMark = w.treated ? '✓' : '•';
      const stepTool = this.system.getCurrentToolForWound(w);
      const stepHint = w.treated
        ? 'OK'
        : stepTool
          ? t(`doctor.tool.${stepTool}`)
          : '';
      lines.push(
        `${statusMark} ${t(`injury.${w.type}`)} (${t(w.bodyZoneKey)})`,
      );
      if (!w.treated && stepTool) {
        lines.push(`   → ${stepHint}`);
      }
    }
    this.clipboardText.setText(lines.join('\n'));
    this.refreshTrayHighlight();
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;
    this.mistakeCooldown = Math.max(0, this.mistakeCooldown - dt);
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
    const speed = tool === 'forceps' ? 0.9 : tool === 'antiseptic' ? 1.05 : 1.18;
    const res = this.system.advanceStepProgress(wv.wound.id, tool, dt * speed);

    if (res.status === 'invalid') {
      this.activeHoldWound = null;
      this.handleMistake(res.expectedTool);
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
    const top = 160;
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

    const critical = this.ecgSpikeTimer > 0 || this.system.getStability() < 40;
    g.lineStyle(2.5, critical ? 0xea6161 : 0x58cf85, 1);
    g.beginPath();

    const speed = critical ? 2.4 : 1.3;
    for (let x = 0; x <= w; x += 3) {
      const phase = ((x / 90) - this.ecgTime * speed) % 1;
      const p = phase < 0 ? phase + 1 : phase;
      let yOffset = 0;
      if (p > 0.15 && p < 0.2) yOffset = -6;
      else if (p >= 0.22 && p < 0.25) yOffset = 10;
      else if (p >= 0.25 && p < 0.29) yOffset = critical ? -54 : -38;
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

    SoundManager.rescue();
    const { width, height } = this.scale;
    this.resultContainer = this.add.container(width / 2, height / 2).setDepth(60);

    const overlay = this.add.rectangle(0, 0, width, height, 0x050a0f, 0.78);
    const card = this.add
      .rectangle(0, 0, 440, 290, 0x101c26, 0.98)
      .setStrokeStyle(2, result.failed ? 0xea6161 : 0x57d6be, 0.9);

    const title = this.add
      .text(0, -96, result.failed ? t('doctor.result.failedTitle') : t('doctor.result.completeTitle'), {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: result.failed ? '#ff9d9d' : '#57d6be',
      })
      .setOrigin(0.5);

    const summary = this.add
      .text(
        0,
        -12,
        [
          t('doctor.result.grade', { grade: result.grade }),
          t('doctor.result.hp', { hp: result.hpRestored }),
          t('doctor.result.stamina', { stamina: result.staminaRestored }),
          t('doctor.result.cured', { count: result.curedInjuryIds.length }),
        ].join('\n'),
        {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontSize: '16px',
          color: '#edf4f9',
          align: 'center',
          lineSpacing: 10,
        },
      )
      .setOrigin(0.5);

    const btnBg = this.add
      .rectangle(0, 96, 250, 46, 0x57d6be)
      .setInteractive({ useHandCursor: true });
    const btnText = this.add
      .text(0, 96, t('doctor.result.returnBtn'), {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#071a16',
      })
      .setOrigin(0.5);

    btnBg.on('pointerover', () => btnBg.setFillStyle(0x7ae8d3));
    btnBg.on('pointerout', () => btnBg.setFillStyle(0x57d6be));
    btnBg.on('pointerdown', () => {
      SoundManager.uiClick();
      this.scene.stop('DoctorMinigameScene');
      EventBus.emit('doctor:complete', result);
    });

    this.resultContainer.add([overlay, card, title, summary, btnBg, btnText]);
  }
}
