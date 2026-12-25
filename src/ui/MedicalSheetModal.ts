import { EventBus } from '../core/EventBus';
import { GameState } from '../core/GameState';
import { SoundManager } from '../core/SoundManager';
import { getAllergenDef } from '../data/allergies';
import { t } from '../i18n/I18nManager';

export class MedicalSheetModal {
  render(container: HTMLElement, isIntro = false): void {
    const sheet = GameState.allergy.getProfile();

    const cardsHtml = sheet.allergies
      .map((allergenId) => {
        const def = getAllergenDef(allergenId);
        return `
          <div class="card" style="border-left: 4px solid ${def.color}">
            <div class="card-title-row">
              <span class="card-title">${t(def.nameKey)}</span>
              <span class="chip chip-injury">${t(`injury.${def.reactionInjury}`)}</span>
            </div>
            <div class="card-desc">${t(def.descKey)}</div>
            <div class="card-meta">${t('sheet.triggersLabel')}: ${t(def.triggersKey)}</div>
          </div>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel" style="width:min(720px,95vw)">
          <div class="modal-header">
            <div class="modal-title-group">
              <h2>${t('sheet.title')}</h2>
              <div class="modal-subtitle">${t('sheet.subtitle')}</div>
            </div>
            <button class="modal-close" data-close>${t('ui.close')} (Esc)</button>
          </div>
          <div class="modal-body">
            <div class="summary-banner">
              <div style="display:flex;gap:16px;flex-wrap:wrap;margin-bottom:8px">
                <span><strong>${t('sheet.patient')}:</strong> ${sheet.patientName}</span>
                <span><strong>${t('sheet.bloodType')}:</strong> <span class="chip chip-tool">${sheet.bloodType}</span></span>
              </div>
              <div>${t('sheet.introNotice')}</div>
            </div>

            <div class="section-label">${t('sheet.allergiesHeader')} (${sheet.allergies.length})</div>
            <div class="grid-2">${cardsHtml}</div>

            <div class="dialogue-quote deceased" style="margin-top:16px;border-left-color:#ea6161">
              ${t('sheet.warningFooter')}
            </div>

            <div class="card-actions" style="justify-content:flex-end;margin-top:10px">
              <button class="btn btn-primary" data-close>
                ${isIntro ? t('sheet.confirmBtn') : t('ui.close')}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SoundManager.uiClick();
        EventBus.emit('modal:close');
      });
    });
  }
}
