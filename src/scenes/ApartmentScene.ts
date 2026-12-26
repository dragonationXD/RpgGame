import Phaser from 'phaser';
import { TextureGenerator } from '../assets/TextureGenerator';
import { EventBus } from '../core/EventBus';
import { GameState } from '../core/GameState';
import { SoundManager } from '../core/SoundManager';
import type { NpcDefinition } from '../core/types';
import {
  APT_CLINIC_DOOR_TILE,
  APT_HEIGHT,
  APT_HEIGHT_PX,
  APT_WIDTH,
  APT_WIDTH_PX,
  buildApartmentTileGrid,
  isAptSolidTile,
} from '../data/apartmentMap';
import { APARTMENT_NPCS } from '../data/npcs';
import { tileToWorldCenter } from '../data/worldMap';
import { t } from '../i18n/I18nManager';

interface AptNpcVisual {
  def: NpcDefinition;
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  roleLabel: Phaser.GameObjects.Text;
}

/**
 * Level 1 — Squad Apartment HQ.
 * All 4 teammates (Valeria, Elena, Sofia, Viktor) wait here before deployment.
 * Dr. Clara Morales is NOT in the apartment (nor on the Valley mission); visit her
 * town Clinic via the front exit door at the bottom of the foyer.
 * Talk to Valeria Cole (Investigator) beside the briefing table to start the mission.
 */
export class ApartmentScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private walls!: Phaser.Physics.Arcade.StaticGroup;

  private keys!: {
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    i: Phaser.Input.Keyboard.Key;
  };

  private npcVisuals: AptNpcVisual[] = [];
  private clinicDoorSprite!: Phaser.GameObjects.Image;
  private clinicDoorLabel!: Phaser.GameObjects.Text;
  private promptContainer!: Phaser.GameObjects.Container;
  private promptBg!: Phaser.GameObjects.Rectangle;
  private promptText!: Phaser.GameObjects.Text;

  private currentITarget:
    | { kind: 'npc'; item: AptNpcVisual }
    | { kind: 'clinic_door'; x: number; y: number }
    | null = null;

  private modalBlocked = false;
  private isPlayerMoving = false;
  private bloodDripTimer = 0;
  private stateEmitTimer = 0;
  private lastAppearanceKey = '';
  private unsubs: Array<() => void> = [];

  constructor() {
    super('ApartmentScene');
  }

  create(): void {
    this.npcVisuals = [];
    this.modalBlocked = false;
    this.isPlayerMoving = false;
    this.bloodDripTimer = 0;
    this.lastAppearanceKey = '';

    this.cameras.main.setBackgroundColor('#0f141c');
    this.physics.world.setBounds(0, 0, APT_WIDTH_PX, APT_HEIGHT_PX);

    this.buildMap();
    this.buildFurniture();
    this.buildNpcs();
    this.buildClinicDoor();
    this.buildPlayer();
    this.buildPrompt();
    this.setupInputs();
    this.setupEvents();

    this.cameras.main.setBounds(0, 0, APT_WIDTH_PX, APT_HEIGHT_PX);
    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);

    EventBus.emit('world:started');
    EventBus.emit('state:changed');
    this.refreshLocalizedLabels();

    if (GameState.consumePendingClinicOpen()) {
      this.time.delayedCall(100, () => {
        EventBus.emit('modal:open', { type: 'npc', npcId: 'npc_doctor' });
      });
    } else if (GameState.shouldShowMedicalSheetIntroOnce()) {
      this.time.delayedCall(120, () => {
        EventBus.emit('modal:open', { type: 'medical_sheet', isIntro: true });
      });
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubs.forEach((fn) => fn());
      this.unsubs = [];
    });
  }

  private buildMap(): void {
    const grid = buildApartmentTileGrid();
    this.walls = this.physics.add.staticGroup();

    for (let y = 0; y < APT_HEIGHT; y += 1) {
      for (let x = 0; x < APT_WIDTH; x += 1) {
        const tileType = grid[y][x];
        const center = tileToWorldCenter(x, y);
        this.add.image(center.x, center.y, `tile_${tileType}`).setDepth(0);

        if (isAptSolidTile(tileType)) {
          const wall = this.walls.create(center.x, center.y, `tile_${tileType}`) as Phaser.Physics.Arcade.Image;
          wall.setDepth(1);
          wall.refreshBody();
        }
      }
    }

    // Room floor labels
    const roomLabels: Array<{ x: number; y: number; key: string }> = [
      { x: 12.5, y: 2.2, key: 'apt.room.briefing' },
      { x: 4.5, y: 2.2, key: 'apt.room.workshop' },
      { x: 20.5, y: 2.2, key: 'apt.room.kitchen' },
      { x: 4.5, y: 10.2, key: 'apt.room.bunks' },
      { x: 20.5, y: 10.2, key: 'apt.room.intel' },
    ];
    for (const lbl of roomLabels) {
      const pos = tileToWorldCenter(lbl.x, lbl.y);
      this.add
        .text(pos.x, pos.y, t(lbl.key), {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#e6edf4',
          backgroundColor: 'rgba(12, 18, 26, 0.58)',
          padding: { x: 8, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(2)
        .setData('roomKey', lbl.key);
    }
  }

  private buildFurniture(): void {
    const place = (tx: number, ty: number, key: string, depth = 3) => {
      const pos = tileToWorldCenter(tx, ty);
      this.add.image(pos.x, pos.y, key).setDepth(depth);
    };

    // Living & Briefing Room
    place(12.5, 5.2, 'apt_briefing_table', 3);
    place(12.5, 9.6, 'apt_sofa', 3);

    // Workshop (Elena)
    place(4.5, 4.3, 'apt_workbench', 3);

    // Kitchen & Supply Pantry (Sofia)
    place(20.5, 4.3, 'apt_pantry', 3);

    // Radio & Intel Study (Viktor)
    place(20.5, 11.4, 'apt_radio_desk', 3);

    // Squad Bunk Bedroom
    place(2.8, 12.2, 'apt_bed', 3);
    place(6.2, 12.2, 'apt_bed', 3);
  }

  private buildNpcs(): void {
    for (const def of APARTMENT_NPCS) {
      const pos = tileToWorldCenter(def.aptTileX!, def.aptTileY!);
      const sprite = this.add.image(pos.x, pos.y, def.spriteKey).setDepth(5);
      const label = this.add
        .text(pos.x, pos.y - 34, def.name, {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#edf4f9',
          backgroundColor: 'rgba(10, 16, 24, 0.78)',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(9);

      const isInvestigator = def.kind === 'investigator';
      const roleLabel = this.add
        .text(
          pos.x,
          pos.y + 26,
          isInvestigator ? `★ ${t(def.roleKey)}` : t(def.roleKey),
          {
            fontFamily: 'Segoe UI, system-ui, sans-serif',
            fontSize: '10px',
            color: isInvestigator ? '#ffd166' : '#57d6be',
            backgroundColor: 'rgba(10, 16, 24, 0.72)',
            padding: { x: 5, y: 1 },
          },
        )
        .setOrigin(0.5)
        .setDepth(9);

      if (isInvestigator) {
        const ring = this.add.circle(pos.x, pos.y + 10, 22, 0xffd166, 0.14).setDepth(3);
        this.tweens.add({
          targets: ring,
          scale: 1.24,
          alpha: 0.04,
          duration: 1400,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }

      this.tweens.add({
        targets: sprite,
        y: pos.y - 2,
        duration: 1200 + Math.random() * 500,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      this.npcVisuals.push({ def, sprite, label, roleLabel });
    }
  }

  private buildClinicDoor(): void {
    const pos = tileToWorldCenter(APT_CLINIC_DOOR_TILE.x, APT_CLINIC_DOOR_TILE.y);
    this.clinicDoorSprite = this.add.image(pos.x, pos.y + 8, 'apt_clinic_door').setDepth(4);
    this.clinicDoorLabel = this.add
      .text(pos.x, pos.y - 24, t('apt.clinicDoorLabel'), {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '10.5px',
        fontStyle: 'bold',
        color: '#ffb4b4',
        backgroundColor: 'rgba(60, 14, 14, 0.85)',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(9);
  }

  private buildPlayer(): void {
    const key = TextureGenerator.refreshPlayerTexture(
      this,
      GameState.permanentLosses,
      GameState.prostheticLimbs,
    );
    this.lastAppearanceKey = this.getAppearanceSignature();
    this.player = this.physics.add.sprite(GameState.playerX, GameState.playerY, key);
    this.player.setDepth(6);
    this.player.setCollideWorldBounds(true);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(28, 22);
    body.setOffset(10, 22);
    this.physics.add.collider(this.player, this.walls);
  }

  private getAppearanceSignature(): string {
    const l = GameState.permanentLosses;
    return `${l.lostLimbs.slice().sort().join(',')}|${l.lostEyes.slice().sort().join(',')}|${GameState.prostheticLimbs.slice().sort().join(',')}`;
  }

  private syncPlayerAppearance(): void {
    const sig = this.getAppearanceSignature();
    if (sig === this.lastAppearanceKey) return;
    this.lastAppearanceKey = sig;
    const key = TextureGenerator.refreshPlayerTexture(
      this,
      GameState.permanentLosses,
      GameState.prostheticLimbs,
    );
    this.player.setTexture(key);
  }

  private buildPrompt(): void {
    this.promptBg = this.add
      .rectangle(0, 0, 180, 28, 0x0b121a, 0.92)
      .setStrokeStyle(1.5, 0x57d6be, 0.85);
    this.promptText = this.add
      .text(0, 0, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#edf4f9',
      })
      .setOrigin(0.5);
    this.promptContainer = this.add.container(0, 0, [this.promptBg, this.promptText]);
    this.promptContainer.setDepth(20).setVisible(false);
  }

  private setupInputs(): void {
    const kb = this.input.keyboard;
    if (!kb) return;
    this.keys = {
      w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      down: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
      left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      i: kb.addKey(Phaser.Input.Keyboard.KeyCodes.I),
    };
    this.keys.i.on('down', () => this.handleIKey());
  }

  private setupEvents(): void {
    this.unsubs.push(
      EventBus.on('modal:open', () => {
        this.modalBlocked = true;
        (this.player.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
      }),
    );

    this.unsubs.push(
      EventBus.on('modal:close', () => {
        this.modalBlocked = false;
      }),
    );

    this.unsubs.push(
      EventBus.on('locale:changed', () => {
        this.refreshLocalizedLabels();
      }),
    );

    this.unsubs.push(
      EventBus.on('state:changed', () => {
        this.syncPlayerAppearance();
      }),
    );

    this.unsubs.push(
      EventBus.on('mission:deploy', () => {
        SoundManager.rescue();
        GameState.deployToValley();
        EventBus.emit('toast:show', {
          message: t('toast.missionDeployed'),
          kind: 'success',
          durationMs: 4200,
        });
        this.scene.start('WorldScene');
      }),
    );

    this.unsubs.push(
      EventBus.on('doctor:start', () => {
        this.modalBlocked = true;
        (this.player.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
        GameState.inDoctorMinigame = true;
        EventBus.emit('state:changed');
        this.scene.pause('ApartmentScene');
        this.scene.launch('DoctorMinigameScene');
      }),
    );

    this.unsubs.push(
      EventBus.on('doctor:complete', (result) => {
        if (result.patientDied) {
          GameState.inDoctorMinigame = false;
          this.scene.resume('ApartmentScene');
          EventBus.emit('toast:show', {
            message: t('toast.surgeryDeath'),
            kind: 'error',
            durationMs: 4600,
          });
          GameState.resetNewGame(true);
          this.scene.restart();
          return;
        }
        GameState.applyDoctorResult(result);
        this.lastAppearanceKey = '';
        this.syncPlayerAppearance();
        this.modalBlocked = false;
        this.scene.resume('ApartmentScene');

        const lossLabels: string[] = [
          ...result.lostEyes.map((e) => t(`loss.${e}`)),
          ...result.lostLimbs.map((l) => t(`loss.${l}`)),
        ];
        if (result.lostTeethGained > 0) {
          lossLabels.push(t('loss.teethCount', { count: result.lostTeethGained }));
        }
        if (result.aborted) {
          if (lossLabels.length > 0) {
            EventBus.emit('toast:show', {
              message: t('toast.abortedWithLosses', { losses: lossLabels.join(', ') }),
              kind: 'error',
              durationMs: 5000,
            });
          } else {
            EventBus.emit('toast:show', { message: t('toast.healedAborted'), kind: 'warn' });
          }
        } else if (result.failed) {
          EventBus.emit('toast:show', { message: t('toast.healedFailed'), kind: 'error' });
        } else if (lossLabels.length > 0) {
          EventBus.emit('toast:show', {
            message: t('toast.healedWithLosses', {
              grade: result.grade,
              hp: result.hpRestored,
              losses: lossLabels.join(', '),
            }),
            kind: 'error',
            durationMs: 5000,
          });
        } else {
          EventBus.emit('toast:show', {
            message: t('toast.healedComplete', {
              grade: result.grade,
              hp: result.hpRestored,
              cured: result.curedInjuryIds.length,
            }),
            kind: 'success',
            durationMs: 4200,
          });
        }
      }),
    );

    this.unsubs.push(
      EventBus.on('game:restart', () => {
        GameState.resetNewGame(true);
        this.scene.restart();
      }),
    );
  }

  private refreshLocalizedLabels(): void {
    for (const v of this.npcVisuals) {
      const isInv = v.def.kind === 'investigator';
      v.roleLabel.setText(isInv ? `★ ${t(v.def.roleKey)}` : t(v.def.roleKey));
    }
    this.clinicDoorLabel.setText(t('apt.clinicDoorLabel'));
    this.children.each((child) => {
      const roomKey = child.getData('roomKey') as string | undefined;
      if (roomKey && child instanceof Phaser.GameObjects.Text) {
        child.setText(t(roomKey));
      }
    });
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;
    if (this.modalBlocked || GameState.inDoctorMinigame) {
      this.promptContainer.setVisible(false);
      return;
    }

    this.updateMovement(dt);
    this.updateFieldBleeding(dt);
    this.updateProximityTargets();

    GameState.playerX = this.player.x;
    GameState.playerY = this.player.y;

    this.stateEmitTimer += dt;
    if (this.stateEmitTimer >= 0.25) {
      this.stateEmitTimer = 0;
      EventBus.emit('state:changed');
    }
  }

  private updateMovement(dt: number): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    let vx = 0;
    let vy = 0;
    if (this.keys.a.isDown || this.keys.left.isDown) vx -= 1;
    if (this.keys.d.isDown || this.keys.right.isDown) vx += 1;
    if (this.keys.w.isDown || this.keys.up.isDown) vy -= 1;
    if (this.keys.s.isDown || this.keys.down.isDown) vy += 1;

    const speed = 215 * GameState.getMovementSpeedMultiplier();
    if (vx !== 0 || vy !== 0) {
      this.isPlayerMoving = true;
      const len = Math.hypot(vx, vy);
      body.setVelocity((vx / len) * speed, (vy / len) * speed);
      this.player.setFlipX(vx < 0);
      this.player.setRotation(Math.sin(this.time.now * 0.015) * 0.04);
      GameState.restoreStaminaPassive(14 * dt);
    } else {
      this.isPlayerMoving = false;
      body.setVelocity(0, 0);
      this.player.setRotation(0);
      GameState.restoreStaminaPassive(24 * dt);
    }
  }

  private updateFieldBleeding(dt: number): void {
    const healthTick = GameState.tickFieldHealth(dt, this.isPlayerMoving);

    for (const inj of healthTick.newlyScarredInjuries) {
      SoundManager.medicalSuccess();
      EventBus.emit('toast:show', {
        message: t('toast.woundScarred', { injury: t(`injury.${inj.type}`) }),
        kind: 'info',
        durationMs: 3600,
      });
    }
    for (const part of healthTick.newlyScarredLimbs) {
      SoundManager.medicalSuccess();
      EventBus.emit('toast:show', {
        message: t('toast.stumpScarred', { part: t(`loss.${part}`) }),
        kind: 'info',
        durationMs: 3800,
      });
    }

    if (GameState.health.getActiveBleedCount(GameState.injuries, GameState.limbBleeds) > 0) {
      this.bloodDripTimer += dt;
      if (this.bloodDripTimer >= 0.55) {
        this.bloodDripTimer = 0;
        const jx = (Math.random() - 0.5) * 14;
        const drop = this.add
          .circle(this.player.x + jx, this.player.y + 14, 2.5 + Math.random() * 1.5, 0xa81616, 0.85)
          .setDepth(2);
        this.tweens.add({
          targets: drop,
          alpha: 0,
          scale: 0.7,
          duration: 2200,
          onComplete: () => drop.destroy(),
        });
      }
    } else {
      this.bloodDripTimer = 0;
    }

    if (healthTick.died) {
      const bloodPercent = GameState.getBloodPercent();
      SoundManager.flatline();
      this.cameras.main.flash(320, 180, 18, 18);
      EventBus.emit('toast:show', {
        message: t('toast.bloodDeath', { pct: bloodPercent }),
        kind: 'error',
        durationMs: 4800,
      });
      EventBus.emit('modal:open', { type: 'blood_death', bloodPercent });
    }
  }

  private updateProximityTargets(): void {
    const px = this.player.x;
    const py = this.player.y;
    let best: typeof this.currentITarget = null;
    let bestDist = Infinity;

    for (const v of this.npcVisuals) {
      const d = Phaser.Math.Distance.Between(px, py, v.sprite.x, v.sprite.y);
      if (d < 92 && d < bestDist) {
        bestDist = d;
        best = { kind: 'npc', item: v };
      }
    }

    const doorDist = Phaser.Math.Distance.Between(
      px,
      py,
      this.clinicDoorSprite.x,
      this.clinicDoorSprite.y,
    );
    if (doorDist < 88 && doorDist < bestDist) {
      best = {
        kind: 'clinic_door',
        x: this.clinicDoorSprite.x,
        y: this.clinicDoorSprite.y,
      };
    }

    this.currentITarget = best;

    if (!best) {
      this.promptContainer.setVisible(false);
      return;
    }

    if (best.kind === 'npc') {
      this.showPrompt(
        best.item.sprite.x,
        best.item.sprite.y - 54,
        `[I] ${t('prompt.interactNpc', { name: best.item.def.name })}`,
      );
    } else {
      this.showPrompt(best.x, best.y - 44, `[I] ${t('prompt.clinicDoor')}`);
    }
  }

  private showPrompt(x: number, y: number, text: string): void {
    this.promptText.setText(text);
    const width = Math.max(120, this.promptText.width + 18);
    this.promptBg.setSize(width, 28);
    this.promptContainer.setPosition(x, y);
    this.promptContainer.setVisible(true);
  }

  private handleIKey(): void {
    if (this.modalBlocked || GameState.inDoctorMinigame || !this.currentITarget) return;
    SoundManager.uiClick();

    if (this.currentITarget.kind === 'npc') {
      EventBus.emit('modal:open', { type: 'npc', npcId: this.currentITarget.item.def.id });
    } else {
      EventBus.emit('modal:open', { type: 'npc', npcId: 'npc_doctor' });
    }
  }
}
