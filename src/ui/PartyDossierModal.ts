import { EventBus } from '../core/EventBus';
import { GameState } from '../core/GameState';
import { SoundManager } from '../core/SoundManager';
import { getAllergenDef } from '../data/allergies';
import { TOOL_NAME_KEYS } from '../data/party';
import { t } from '../i18n/I18nManager';

export class PartyDossierModal {
  private activeTab: 'squad' | 'cases' = 'squad';

  setTab(tab: 'squad' | 'cases'): void {
    this.activeTab = tab;
  }

  render(container: HTMLElement): void {
    const snap = GameState.getSnapshot();
    const staminaPct = Math.round(GameState.party.getStaminaCostMultiplier() * 100);
    const riskPct = Math.round(GameState.party.getInjuryRiskMultiplier(snap.equipped) * 100);

    const allergyBadges = snap.medicalSheet.allergies
      .map((id) => `<span class="chip chip-injury">${t(getAllergenDef(id).nameKey)}</span>`)
      .join('');

    const squadHtml = `
      <div class="summary-banner">
        <div>
          <strong>${t('party.teamBonuses')}:</strong>
          ${t('party.bonusStamina', { pct: staminaPct })} &nbsp;•&nbsp;
          ${t('party.bonusRisk', { pct: riskPct })} &nbsp;•&nbsp;
          ${t('party.bonusMaxStamina', { val: snap.maxStamina })}
        </div>
        <div style="margin-top:8px;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          <strong style="font-size:11px">${t('sheet.allergiesHeader')} (${snap.medicalSheet.bloodType}):</strong>
          ${allergyBadges}
        </div>
      </div>
      <div class="grid-2">
        ${GameState.party
          .getMembers()
          .map(
            (m) => `
          <div class="card" style="border-left: 3px solid ${m.accentColor}">
            <div class="card-title-row">
              <span class="card-title">${m.name}</span>
              <span class="chip chip-tool">${t(m.roleKey)}</span>
            </div>
            <div class="card-desc">${t(m.bioKey)}</div>
            <div class="card-meta">${t(m.perkKey)}</div>
          </div>
        `,
          )
          .join('')}
      </div>
    `;

    const casesHtml = `
      <div class="grid-2">
        ${snap.missingPersons
          .map((rec) => {
            const statusClass =
              rec.status === 'rescued'
                ? 'chip-alive'
                : rec.status === 'recovered'
                  ? 'chip-deceased'
                  : rec.status === 'clue_found'
                    ? 'chip-clue'
                    : 'chip-missing';
            const bodyNote =
              rec.status === 'rescued'
                ? t(rec.resolvedAliveKey)
                : rec.status === 'recovered'
                  ? t(rec.resolvedDeceasedKey)
                  : rec.clueDiscovered
                    ? t(rec.clueNoteKey)
                    : t(rec.hintKey);
            return `
              <div class="card">
                <div class="card-title-row">
                  <span class="card-title">${rec.name}</span>
                  <span class="chip ${statusClass}">${t(`case.status.${rec.status}`)}</span>
                </div>
                <div class="card-meta">${t(`zone.${rec.zoneId}`)}</div>
                <div class="card-desc">${bodyNote}</div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;

    container.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel">
          <div class="modal-header">
            <div class="modal-title-group">
              <h2>${t('party.title')}</h2>
              <div class="modal-subtitle">${t('party.subtitle')} • ${t(TOOL_NAME_KEYS[snap.toolTier])}</div>
            </div>
            <button class="modal-close" data-close>${t('ui.close')} (Esc)</button>
          </div>
          <div class="modal-body">
            <div class="modal-tabs">
              <button class="tab-btn ${this.activeTab === 'squad' ? 'active' : ''}" data-tab="squad">${t('party.tab.squad')}</button>
              <button class="tab-btn ${this.activeTab === 'cases' ? 'active' : ''}" data-tab="cases">${t('party.tab.cases')} (${snap.resolvedCount}/${snap.totalPersons})</button>
            </div>
            ${this.activeTab === 'squad' ? squadHtml : casesHtml}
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
        this.activeTab = btn.dataset.tab as 'squad' | 'cases';
        this.render(container);
      });
    });
  }
}
