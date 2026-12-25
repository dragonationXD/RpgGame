import Phaser from 'phaser';
import { EventBus } from '../core/EventBus';
import { GameState } from '../core/GameState';
import { SoundManager } from '../core/SoundManager';
import { I18nManager, t } from '../i18n/I18nManager';

export class TitleScene extends Phaser.Scene {
  private textRefs: {
    title?: Phaser.GameObjects.Text;
    subtitle?: Phaser.GameObjects.Text;
    premise?: Phaser.GameObjects.Text;
    startText?: Phaser.GameObjects.Text;
    arenaText?: Phaser.GameObjects.Text;
    langText?: Phaser.GameObjects.Text;
    controls?: Phaser.GameObjects.Text;
  } = {};
  private unsubLocale?: () => void;

  constructor() {
    super('TitleScene');
  }

  create(): void {
    const { width, height } = this.scale;

    // Atmospheric backdrop
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0b1118, 0x0b1118, 0x162432, 0x101c26, 1);
    bg.fillRect(0, 0, width, height);

    // Subtle radar rings
    const rings = this.add.graphics();
    rings.lineStyle(1, 0x57d6be, 0.1);
    rings.strokeCircle(width / 2, height / 2 - 40, 170);
    rings.strokeCircle(width / 2, height / 2 - 40, 290);
    rings.strokeCircle(width / 2, height / 2 - 40, 410);

    // Floating dust motes
    for (let i = 0; i < 24; i += 1) {
      const dot = this.add.circle(
        Math.random() * width,
        Math.random() * height,
        1.5 + Math.random() * 2,
        0x57d6be,
        0.15 + Math.random() * 0.25,
      );
      this.tweens.add({
        targets: dot,
        y: dot.y - 30 - Math.random() * 40,
        alpha: 0.05,
        duration: 2800 + Math.random() * 2600,
        repeat: -1,
        yoyo: true,
        ease: 'Sine.easeInOut',
      });
    }

    // Center card panel
    const panel = this.add.graphics();
    panel.fillStyle(0x0f1722, 0.88);
    panel.lineStyle(1.5, 0x57d6be, 0.45);
    panel.fillRoundedRect(width / 2 - 360, height / 2 - 235, 720, 470, 18);
    panel.strokeRoundedRect(width / 2 - 360, height / 2 - 235, 720, 470, 18);

    // Title & Subtitle
    this.textRefs.title = this.add
      .text(width / 2, height / 2 - 170, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '54px',
        fontStyle: 'bold',
        color: '#edf4f9',
        letterSpacing: 4,
      })
      .setOrigin(0.5);

    this.textRefs.subtitle = this.add
      .text(width / 2, height / 2 - 118, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '18px',
        color: '#57d6be',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.textRefs.premise = this.add
      .text(width / 2, height / 2 - 42, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '16px',
        color: '#b8c8d8',
        align: 'center',
        lineSpacing: 6,
        wordWrap: { width: 610 },
      })
      .setOrigin(0.5);

    // Start Button & Kombat Arena Button
    const startBtn = this.add
      .rectangle(width / 2 - 140, height / 2 + 52, 250, 54, 0x57d6be)
      .setInteractive({ useHandCursor: true });
    this.textRefs.startText = this.add
      .text(width / 2 - 140, height / 2 + 52, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#071a16',
      })
      .setOrigin(0.5);

    startBtn.on('pointerover', () => startBtn.setFillStyle(0x7ae8d3));
    startBtn.on('pointerout', () => startBtn.setFillStyle(0x57d6be));
    startBtn.on('pointerdown', () => this.startGame());

    const arenaBtn = this.add
      .rectangle(width / 2 + 140, height / 2 + 52, 250, 54, 0xb91c1c)
      .setStrokeStyle(2, 0xfacc15, 0.95)
      .setInteractive({ useHandCursor: true });
    this.textRefs.arenaText = this.add
      .text(width / 2 + 140, height / 2 + 52, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(0.5);

    arenaBtn.on('pointerover', () => arenaBtn.setFillStyle(0xdc2626));
    arenaBtn.on('pointerout', () => arenaBtn.setFillStyle(0xb91c1c));
    arenaBtn.on('pointerdown', () => {
      SoundManager.uiClick();
      this.scene.start('CombatScene', {
        mode: 'arena',
        enemyId: 'scorch',
        zoneId: 'rusted_foundry',
        allowSelect: true,
      });
    });

    // Language toggle button
    const langBtn = this.add
      .rectangle(width / 2 + 275, height / 2 - 196, 118, 36, 0x1a2838)
      .setStrokeStyle(1.5, 0x57d6be, 0.7)
      .setInteractive({ useHandCursor: true });
    this.textRefs.langText = this.add
      .text(width / 2 + 275, height / 2 - 196, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#57d6be',
      })
      .setOrigin(0.5);

    langBtn.on('pointerover', () => langBtn.setFillStyle(0x25384d));
    langBtn.on('pointerout', () => langBtn.setFillStyle(0x1a2838));
    langBtn.on('pointerdown', () => {
      SoundManager.uiClick();
      I18nManager.toggleLocale();
    });

    // Squad preview avatars
    const previewKeys = [
      'player',
      'npc_mechanic',
      'npc_investigator',
      'npc_merchant_supply',
      'npc_merchant_intel',
      'npc_doctor',
    ];
    const startX = width / 2 - ((previewKeys.length - 1) * 76) / 2;
    previewKeys.forEach((key, idx) => {
      this.add.image(startX + idx * 76, height / 2 + 128, key).setScale(0.95);
    });

    // Controls footer
    this.textRefs.controls = this.add
      .text(width / 2, height / 2 + 186, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '13px',
        color: '#9eb0c4',
        align: 'center',
      })
      .setOrigin(0.5);

    this.refreshTexts();
    this.unsubLocale = EventBus.on('locale:changed', () => this.refreshTexts());

    // Keyboard shortcuts on Title screen
    this.input.keyboard?.on('keydown-ENTER', () => this.startGame());
    this.input.keyboard?.on('keydown-SPACE', () => this.startGame());
    this.input.keyboard?.on('keydown-L', () => {
      SoundManager.uiClick();
      I18nManager.toggleLocale();
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubLocale?.();
    });
  }

  private refreshTexts(): void {
    this.textRefs.title?.setText(t('game.title'));
    this.textRefs.subtitle?.setText(t('game.subtitle'));
    this.textRefs.premise?.setText(t('game.premise'));
    this.textRefs.startText?.setText(t('game.start'));
    this.textRefs.arenaText?.setText(`⚔ ${t('game.kombatArena')}`);
    this.textRefs.langText?.setText(I18nManager.getLocale() === 'es' ? 'ES | en' : 'EN | es');
    this.textRefs.controls?.setText(
      `WASD: ${t('game.controls.move')}  •  E: ${t('game.controls.inventory')}  •  F: ${t('game.controls.pickup')}  •  I: ${t('game.controls.interact')}  •  P: ${t('game.controls.party')}  •  L: ${t('game.controls.lang')}`,
    );
  }

  private startGame(): void {
    SoundManager.uiClick();
    GameState.resetNewGame(true);
    this.scene.start('WorldScene');
  }
}
