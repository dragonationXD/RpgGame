import { EventBus } from '../core/EventBus';
import { GameState } from '../core/GameState';
import { SoundManager } from '../core/SoundManager';
import type { ItemCategory } from '../core/types';
import { getAllergenDef } from '../data/allergies';
import { getItemDef } from '../data/items';
import { t } from '../i18n/I18nManager';

type FilterTab = 'all' | ItemCategory;

export class InventoryModal {
  private activeTab: FilterTab = 'all';

  render(container: HTMLElement): void {
    const snap = GameState.getSnapshot();
    const tabs: FilterTab[] = ['all', 'consumable', 'material', 'relic', 'equipment', 'clue'];

    const equippedHands = snap.equipped.hands ? getItemDef(snap.equipped.hands) : undefined;
    const equippedHarness = snap.equipped.harness ? getItemDef(snap.equipped.harness) : undefined;

    const filtered = snap.inventory.filter((slot) => {
      const def = getItemDef(slot.itemId);
      if (!def) return false;
      return this.activeTab === 'all' || def.category === this.activeTab;
    });

    const cardsHtml =
      filtered.length === 0
        ? `<div class="empty-state">${t('inventory.empty')}</div>`
        : `<div class="grid-2">${filtered
            .map((slot) => {
              const def = getItemDef(slot.itemId)!;
              const isEquipped =
                snap.equipped.hands === def.id || snap.equipped.harness === def.id;
              let actionBtn = '';
              if (def.category === 'consumable') {
                actionBtn = `<button class="btn btn-primary" data-use="${def.id}">${t('ui.use')}</button>`;
              } else if (def.category === 'equipment') {
                actionBtn = isEquipped
                  ? `<button class="btn btn-secondary" disabled>${t('ui.equipped')}</button>`
                  : `<button class="btn btn-amber" data-equip="${def.id}">${t('ui.equip')}</button>`;
              }
              return `
                <div class="card">
                  <div class="card-title-row">
                    <span class="card-title">${t(def.nameKey)}</span>
                    <span class="card-qty">×${slot.quantity}</span>
                  </div>
                  <div class="card-desc">${t(def.descKey)}</div>
                  <div class="card-actions">${actionBtn}</div>
                </div>
              `;
            })
            .join('')}</div>`;

    container.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel">
          <div class="modal-header">
            <div class="modal-title-group">
              <h2>${t('inventory.title')}</h2>
              <div class="modal-subtitle">${t('inventory.subtitle')} • ${t('ui.credits', { amount: snap.credits })}</div>
            </div>
            <button class="modal-close" data-close>${t('ui.close')} (Esc)</button>
          </div>
          <div class="modal-body">
            <div class="equip-strip">
              <span class="equip-pill">${t('inventory.slot.hands')}: ${equippedHands ? t(equippedHands.nameKey) : t('ui.none')}</span>
              <span class="equip-pill">${t('inventory.slot.harness')}: ${equippedHarness ? t(equippedHarness.nameKey) : t('ui.none')}</span>
            </div>
            <div class="modal-tabs">
              ${tabs
                .map(
                  (tab) =>
                    `<button class="tab-btn ${tab === this.activeTab ? 'active' : ''}" data-tab="${tab}">${t(`inventory.tab.${tab}`)}</button>`,
                )
                .join('')}
            </div>
            ${cardsHtml}
          </div>
        </div>
      </div>
    `;

    container.querySelector('[data-close]')?.addEventListener('click', () => {
      SoundManager.uiClick();
      EventBus.emit('modal:close');
    });

    container.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SoundManager.uiClick();
        this.activeTab = btn.dataset.tab as FilterTab;
        this.render(container);
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-use]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.dataset.use!;
        const def = getItemDef(itemId);
        const res = GameState.useItem(itemId);
        if (res.used) {
          SoundManager.medicalSuccess();
          EventBus.emit('toast:show', {
            message: t('toast.usedItem', { item: def ? t(def.nameKey) : itemId }),
            kind: 'success',
          });
          if (res.bandagedCount && res.bandagedCount > 0) {
            EventBus.emit('toast:show', {
              message: t('toast.bandagedWound'),
              kind: 'success',
              durationMs: 3200,
            });
          }
          if (res.cavityDeveloped) {
            SoundManager.injury();
            EventBus.emit('toast:show', {
              message: t('toast.sugarCavity'),
              kind: 'warn',
              durationMs: 4200,
            });
          }
          if (res.allergicTo) {
            const alg = getAllergenDef(res.allergicTo);
            SoundManager.allergyAlert();
            EventBus.emit('toast:show', {
              message: t('toast.allergicItemReaction', {
                item: def ? t(def.nameKey) : itemId,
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
              return;
            }
          }
          this.render(container);
        }
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-equip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.dataset.equip!;
        const def = getItemDef(itemId);
        const res = GameState.equipItem(itemId);
        if (res.equipped) {
          SoundManager.uiClick();
          EventBus.emit('toast:show', {
            message: t('toast.equippedItem', { item: def ? t(def.nameKey) : itemId }),
            kind: 'success',
          });
          if (res.allergicTo) {
            const alg = getAllergenDef(res.allergicTo);
            SoundManager.allergyAlert();
            EventBus.emit('toast:show', {
              message: t('toast.allergicItemReaction', {
                item: def ? t(def.nameKey) : itemId,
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
              return;
            }
          }
          this.render(container);
        }
      });
    });
  }
}
