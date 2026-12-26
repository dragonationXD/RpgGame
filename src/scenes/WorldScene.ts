import Phaser from 'phaser';
import { TextureGenerator } from '../assets/TextureGenerator';
import { EventBus } from '../core/EventBus';
import { GameState } from '../core/GameState';
import { SoundManager } from '../core/SoundManager';
import type {
  AllergenPatchDef,
  ClueNodeDef,
  HazardDef,
  NpcDefinition,
  ObstacleDef,
  WorldEnemyDef,
  WorldPickupDef,
} from '../core/types';
import { getAllergenDef } from '../data/allergies';
import { getFighterDef, WORLD_ENEMIES } from '../data/enemies';
import { getItemDef } from '../data/items';
import { FIELD_MISSION_NPCS } from '../data/npcs';
import {
  buildWorldTileGrid,
  CLUE_NODES,
  getZoneAtTile,
  isSolidTile,
  MAP_HEIGHT,
  MAP_WIDTH,
  RESCUED_CAMP_SLOTS,
  SQUAD_VAN_TILE,
  tileToWorldCenter,
  WORLD_ALLERGEN_PATCHES,
  WORLD_HAZARDS,
  WORLD_HEIGHT_PX,
  WORLD_OBSTACLES,
  WORLD_PICKUPS,
  WORLD_WIDTH_PX,
  worldToTile,
} from '../data/worldMap';
import { t } from '../i18n/I18nManager';

interface WorldPickupSprite {
  def: WorldPickupDef;
  sprite: Phaser.GameObjects.Image;
}

interface WorldObstacleSprite {
  def: ObstacleDef;
  sprite: Phaser.Physics.Arcade.Image;
}

interface WorldClueSprite {
  def: ClueNodeDef;
  sprite: Phaser.GameObjects.Image;
}

interface WorldPersonSprite {
  personId: string;
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
}

interface WorldNpcSprite {
  def: NpcDefinition;
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  roleLabel: Phaser.GameObjects.Text;
}

interface WorldHazardVisual {
  def: HazardDef;
  base: Phaser.GameObjects.Image;
  pulse: Phaser.GameObjects.Arc;
  active: boolean;
}

interface WorldAllergenVisual {
  def: AllergenPatchDef;
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
}

interface WorldEnemySprite {
  def: WorldEnemyDef;
  sprite: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
  roleLabel: Phaser.GameObjects.Text;
  homeX: number;
  homeY: number;
  phase: number;
}

export class WorldScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private solidWalls!: Phaser.Physics.Arcade.StaticGroup;
  private obstacleGroup!: Phaser.Physics.Arcade.StaticGroup;

  private keys!: {
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    f: Phaser.Input.Keyboard.Key;
    i: Phaser.Input.Keyboard.Key;
  };

  private npcSprites: WorldNpcSprite[] = [];
  private personSprites: WorldPersonSprite[] = [];
  private pickupSprites: WorldPickupSprite[] = [];
  private obstacleSprites: WorldObstacleSprite[] = [];
  private clueSprites: WorldClueSprite[] = [];
  private hazardVisuals: WorldHazardVisual[] = [];
  private allergenVisuals: WorldAllergenVisual[] = [];
  private enemySprites: WorldEnemySprite[] = [];

  private promptContainer!: Phaser.GameObjects.Container;
  private promptBg!: Phaser.GameObjects.Rectangle;
  private promptText!: Phaser.GameObjects.Text;
  private laborBarBg!: Phaser.GameObjects.Rectangle;
  private laborBarFill!: Phaser.GameObjects.Rectangle;

  private clearingObstacle: {
    target: WorldObstacleSprite;
    elapsed: number;
    duration: number;
  } | null = null;

  private currentFTarget:
    | { kind: 'pickup'; item: WorldPickupSprite }
    | { kind: 'obstacle'; item: WorldObstacleSprite }
    | null = null;

  private squadVanSprite?: Phaser.GameObjects.Image;
  private squadVanLabel?: Phaser.GameObjects.Text;

  private currentITarget:
    | { kind: 'npc'; item: WorldNpcSprite }
    | { kind: 'person'; personId: string; x: number; y: number; name: string }
    | { kind: 'clue'; item: WorldClueSprite }
    | { kind: 'enemy'; item: WorldEnemySprite }
    | { kind: 'van'; x: number; y: number }
    | null = null;

  private modalBlocked = false;
  private combatCooldownUntil = 0;
  private lastHazardHitTime = 0;
  private lastAllergyHitTime = 0;
  private stateEmitTimer = 0;
  private lastAppearanceKey = '';
  private isPlayerMoving = false;
  private bloodDripTimer = 0;
  private unsubs: Array<() => void> = [];

  constructor() {
    super('WorldScene');
  }

  create(): void {
    this.npcSprites = [];
    this.personSprites = [];
    this.pickupSprites = [];
    this.obstacleSprites = [];
    this.clueSprites = [];
    this.hazardVisuals = [];
    this.allergenVisuals = [];
    this.enemySprites = [];
    this.clearingObstacle = null;
    this.modalBlocked = false;
    this.combatCooldownUntil = 0;
    this.isPlayerMoving = false;
    this.bloodDripTimer = 0;

    this.physics.world.setBounds(0, 0, WORLD_WIDTH_PX, WORLD_HEIGHT_PX);

    this.buildMap();
    this.buildCampLandmarks();
    this.buildNpcs();
    this.buildPickups();
    this.buildClues();
    this.buildObstacles();
    this.buildHazards();
    this.buildAllergenPatches();
    this.buildEnemies();
    this.buildMissingPersons();
    this.buildPlayer();
    this.buildWorldPrompts();
    this.setupInputs();
    this.setupEvents();

    // Smooth camera follow (Phaser 4.3.0 frame-rate independent lerp)
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH_PX, WORLD_HEIGHT_PX);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);

    EventBus.emit('world:started');
    EventBus.emit('state:changed');
    this.refreshLocalizedLabels();

    if (GameState.shouldShowMedicalSheetIntroOnce()) {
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
    const grid = buildWorldTileGrid();
    this.solidWalls = this.physics.add.staticGroup();

    for (let y = 0; y < MAP_HEIGHT; y += 1) {
      for (let x = 0; x < MAP_WIDTH; x += 1) {
        const tileType = grid[y][x];
        const center = tileToWorldCenter(x, y);
        this.add.image(center.x, center.y, `tile_${tileType}`).setDepth(0);

        if (isSolidTile(tileType)) {
          const wall = this.solidWalls.create(center.x, center.y, `tile_${tileType}`) as Phaser.Physics.Arcade.Image;
          wall.setDepth(1);
          wall.refreshBody();
        }
      }
    }

    // Subtle zone signposts painted on ground
    const labels: Array<{ x: number; y: number; key: string }> = [
      { x: 29, y: 18, key: 'zone.base_camp' },
      { x: 13, y: 15, key: 'zone.sunken_highway' },
      { x: 46, y: 17, key: 'zone.rusted_foundry' },
      { x: 13, y: 31, key: 'zone.whispering_pines' },
      { x: 47, y: 36, key: 'zone.dead_signal_ridge' },
      { x: 46, y: 5, key: 'zone.quarry_overlook' },
    ];
    for (const lbl of labels) {
      const pos = tileToWorldCenter(lbl.x, lbl.y);
      this.add
        .text(pos.x, pos.y, t(lbl.key), {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontSize: '12px',
          color: '#dce9f2',
          backgroundColor: 'rgba(12,18,26,0.55)',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(2)
        .setData('zoneKey', lbl.key);
    }
  }

  private buildCampLandmarks(): void {
    const supplyPos = tileToWorldCenter(25, 23.6);
    this.add.image(supplyPos.x, supplyPos.y, 'tent_camp').setDepth(2);

    const mechPos = tileToWorldCenter(31, 18.6);
    this.add.image(mechPos.x, mechPos.y, 'tent_camp').setDepth(2);

    const intelPos = tileToWorldCenter(33, 23.6);
    this.add.image(intelPos.x, intelPos.y, 'tent_camp').setDepth(2);

    // Squad Transport Van (returns to Apartment HQ or Dr. Morales' Clinic in town)
    const vanPos = tileToWorldCenter(SQUAD_VAN_TILE.x, SQUAD_VAN_TILE.y);
    this.squadVanSprite = this.add.image(vanPos.x, vanPos.y, 'squad_van').setDepth(4);
    this.squadVanLabel = this.add
      .text(vanPos.x, vanPos.y - 38, t('van.label'), {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffd166',
        backgroundColor: 'rgba(10, 16, 24, 0.8)',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(9);
  }

  private buildNpcs(): void {
    for (const def of FIELD_MISSION_NPCS) {
      const pos = tileToWorldCenter(def.tileX, def.tileY);

      // Subtle scanning ring indicating teammate is actively investigating this zone
      const scanRing = this.add.circle(pos.x, pos.y + 8, 22, 0x57d6be, 0.14).setDepth(3);
      scanRing.setStrokeStyle(1.5, 0x57d6be, 0.5);
      this.tweens.add({
        targets: scanRing,
        scale: 1.45,
        alpha: 0.03,
        duration: 1650,
        repeat: -1,
        ease: 'Sine.easeOut',
      });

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

      const roleLabel = this.add
        .text(pos.x, pos.y + 26, `🔍 ${t('npc.field.investigatingTag')}`, {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontSize: '10px',
          color: '#57d6be',
          backgroundColor: 'rgba(10, 16, 24, 0.72)',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5)
        .setDepth(9);

      this.tweens.add({
        targets: sprite,
        y: pos.y - 2,
        duration: 1300 + Math.random() * 500,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      this.npcSprites.push({ def, sprite, label, roleLabel });
    }
  }

  private buildPickups(): void {
    for (const def of WORLD_PICKUPS) {
      if (GameState.collectedPickupIds.has(def.id)) continue;
      const pos = tileToWorldCenter(def.tileX, def.tileY);
      const sprite = this.add.image(pos.x, pos.y, def.spriteKey).setDepth(3);
      this.tweens.add({
        targets: sprite,
        y: pos.y - 4,
        duration: 950 + Math.random() * 400,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.pickupSprites.push({ def, sprite });
    }
  }

  private buildClues(): void {
    for (const def of CLUE_NODES) {
      if (GameState.discoveredCluePersonIds.has(def.personId)) continue;
      const pos = tileToWorldCenter(def.tileX, def.tileY);
      const sprite = this.add.image(pos.x, pos.y, 'clue_marker').setDepth(3);
      this.tweens.add({
        targets: sprite,
        scale: 1.15,
        alpha: 0.72,
        duration: 850,
        yoyo: true,
        repeat: -1,
      });
      this.clueSprites.push({ def, sprite });
    }
  }

  private buildObstacles(): void {
    this.obstacleGroup = this.physics.add.staticGroup();
    for (const def of WORLD_OBSTACLES) {
      if (GameState.clearedObstacleIds.has(def.id)) continue;
      const pos = tileToWorldCenter(def.tileX, def.tileY);
      const sprite = this.obstacleGroup.create(
        pos.x,
        pos.y,
        `obstacle_${def.kind}`,
      ) as Phaser.Physics.Arcade.Image;
      sprite.setDepth(4);
      sprite.refreshBody();
      this.obstacleSprites.push({ def, sprite });
    }
  }

  private buildHazards(): void {
    for (const def of WORLD_HAZARDS) {
      const pos = tileToWorldCenter(def.tileX, def.tileY);
      const base = this.add.image(pos.x, pos.y, 'hazard_steam').setDepth(2);
      const pulse = this.add
        .circle(pos.x, pos.y, 18, def.kind === 'steam' ? 0xf28b50 : 0xf5d65c, 0.08)
        .setDepth(3);
      this.hazardVisuals.push({ def, base, pulse, active: false });
    }
  }

  private buildAllergenPatches(): void {
    for (const def of WORLD_ALLERGEN_PATCHES) {
      const pos = tileToWorldCenter(def.tileX, def.tileY);
      const allergen = getAllergenDef(def.allergenId);
      const sprite = this.add
        .image(pos.x, pos.y, `allergen_${def.allergenId}`)
        .setDepth(2)
        .setAlpha(0.88);
      this.tweens.add({
        targets: sprite,
        scale: 1.12,
        alpha: 0.65,
        duration: 1400 + Math.random() * 500,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      const label = this.add
        .text(pos.x, pos.y + 24, t(allergen.nameKey), {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontSize: '9px',
          color: allergen.color,
          backgroundColor: 'rgba(10,16,24,0.68)',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5)
        .setDepth(4);
      this.allergenVisuals.push({ def, sprite, label });
    }
  }

  private buildEnemies(): void {
    for (const def of WORLD_ENEMIES) {
      if (GameState.defeatedEnemyIds.has(def.id)) continue;
      const fighterDef = getFighterDef(def.id);
      const pos = tileToWorldCenter(def.tileX, def.tileY);

      const ring = this.add
        .circle(pos.x, pos.y + 8, 22, 0xef4444, 0.16)
        .setStrokeStyle(2, 0xef4444, 0.72)
        .setDepth(3);
      const sprite = this.add
        .image(pos.x, pos.y, fighterDef.spriteKey)
        .setDepth(5);
      const label = this.add
        .text(pos.x, pos.y - 34, t(fighterDef.nameKey).toUpperCase(), {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#fef08a',
          backgroundColor: 'rgba(69, 10, 10, 0.85)',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(9);
      const roleLabel = this.add
        .text(pos.x, pos.y + 26, `⚔ ${t(fighterDef.titleKey)}`, {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontSize: '10px',
          color: '#fca5a5',
          backgroundColor: 'rgba(10, 16, 24, 0.7)',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5)
        .setDepth(9);

      this.enemySprites.push({
        def,
        sprite,
        ring,
        label,
        roleLabel,
        homeX: pos.x,
        homeY: pos.y,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private buildMissingPersons(): void {
    const records = GameState.investigation.getRecords();
    records.forEach((rec, index) => {
      const isRescued = rec.status === 'rescued';
      const tile = isRescued
        ? RESCUED_CAMP_SLOTS[index % RESCUED_CAMP_SLOTS.length]
        : { tileX: rec.tileX, tileY: rec.tileY };
      const pos = tileToWorldCenter(tile.tileX, tile.tileY);

      const spriteKey = rec.fate === 'alive' ? 'person_alive' : 'person_deceased';
      const sprite = this.add.image(pos.x, pos.y, spriteKey).setDepth(5);
      if (rec.status === 'recovered') {
        sprite.setAlpha(0.55);
      }

      const label = this.add
        .text(pos.x, pos.y - 32, rec.name, {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: rec.fate === 'alive' ? '#a6f2c0' : '#dcc8ff',
          backgroundColor: 'rgba(10, 16, 24, 0.72)',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(9);

      if (rec.fate === 'alive') {
        this.tweens.add({
          targets: sprite,
          y: pos.y - 3,
          duration: 1100,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }

      this.personSprites.push({ personId: rec.id, sprite, label });
    });
  }

  private getAppearanceKey(): string {
    return [
      ...GameState.permanentLosses.lostEyes,
      '|',
      ...GameState.permanentLosses.lostLimbs,
      '|',
      ...GameState.prostheticLimbs,
    ].join(',');
  }

  private syncPlayerAppearance(): void {
    const key = this.getAppearanceKey();
    if (key === this.lastAppearanceKey) return;
    this.lastAppearanceKey = key;
    const texKey = TextureGenerator.refreshPlayerTexture(
      this,
      GameState.permanentLosses,
      GameState.prostheticLimbs,
    );
    this.player?.setTexture(texKey);
  }

  private buildPlayer(): void {
    this.lastAppearanceKey = this.getAppearanceKey();
    const texKey = TextureGenerator.refreshPlayerTexture(
      this,
      GameState.permanentLosses,
      GameState.prostheticLimbs,
    );
    this.player = this.physics.add
      .sprite(GameState.playerX, GameState.playerY, texKey)
      .setDepth(6);
    this.player.setCollideWorldBounds(true);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(28, 22);
    body.setOffset(10, 22);

    this.physics.add.collider(this.player, this.solidWalls);
    this.physics.add.collider(this.player, this.obstacleGroup);
  }

  private buildWorldPrompts(): void {
    this.promptBg = this.add.rectangle(0, 0, 160, 28, 0x0c131c, 0.92).setStrokeStyle(1.5, 0x57d6be, 0.85);
    this.promptText = this.add
      .text(0, 0, '', {
        fontFamily: 'Segoe UI, system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#edf4f9',
      })
      .setOrigin(0.5);

    this.promptContainer = this.add
      .container(0, 0, [this.promptBg, this.promptText])
      .setDepth(20)
      .setVisible(false);

    this.laborBarBg = this.add
      .rectangle(0, 0, 56, 8, 0x0c131c, 0.9)
      .setStrokeStyle(1, 0xffffff, 0.5)
      .setDepth(21)
      .setVisible(false);
    this.laborBarFill = this.add
      .rectangle(0, 0, 0, 6, 0xf2b450, 1)
      .setOrigin(0, 0.5)
      .setDepth(22)
      .setVisible(false);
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
      f: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F),
      i: kb.addKey(Phaser.Input.Keyboard.KeyCodes.I),
    };

    this.keys.f.on('down', () => this.handleFKey());
    this.keys.i.on('down', () => this.handleIKey());
  }

  private setupEvents(): void {
    this.unsubs.push(
      EventBus.on('modal:open', () => {
        this.modalBlocked = true;
        this.clearingObstacle = null;
        this.hideLaborBar();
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
      EventBus.on('person:resolved', ({ personId }) => {
        this.refreshPersonVisual(personId);
      }),
    );

    this.unsubs.push(
      EventBus.on('clue:discovered', ({ personId }) => {
        const idx = this.clueSprites.findIndex((c) => c.def.personId === personId);
        if (idx >= 0) {
          this.clueSprites[idx].sprite.destroy();
          this.clueSprites.splice(idx, 1);
        }
      }),
    );

    this.unsubs.push(
      EventBus.on('doctor:start', () => {
        this.modalBlocked = true;
        this.clearingObstacle = null;
        this.hideLaborBar();
        (this.player.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
        GameState.inDoctorMinigame = true;
        EventBus.emit('state:changed');
        this.scene.pause('WorldScene');
        this.scene.launch('DoctorMinigameScene');
      }),
    );

    this.unsubs.push(
      EventBus.on('doctor:complete', (result) => {
        if (result.patientDied) {
          GameState.inDoctorMinigame = false;
          this.scene.resume('WorldScene');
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
        this.scene.resume('WorldScene');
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
      EventBus.on('combat:start', (data) => {
        if (GameState.inCombat) return;
        this.modalBlocked = true;
        this.clearingObstacle = null;
        this.hideLaborBar();
        (this.player.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
        GameState.inCombat = true;
        EventBus.emit('state:changed');
        this.scene.pause('WorldScene');
        this.scene.launch('CombatScene', data);
      }),
    );

    this.unsubs.push(
      EventBus.on('combat:complete', (result) => {
        const { died } = GameState.applyCombatResult(result);
        this.combatCooldownUntil = this.time.now + 2600;
        this.modalBlocked = false;
        this.scene.resume('WorldScene');

        const fighterName = t(getFighterDef(result.enemyId).nameKey);
        if (died) {
          this.handleBloodLossDeath();
          return;
        }
        if (result.won) {
          const idx = this.enemySprites.findIndex((e) => e.def.id === result.enemyId);
          if (idx >= 0) {
            const e = this.enemySprites[idx];
            e.sprite.destroy();
            e.ring.destroy();
            e.label.destroy();
            e.roleLabel.destroy();
            this.enemySprites.splice(idx, 1);
          }
          SoundManager.rescue();
          const key = result.weaknessesHit >= 2 ? 'toast.combatWinTactical' : 'toast.combatWin';
          EventBus.emit('toast:show', {
            message: t(key, {
              name: fighterName,
              credits: result.rewardCredits,
            }),
            kind: 'success',
            durationMs: 4400,
          });
        } else if (result.fled) {
          EventBus.emit('toast:show', {
            message: t('toast.combatRetreat', { name: fighterName }),
            kind: 'warn',
            durationMs: 3600,
          });
        }
      }),
    );

    this.unsubs.push(
      EventBus.on('mission:return_apartment', (payload) => {
        GameState.returnToApartment(Boolean(payload?.openClinic));
        this.scene.start('ApartmentScene');
      }),
    );

    this.unsubs.push(
      EventBus.on('game:restart', () => {
        GameState.resetNewGame(true);
        this.scene.start('ApartmentScene');
      }),
    );
  }

  private refreshLocalizedLabels(): void {
    for (const npc of this.npcSprites) {
      npc.roleLabel.setText(`🔍 ${t('npc.field.investigatingTag')}`);
    }
    this.squadVanLabel?.setText(t('van.label'));
    for (const alg of this.allergenVisuals) {
      alg.label.setText(t(getAllergenDef(alg.def.allergenId).nameKey));
    }
    for (const en of this.enemySprites) {
      const fDef = getFighterDef(en.def.id);
      en.label.setText(t(fDef.nameKey).toUpperCase());
      en.roleLabel.setText(`⚔ ${t(fDef.titleKey)}`);
    }
    this.children.each((child) => {
      const zoneKey = child.getData('zoneKey') as string | undefined;
      if (zoneKey && child instanceof Phaser.GameObjects.Text) {
        child.setText(t(zoneKey));
      }
    });
  }

  private refreshPersonVisual(personId: string): void {
    const rec = GameState.investigation.getRecord(personId);
    const visual = this.personSprites.find((p) => p.personId === personId);
    if (!rec || !visual) return;

    if (rec.status === 'rescued') {
      const index = Math.max(0, GameState.investigation.getRecords().findIndex((r) => r.id === personId));
      const campSlot = RESCUED_CAMP_SLOTS[index % RESCUED_CAMP_SLOTS.length];
      const pos = tileToWorldCenter(campSlot.tileX, campSlot.tileY);
      this.tweens.killTweensOf(visual.sprite);
      visual.sprite.setPosition(pos.x, pos.y);
      visual.label.setPosition(pos.x, pos.y - 32);
      visual.sprite.setAlpha(1);
    } else if (rec.status === 'recovered') {
      visual.sprite.setAlpha(0.5);
    }
  }

  update(time: number, delta: number): void {
    const dt = delta / 1000;
    this.updateHazards(time);

    if (this.modalBlocked || GameState.inDoctorMinigame || GameState.inCombat) {
      this.promptContainer.setVisible(false);
      return;
    }

    this.updateMovement(dt);
    this.updateFieldBleeding(dt);
    this.updateEnemies(time, dt);
    this.updateAllergenExposure(time);
    this.updateLaborProgress(dt);
    this.updateProximityTargets();

    // Sync world position & zone to GameState periodically
    GameState.playerX = this.player.x;
    GameState.playerY = this.player.y;
    const { tileX, tileY } = worldToTile(this.player.x, this.player.y);
    const zone = getZoneAtTile(tileX, tileY);
    if (zone !== GameState.currentZone) {
      GameState.currentZone = zone;
      EventBus.emit('state:changed');
    }

    this.stateEmitTimer += dt;
    if (this.stateEmitTimer >= 0.25) {
      this.stateEmitTimer = 0;
      EventBus.emit('state:changed');
    }
  }

  private updateMovement(dt: number): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;

    if (this.clearingObstacle) {
      body.setVelocity(0, 0);
      this.isPlayerMoving = false;
      return;
    }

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
      // Slight regen even when walking in Base Camp
      if (GameState.currentZone === 'base_camp') {
        GameState.restoreStaminaPassive(14 * dt);
      }
    } else {
      this.isPlayerMoving = false;
      body.setVelocity(0, 0);
      this.player.setRotation(0);
      const regen = GameState.currentZone === 'base_camp' ? 24 : 9;
      GameState.restoreStaminaPassive(regen * dt);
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
      this.handleBloodLossDeath();
    }
  }

  private updateEnemies(time: number, dt: number): void {
    for (const en of this.enemySprites) {
      en.phase += dt * 1.15;
      const nx = en.homeX + Math.sin(en.phase) * en.def.patrolRadiusPx;
      const ny = en.homeY + Math.cos(en.phase * 0.65) * 14;
      en.sprite.setFlipX(Math.cos(en.phase) < 0);
      en.sprite.setPosition(nx, ny);
      en.ring.setPosition(nx, ny + 8);
      en.ring.setScale(0.95 + Math.sin(time * 0.008) * 0.14);
      en.label.setPosition(nx, ny - 34);
      en.roleLabel.setPosition(nx, ny + 26);

      if (time >= this.combatCooldownUntil) {
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, nx, ny);
        if (dist < 46) {
          EventBus.emit('combat:start', {
            mode: 'rpg',
            enemyId: en.def.id,
            zoneId: en.def.zoneId,
          });
          return;
        }
      }
    }
  }

  private updateHazards(time: number): void {
    for (const hv of this.hazardVisuals) {
      const cycle = (time + hv.def.phaseOffsetMs) % hv.def.intervalMs;
      const isActive = cycle > hv.def.intervalMs * 0.62;
      hv.active = isActive;

      if (isActive) {
        hv.pulse.setRadius(26 + Math.sin(time * 0.03) * 4);
        hv.pulse.setFillStyle(hv.def.kind === 'steam' ? 0xf26b4e : 0xf5d65c, 0.42);
      } else {
        hv.pulse.setRadius(14);
        hv.pulse.setFillStyle(hv.def.kind === 'steam' ? 0xf28b50 : 0xf5d65c, 0.1);
      }

      if (
        !this.modalBlocked &&
        !GameState.inDoctorMinigame &&
        isActive &&
        time - this.lastHazardHitTime > 1500
      ) {
        const dist = Phaser.Math.Distance.Between(
          this.player.x,
          this.player.y,
          hv.base.x,
          hv.base.y,
        );
        if (dist < 38) {
          this.lastHazardHitTime = time;
          this.applyHazardHit(hv.def);
        }
      }
    }
  }

  private updateAllergenExposure(time: number): void {
    if (time - this.lastAllergyHitTime < 2500) return;

    for (const av of this.allergenVisuals) {
      if (!GameState.allergy.isAllergicTo(av.def.allergenId)) continue;
      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        av.sprite.x,
        av.sprite.y,
      );
      if (dist < 34) {
        this.lastAllergyHitTime = time;
        const allergenDef = getAllergenDef(av.def.allergenId);
        const res = GameState.triggerAllergicReaction(av.def.allergenId);
        if (res.triggered) {
          SoundManager.allergyAlert();
          this.player.setTint(0xff9ad5);
          this.time.delayedCall(500, () => this.player.clearTint());
          this.cameras.main.shake(170, 0.008);
          this.cameras.main.flash(180, 190, 60, 190);
          if (res.died) {
            this.handleBloodLossDeath();
          } else {
            EventBus.emit('toast:show', {
              message: t('toast.allergicReaction', {
                allergen: t(allergenDef.nameKey),
                damage: res.damage,
                stamina: res.staminaLoss,
                body: t(`injury.${allergenDef.bodyInjury}`),
                face: t(`injury.${allergenDef.faceInjury}`),
              }),
              kind: 'error',
              durationMs: 4400,
            });
          }
        }
        return;
      }
    }
  }

  private handleBloodLossDeath(): void {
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

  private applyHazardHit(def: HazardDef): void {
    SoundManager.injury();
    this.cameras.main.shake(180, 0.008);
    this.cameras.main.flash(140, 180, 40, 40);
    const res = GameState.damagePlayer(def.damage, def.injuryType);
    if (res.died) {
      this.handleBloodLossDeath();
    } else {
      EventBus.emit('toast:show', {
        message: t('toast.hazardHit', {
          damage: def.damage,
          injury: t(`injury.${def.injuryType}`),
        }),
        kind: 'error',
      });
    }
  }

  private updateProximityTargets(): void {
    const px = this.player.x;
    const py = this.player.y;

    // Closest F target: pickups (72px) or obstacles (78px)
    let bestF: typeof this.currentFTarget = null;
    let bestFDist = Infinity;

    for (const pk of this.pickupSprites) {
      const d = Phaser.Math.Distance.Between(px, py, pk.sprite.x, pk.sprite.y);
      if (d < 72 && d < bestFDist) {
        bestFDist = d;
        bestF = { kind: 'pickup', item: pk };
      }
    }
    for (const obs of this.obstacleSprites) {
      const d = Phaser.Math.Distance.Between(px, py, obs.sprite.x, obs.sprite.y);
      if (d < 78 && d < bestFDist) {
        bestFDist = d;
        bestF = { kind: 'obstacle', item: obs };
      }
    }
    this.currentFTarget = bestF;

    // Closest I target: NPCs (92px), missing persons (92px), clues (76px)
    let bestI: typeof this.currentITarget = null;
    let bestIDist = Infinity;

    for (const npc of this.npcSprites) {
      const d = Phaser.Math.Distance.Between(px, py, npc.sprite.x, npc.sprite.y);
      if (d < 92 && d < bestIDist) {
        bestIDist = d;
        bestI = { kind: 'npc', item: npc };
      }
    }

    for (const ps of this.personSprites) {
      const rec = GameState.investigation.getRecord(ps.personId);
      if (!rec) continue;
      const d = Phaser.Math.Distance.Between(px, py, ps.sprite.x, ps.sprite.y);
      if (d < 92 && d < bestIDist) {
        bestIDist = d;
        bestI = {
          kind: 'person',
          personId: rec.id,
          x: ps.sprite.x,
          y: ps.sprite.y,
          name: rec.name,
        };
      }
    }

    for (const cl of this.clueSprites) {
      const d = Phaser.Math.Distance.Between(px, py, cl.sprite.x, cl.sprite.y);
      if (d < 76 && d < bestIDist) {
        bestIDist = d;
        bestI = { kind: 'clue', item: cl };
      }
    }

    for (const en of this.enemySprites) {
      const d = Phaser.Math.Distance.Between(px, py, en.sprite.x, en.sprite.y);
      if (d < 98 && d < bestIDist) {
        bestIDist = d;
        bestI = { kind: 'enemy', item: en };
      }
    }
    if (this.squadVanSprite) {
      const d = Phaser.Math.Distance.Between(
        px,
        py,
        this.squadVanSprite.x,
        this.squadVanSprite.y,
      );
      if (d < 96 && d < bestIDist) {
        bestIDist = d;
        bestI = {
          kind: 'van',
          x: this.squadVanSprite.x,
          y: this.squadVanSprite.y,
        };
      }
    }
    this.currentITarget = bestI;

    // Display floating world prompt above closest target
    if (this.clearingObstacle) {
      this.showPrompt(this.clearingObstacle.target.sprite.x, this.clearingObstacle.target.sprite.y - 42, t('prompt.clearing'));
    } else if (bestF && (!bestI || bestFDist <= bestIDist)) {
      if (bestF.kind === 'pickup') {
        const def = getItemDef(bestF.item.def.itemId);
        const itemName = def ? t(def.nameKey) : bestF.item.def.itemId;
        this.showPrompt(
          bestF.item.sprite.x,
          bestF.item.sprite.y - 30,
          `[F] ${t('prompt.pickup', { item: itemName })}`,
        );
      } else {
        const preview = GameState.labor.previewObstacle(
          bestF.item.def,
          GameState.stamina,
          GameState.party,
          GameState.equipped,
          GameState.permanentLosses.lostLimbs,
          GameState.prostheticLimbs,
        );
        const name = t(bestF.item.def.nameKey);
        const text =
          preview.reason === 'tool_too_low'
            ? `[F] ${t('prompt.clearObstacleLocked', { tier: bestF.item.def.minToolTier, name })}`
            : `[F] ${t('prompt.clearObstacle', { name, stamina: preview.staminaCost })}`;
        this.showPrompt(bestF.item.sprite.x, bestF.item.sprite.y - 38, text);
      }
    } else if (bestI) {
      if (bestI.kind === 'npc') {
        this.showPrompt(
          bestI.item.sprite.x,
          bestI.item.sprite.y - 54,
          `[I] ${t('prompt.interactNpc', { name: bestI.item.def.name })}`,
        );
      } else if (bestI.kind === 'person') {
        this.showPrompt(
          bestI.x,
          bestI.y - 52,
          `[I] ${t('prompt.interactPerson', { name: bestI.name })}`,
        );
      } else if (bestI.kind === 'enemy') {
        const fDef = getFighterDef(bestI.item.def.id);
        this.showPrompt(
          bestI.item.sprite.x,
          bestI.item.sprite.y - 54,
          `[I] ${t('prompt.challengeEnemy', { name: t(fDef.nameKey) })}`,
        );
      } else if (bestI.kind === 'van') {
        this.showPrompt(bestI.x, bestI.y - 52, `[I] ${t('prompt.squadVan')}`);
      } else {
        this.showPrompt(
          bestI.item.sprite.x,
          bestI.item.sprite.y - 32,
          `[I] ${t('prompt.interactClue')}`,
        );
      }
    } else {
      this.promptContainer.setVisible(false);
    }
  }

  private showPrompt(x: number, y: number, text: string): void {
    this.promptText.setText(text);
    const pad = 18;
    const width = Math.max(120, this.promptText.width + pad);
    this.promptBg.setSize(width, 28);
    this.promptContainer.setPosition(x, y);
    this.promptContainer.setVisible(true);
  }

  private hideLaborBar(): void {
    this.laborBarBg.setVisible(false);
    this.laborBarFill.setVisible(false);
  }

  private handleFKey(): void {
    if (this.modalBlocked || GameState.inDoctorMinigame || this.clearingObstacle) return;
    const target = this.currentFTarget;
    if (!target) return;

    if (target.kind === 'pickup') {
      const pk = target.item;
      const itemDef = getItemDef(pk.def.itemId);
      GameState.collectedPickupIds.add(pk.def.id);
      GameState.inventory.addItem(pk.def.itemId, pk.def.quantity);
      pk.sprite.destroy();
      this.pickupSprites = this.pickupSprites.filter((p) => p.def.id !== pk.def.id);
      SoundManager.pickup();
      EventBus.emit('toast:show', {
        message: t('toast.pickedUp', {
          item: itemDef ? t(itemDef.nameKey) : pk.def.itemId,
          qty: pk.def.quantity,
        }),
        kind: 'success',
      });
      const allergen = GameState.allergy.checkItemExposure(pk.def.itemId);
      if (allergen) {
        const react = GameState.triggerAllergicReaction(allergen.id);
        SoundManager.allergyAlert();
        this.player.setTint(0xff9ad5);
        this.time.delayedCall(500, () => this.player.clearTint());
        this.cameras.main.flash(160, 190, 60, 190);
        EventBus.emit('toast:show', {
          message: t('toast.allergicItemReaction', {
            item: itemDef ? t(itemDef.nameKey) : pk.def.itemId,
            allergen: t(allergen.nameKey),
            damage: react.damage,
            body: t(`injury.${allergen.bodyInjury}`),
            face: t(`injury.${allergen.faceInjury}`),
          }),
          kind: 'error',
          durationMs: 4500,
        });
        if (react.died) {
          this.handleBloodLossDeath();
        }
      }
      EventBus.emit('state:changed');
      return;
    }

    // Physical labor on obstacle
    const preview = GameState.labor.previewObstacle(
      target.item.def,
      GameState.stamina,
      GameState.party,
      GameState.equipped,
      GameState.permanentLosses.lostLimbs,
      GameState.prostheticLimbs,
    );
    if (!preview.canClear) {
      SoundManager.medicalError();
      EventBus.emit('toast:show', {
        message:
          preview.reason === 'tool_too_low'
            ? t('toast.toolTooLow')
            : t('toast.lowStamina'),
        kind: 'warn',
      });
      return;
    }

    this.clearingObstacle = {
      target: target.item,
      elapsed: 0,
      duration: 0.55 * GameState.getLaborDurationMultiplier(),
    };
  }

  private updateLaborProgress(dt: number): void {
    if (!this.clearingObstacle) return;
    this.clearingObstacle.elapsed += dt;
    const ratio = Math.min(1, this.clearingObstacle.elapsed / this.clearingObstacle.duration);

    const sx = this.clearingObstacle.target.sprite.x;
    const sy = this.clearingObstacle.target.sprite.y - 26;
    this.laborBarBg.setPosition(sx, sy).setVisible(true);
    this.laborBarFill
      .setPosition(sx - 27, sy)
      .setSize(54 * ratio, 6)
      .setVisible(true);

    if (ratio < 1) return;

    const obs = this.clearingObstacle.target;
    this.clearingObstacle = null;
    this.hideLaborBar();

    const result = GameState.labor.attemptClear(
      obs.def,
      GameState.stamina,
      GameState.party,
      GameState.equipped,
      Math.random,
      GameState.permanentLosses.lostLimbs,
      GameState.prostheticLimbs,
    );
    if (!result.cleared) return;

    GameState.spendStamina(result.staminaSpent);
    GameState.clearedObstacleIds.add(obs.def.id);
    this.obstacleGroup.remove(obs.sprite, true, true);
    this.obstacleSprites = this.obstacleSprites.filter((o) => o.def.id !== obs.def.id);

    // Dust puff & camera shake
    SoundManager.rubbleBreak();
    this.cameras.main.shake(140, 0.006);
    for (let i = 0; i < 8; i += 1) {
      const puff = this.add.circle(obs.sprite.x, obs.sprite.y, 6, 0xcabca5, 0.8).setDepth(15);
      const angle = (Math.PI * 2 * i) / 8;
      this.tweens.add({
        targets: puff,
        x: obs.sprite.x + Math.cos(angle) * 32,
        y: obs.sprite.y + Math.sin(angle) * 32,
        alpha: 0,
        scale: 0.3,
        duration: 380,
        onComplete: () => puff.destroy(),
      });
    }

    const lootLabels: string[] = [];
    for (const entry of result.loot) {
      GameState.inventory.addItem(entry.itemId, entry.quantity);
      const def = getItemDef(entry.itemId);
      lootLabels.push(`${def ? t(def.nameKey) : entry.itemId} x${entry.quantity}`);
    }

    EventBus.emit('toast:show', {
      message: t('toast.obstacleCleared', { name: t(obs.def.nameKey) }),
      kind: 'success',
    });
    if (lootLabels.length > 0) {
      EventBus.emit('toast:show', {
        message: t('toast.obstacleLoot', { items: lootLabels.join(', ') }),
        kind: 'info',
      });
    }

    if (result.injurySustained) {
      GameState.addInjury(result.injurySustained, 1);
      SoundManager.injury();
      EventBus.emit('toast:show', {
        message: t('toast.laborInjury', { injury: t(`injury.${result.injurySustained}`) }),
        kind: 'warn',
      });
    }

    EventBus.emit('obstacle:cleared', { obstacleId: obs.def.id });
    EventBus.emit('state:changed');
  }

  private handleIKey(): void {
    if (this.modalBlocked || GameState.inDoctorMinigame || this.clearingObstacle) return;
    const target = this.currentITarget;
    if (!target) return;

    SoundManager.uiClick();

    if (target.kind === 'npc') {
      EventBus.emit('modal:open', { type: 'npc', npcId: target.item.def.id });
      return;
    }

    if (target.kind === 'person') {
      EventBus.emit('modal:open', { type: 'person', personId: target.personId });
      return;
    }

    if (target.kind === 'van') {
      EventBus.emit('modal:open', { type: 'transport_van' });
      return;
    }

    if (target.kind === 'enemy') {
      EventBus.emit('combat:start', {
        mode: 'rpg',
        enemyId: target.item.def.id,
        zoneId: target.item.def.zoneId,
      });
      return;
    }

    if (target.kind === 'clue') {
      const personId = target.item.def.personId;
      const already = GameState.discoveredCluePersonIds.has(personId);
      if (!already) {
        GameState.discoveredCluePersonIds.add(personId);
        GameState.inventory.addItem(target.item.def.itemId, 1);
        GameState.investigation.discoverClue(personId);
        EventBus.emit('clue:discovered', { personId });
        EventBus.emit('state:changed');
      }
      EventBus.emit('modal:open', { type: 'clue', personId, alreadyDiscovered: already });
    }
  }
}
