import { EventBus } from '../core/EventBus';
import { FATAL_BLOOD_THRESHOLD_PCT, GameState } from '../core/GameState';
import { SoundManager } from '../core/SoundManager';
import { getAllergenDef } from '../data/allergies';
import {
  APT_CLINIC_DOOR_TILE,
  APT_HEIGHT,
  APT_WIDTH,
  buildApartmentTileGrid,
  isAptSolidTile,
} from '../data/apartmentMap';
import { WORLD_ENEMIES } from '../data/enemies';
import { APARTMENT_NPCS, FIELD_MISSION_NPCS } from '../data/npcs';
import { TOOL_NAME_KEYS } from '../data/party';
import { MAP_HEIGHT, MAP_WIDTH, SQUAD_VAN_TILE, TILE_SIZE, ZONES } from '../data/worldMap';
import { I18nManager, t } from '../i18n/I18nManager';

export class HudView {
  private root: HTMLElement;
  private minimapCanvas!: HTMLCanvasElement;
  private minimapCtx!: CanvasRenderingContext2D | null;
  private visible = false;

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'hud-layer hidden';
    parent.appendChild(this.root);
    this.render();
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
    this.root.classList.toggle('hidden', !visible);
    if (visible) this.render();
  }

  render(): void {
    if (!this.visible) return;
    const snap = GameState.getSnapshot();
    const bloodPct = snap.bloodPercent;
    const bloodCritical = bloodPct <= FATAL_BLOOD_THRESHOLD_PCT + 10;
    const stPct = Math.round((snap.stamina / snap.maxStamina) * 100);

    const injuriesHtml =
      snap.injuries.length > 0
        ? snap.injuries
            .map((inj) => {
              if (inj.bleedState === 'bleeding') {
                return `<span class="chip chip-bleeding">🩸 ${t(`injury.${inj.type}`)} -${(inj.bleedRatePerSec ?? 0).toFixed(2)}%/s</span>`;
              }
              if (inj.bleedState === 'bandaged') {
                return `<span class="chip chip-bandaged">🩹 ${t(`injury.${inj.type}`)}</span>`;
              }
              if (inj.bleedState === 'scarred') {
                return `<span class="chip chip-scarred">✦ ${t(`injury.${inj.type}`)}</span>`;
              }
              return `<span class="chip chip-injury">${t(`injury.${inj.type}`)}</span>`;
            })
            .join('')
        : `<span class="chip chip-healthy">${t('ui.healthy')}</span>`;

    const bleedBannerHtml = snap.isBleeding
      ? `
        <div class="bleed-alert-row">
          <span class="bleed-pill">🩸 ${t('hud.bleedingRate', { rate: snap.totalBleedRatePerSec.toFixed(2) })}</span>
          ${
            GameState.hasBandageItem()
              ? `<button class="quick-bandage-btn" data-action="quick-bandage">🩹 ${t('ui.bandageNow')}</button>`
              : ''
          }
        </div>
      `
      : '';

    const visionBadge = snap.isTotallyBlind
      ? `<span class="chip chip-injury">${t('hud.totalBlindness')}</span>`
      : snap.conjunctivitisCount > 0
        ? `<span class="chip chip-missing">${t('hud.blurredVision')}</span>`
        : '';

    const lossParts: string[] = [
      ...snap.permanentLosses.lostEyes.map((e) => `<span class="chip chip-deceased">− ${t(`loss.${e}`)}</span>`),
      ...snap.permanentLosses.lostLimbs.map((l) => {
        const lb = snap.limbBleeds.find((b) => b.part === l);
        if (lb?.bleedState === 'bleeding') {
          return `<span class="chip chip-bleeding">🩸 ${t(`loss.${l}`)} -${lb.bleedRatePerSec.toFixed(2)}%/s</span>`;
        }
        if (lb?.bleedState === 'bandaged') {
          return `<span class="chip chip-bandaged">🩹 ${t(`loss.${l}`)}</span>`;
        }
        if (lb?.bleedState === 'scarred') {
          return `<span class="chip chip-scarred">✦ ${t(`loss.${l}`)}</span>`;
        }
        return `<span class="chip chip-deceased">− ${t(`loss.${l}`)}</span>`;
      }),
    ];
    if (snap.permanentLosses.lostTeeth > 0) {
      lossParts.push(
        `<span class="chip chip-deceased">− ${t('loss.teethCount', { count: snap.permanentLosses.lostTeeth })}</span>`,
      );
    }
    const prostheticChips = snap.prostheticLimbs.map(
      (p) => `<span class="chip chip-tool">⚙ ${t(`prosthetic.${p}.short`)}</span>`,
    );
    const lossesHtml =
      lossParts.length > 0 || prostheticChips.length > 0
        ? `<div class="injury-chips">${[...lossParts, ...prostheticChips].join('')}</div>`
        : '';

    const langLabel = I18nManager.getLocale() === 'es' ? 'ES | en' : 'EN | es';

    this.root.innerHTML = `
      <div class="hud-top-left">
        <div class="hud-header-row">
          <span class="hud-zone-badge">${t(`zone.${snap.currentZone}`)}</span>
          <span class="hud-credits">${t('ui.credits', { amount: snap.credits })}</span>
        </div>
        <div class="stat-row">
          <div class="stat-label">
            <span>🩸 ${t('ui.hp')}</span>
            <span>${bloodPct}% · <span class="blood-fatal-tag">${t('ui.bloodFatalTag', { pct: FATAL_BLOOD_THRESHOLD_PCT })}</span></span>
          </div>
          <div class="stat-bar-track blood-track">
            <div class="blood-danger-zone" style="width:${FATAL_BLOOD_THRESHOLD_PCT}%"></div>
            <div class="stat-bar-fill blood ${bloodCritical ? 'critical' : ''}" style="width:${bloodPct}%"></div>
            <div class="blood-threshold-mark" style="left:${FATAL_BLOOD_THRESHOLD_PCT}%"></div>
          </div>
        </div>
        <div class="stat-row">
          <div class="stat-label">
            <span>${t('ui.stamina')}</span>
            <span>${snap.stamina} / ${snap.maxStamina}</span>
          </div>
          <div class="stat-bar-track">
            <div class="stat-bar-fill stamina" style="width:${stPct}%"></div>
          </div>
        </div>
        <div class="hud-meta-row">
          <span class="chip chip-tool">${t(TOOL_NAME_KEYS[snap.toolTier])} (${t('ui.toolTier', { tier: snap.toolTier })})</span>
          <span>${t('ui.casesResolved', { done: snap.resolvedCount, total: snap.totalPersons })}</span>
        </div>
        <div class="injury-chips">${injuriesHtml}${visionBadge}</div>
        ${bleedBannerHtml}
        ${lossesHtml}
      </div>

      <div class="hud-top-right">
        <div class="hud-minimap-card">
          <div class="hud-minimap-header">
            <span>${t(snap.inApartment ? 'zone.apartment' : 'zone.base_camp')}</span>
            <span class="hud-minimap-count">${snap.resolvedCount}/${snap.totalPersons}</span>
          </div>
          <canvas id="hud-minimap" width="180" height="135"></canvas>
        </div>
        <div class="hud-actions">
          <button class="hud-btn" data-action="sheet">${t('ui.medicalSheetBtn')}</button>
          <button class="hud-btn" data-action="party">${t('ui.partyBtn')}</button>
          <button class="hud-btn" data-action="inventory">${t('ui.inventoryBtn')}</button>
          <button class="hud-btn lang-btn" data-action="lang">${langLabel}</button>
        </div>
      </div>

      <div class="hud-bottom-bar">
        <span class="key-hint"><span class="kbd">WASD</span> ${t('game.controls.move')}</span>
        <span class="key-hint"><span class="kbd">E</span> ${t('game.controls.inventory')}</span>
        <span class="key-hint"><span class="kbd">F</span> ${t('game.controls.pickup')}</span>
        <span class="key-hint"><span class="kbd">I</span> ${t('game.controls.interact')}</span>
        <span class="key-hint"><span class="kbd">P</span> ${t('game.controls.party')}</span>
        <span class="key-hint"><span class="kbd">M</span> ${t('game.controls.sheet')}</span>
        <span class="key-hint"><span class="kbd">L</span> ${t('game.controls.lang')}</span>
      </div>
    `;

    this.root.querySelector('[data-action="quick-bandage"]')?.addEventListener('click', () => {
      const res = GameState.bandageTarget();
      if (!res.applied) {
        SoundManager.medicalError();
        EventBus.emit('toast:show', { message: t('toast.noBandages'), kind: 'warn' });
        return;
      }
      SoundManager.medicalSuccess();
      EventBus.emit('toast:show', { message: t('toast.bandagedWound'), kind: 'success' });
      if (res.allergicTo) {
        const alg = getAllergenDef(res.allergicTo);
        SoundManager.allergyAlert();
        EventBus.emit('toast:show', {
          message: t('toast.allergicItemReaction', {
            item: res.itemUsed ? t(`item.${res.itemUsed}.name`) : '',
            allergen: t(alg.nameKey),
            damage: alg.damage,
            body: t(`injury.${alg.bodyInjury}`),
            face: t(`injury.${alg.faceInjury}`),
          }),
          kind: 'error',
          durationMs: 4400,
        });
        if (res.died) {
          const bloodPercent = GameState.getBloodPercent();
          SoundManager.flatline();
          EventBus.emit('toast:show', {
            message: t('toast.bloodDeath', { pct: bloodPercent }),
            kind: 'error',
            durationMs: 4800,
          });
          EventBus.emit('modal:open', { type: 'blood_death', bloodPercent });
        }
      }
    });
    this.root.querySelector('[data-action="sheet"]')?.addEventListener('click', () => {
      SoundManager.uiClick();
      EventBus.emit('modal:open', { type: 'medical_sheet', isIntro: false });
    });
    this.root.querySelector('[data-action="party"]')?.addEventListener('click', () => {
      SoundManager.uiClick();
      EventBus.emit('modal:open', { type: 'party', initialTab: 'squad' });
    });
    this.root.querySelector('[data-action="inventory"]')?.addEventListener('click', () => {
      SoundManager.uiClick();
      EventBus.emit('modal:open', { type: 'inventory' });
    });
    this.root.querySelector('[data-action="lang"]')?.addEventListener('click', () => {
      SoundManager.uiClick();
      I18nManager.toggleLocale();
      EventBus.emit('toast:show', {
        message: t('game.langSwitched'),
        kind: 'info',
        durationMs: 1800,
      });
    });

    this.minimapCanvas = this.root.querySelector('#hud-minimap') as HTMLCanvasElement;
    this.minimapCtx = this.minimapCanvas?.getContext('2d') ?? null;
    this.drawMinimap();
  }

  private drawMinimap(): void {
    const ctx = this.minimapCtx;
    if (!ctx) return;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;
    const sx = w / MAP_WIDTH;
    const sy = h / MAP_HEIGHT;

    const snap = GameState.getSnapshot();
    if (snap.isTotallyBlind) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(234,97,97,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 18, h / 2 - 18);
      ctx.lineTo(w / 2 + 18, h / 2 + 18);
      ctx.moveTo(w / 2 + 18, h / 2 - 18);
      ctx.lineTo(w / 2 - 18, h / 2 + 18);
      ctx.stroke();
      return;
    }

    if (snap.inApartment) {
      const asx = w / APT_WIDTH;
      const asy = h / APT_HEIGHT;
      const grid = buildApartmentTileGrid();
      for (let y = 0; y < APT_HEIGHT; y += 1) {
        for (let x = 0; x < APT_WIDTH; x += 1) {
          const tile = grid[y][x];
          ctx.fillStyle = isAptSolidTile(tile)
            ? '#1d2430'
            : tile === 'apt_rug'
              ? '#244b52'
              : tile === 'apt_tile'
                ? '#47505c'
                : '#5a4332';
          ctx.fillRect(x * asx, y * asy, asx + 0.5, asy + 0.5);
        }
      }
      // Clinic exit door marker
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(
        APT_CLINIC_DOOR_TILE.x * asx - 2,
        APT_CLINIC_DOOR_TILE.y * asy - 1,
        asx + 4,
        asy + 2,
      );
      // Apartment squad mates
      for (const npc of APARTMENT_NPCS) {
        if (npc.aptTileX === undefined || npc.aptTileY === undefined) continue;
        ctx.fillStyle = npc.kind === 'investigator' ? '#ffd166' : '#57d6be';
        ctx.beginPath();
        ctx.arc(npc.aptTileX * asx + asx / 2, npc.aptTileY * asy + asy / 2, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      // Player position
      const ptx = snap.playerX / TILE_SIZE;
      const pty = snap.playerY / TILE_SIZE;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ptx * asx, pty * asy, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#57d6be';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      return;
    }

    ctx.fillStyle = '#18242e';
    ctx.fillRect(0, 0, w, h);

    // Draw zones
    for (const z of ZONES) {
      ctx.fillStyle = z.mapColor;
      ctx.fillRect(
        z.minTileX * sx,
        z.minTileY * sy,
        (z.maxTileX - z.minTileX + 1) * sx,
        (z.maxTileY - z.minTileY + 1) * sy,
      );
      if (z.id === 'base_camp') {
        ctx.strokeStyle = 'rgba(87,214,190,0.8)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(
          z.minTileX * sx,
          z.minTileY * sy,
          (z.maxTileX - z.minTileX + 1) * sx,
          (z.maxTileY - z.minTileY + 1) * sy,
        );
      }
    }

    // Draw missing person markers if revealed or resolved
    for (const rec of snap.missingPersons) {
      if (rec.status === 'rescued') {
        ctx.fillStyle = '#58cf85';
        ctx.beginPath();
        ctx.arc(29 * sx, 21 * sy, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (rec.status === 'recovered') {
        ctx.fillStyle = '#b18cf5';
        ctx.beginPath();
        ctx.arc(rec.tileX * sx, rec.tileY * sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (rec.sectorRevealed) {
        ctx.strokeStyle = '#f2b450';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(rec.tileX * sx, rec.tileY * sy, 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#f2b450';
        ctx.beginPath();
        ctx.arc(rec.tileX * sx, rec.tileY * sy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Squad teammates investigating across Valley zones
    for (const npc of FIELD_MISSION_NPCS) {
      ctx.fillStyle = '#57d6be';
      ctx.beginPath();
      ctx.arc(npc.tileX * sx, npc.tileY * sy, 3.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Squad transport van at Base Camp drop zone
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(SQUAD_VAN_TILE.x * sx - 3, SQUAD_VAN_TILE.y * sy - 2, 6, 4);

    // Undefeated enemy fighters shown as crimson dots
    for (const en of WORLD_ENEMIES) {
      if (snap.defeatedEnemyIds.includes(en.id)) continue;
      ctx.fillStyle = '#ff4d5a';
      ctx.beginPath();
      ctx.arc(en.tileX * sx, en.tileY * sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Player dot
    const ptx = snap.playerX / TILE_SIZE;
    const pty = snap.playerY / TILE_SIZE;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ptx * sx, pty * sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#57d6be';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}
