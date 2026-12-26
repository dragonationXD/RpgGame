import { EventBus } from '../core/EventBus';
import { FATAL_BLOOD_THRESHOLD_PCT, GameState } from '../core/GameState';
import { SoundManager } from '../core/SoundManager';
import type { LimbPart, NpcDefinition } from '../core/types';
import { getAllergenDef } from '../data/allergies';
import { getItemDef } from '../data/items';
import { getNpcDef } from '../data/npcs';
import {
  DUAL_LEGS_BUNDLE_PRICE,
  getProstheticOffer,
  TOOL_NAME_KEYS,
} from '../data/party';
import { t } from '../i18n/I18nManager';

export class DialogueModal {
  private shopTab: 'buy' | 'intel' | 'sell' = 'buy';

  renderNpc(container: HTMLElement, npcId: string): void {
    const npc = getNpcDef(npcId);
    if (!npc) return;

    const greeting =
      GameState.inApartment && npc.aptGreetingKey
        ? t(npc.aptGreetingKey)
        : t(npc.greetingKey);

    let bodyHtml = `<div class="dialogue-quote">${greeting}</div>`;

    // Field investigation report when meeting a teammate out in the Valley
    if (!GameState.inApartment && npc.fieldLeadPersonId && npc.fieldReportKey) {
      const leadRec = GameState.investigation.getRecord(npc.fieldLeadPersonId);
      const alreadyMarked = Boolean(leadRec?.sectorRevealed);
      bodyHtml += `
        <div class="summary-banner" style="border-color:rgba(87,214,190,0.65);background:rgba(16,42,48,0.6)">
          <div style="font-size:11px;font-weight:800;color:#57d6be;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:4px">
            🔍 ${t('npc.field.reportHeader')}${npc.fieldZoneId ? ` — ${t(`zone.${npc.fieldZoneId}`)}` : ''}
          </div>
          <div style="margin-bottom:8px">${t(npc.fieldReportKey)}</div>
          <button class="btn ${alreadyMarked ? 'btn-secondary' : 'btn-primary'}" data-share-field-lead="${npc.fieldLeadPersonId}" ${alreadyMarked ? 'disabled' : ''}>
            ${alreadyMarked ? `✓ ${t('npc.field.alreadyMarked')}` : `📍 ${t('npc.field.markMapBtn')}`}
          </button>
        </div>
      `;
    }

    if (npc.kind === 'doctor') bodyHtml += this.buildDoctorBody();
    else if (npc.kind === 'mechanic') bodyHtml += this.buildMechanicBody();
    else if (npc.kind === 'investigator') bodyHtml += this.buildInvestigatorBody();
    else bodyHtml += this.buildMerchantBody(npc);

    container.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel">
          <div class="modal-header">
            <div class="modal-title-group">
              <h2>${npc.name}</h2>
              <div class="modal-subtitle">${t(npc.roleKey)} • ${t('ui.credits', { amount: GameState.credits })}</div>
            </div>
            <button class="modal-close" data-close>${t('ui.close')} (Esc)</button>
          </div>
          <div class="modal-body">${bodyHtml}</div>
        </div>
      </div>
    `;

    this.bindCommonClose(container);
    this.bindNpcActions(container, npc);
  }

  private buildDoctorBody(): string {
    const snap = GameState.getSnapshot();
    const statusLine =
      snap.injuries.length > 0
        ? t('npc.doctor.statusInjured', {
            count: snap.injuries.length,
            hp: snap.bloodPercent,
            maxHp: snap.maxHp,
          })
        : t('npc.doctor.statusHealthy', { hp: snap.bloodPercent, maxHp: snap.maxHp });

    const chips = snap.injuries
      .map((i) => `<span class="chip chip-injury">${t(`injury.${i.type}`)} (${t(i.bodyZoneKey)})</span>`)
      .join('');

    const allergyChips = snap.medicalSheet.allergies
      .map((id) => `<span class="chip chip-deceased">${t(getAllergenDef(id).nameKey)}</span>`)
      .join('');

    return `
      <div class="summary-banner">
        <div>${statusLine}</div>
        <div class="injury-chips">${chips || `<span class="chip chip-healthy">${t('ui.healthy')}</span>`}</div>
        <div style="margin-top:8px;font-size:11px;color:#ffb4b4"><strong>${t('doctor.scene.allergiesTitle')} (${snap.medicalSheet.bloodType}):</strong></div>
        <div class="injury-chips">${allergyChips}</div>
        <div style="margin-top:8px;font-size:12px;color:#ff8a8a;font-weight:700">${t('doctor.scene.zeroToleranceWarn')}</div>
      </div>
      <button class="btn btn-primary" data-start-doctor>${t('npc.doctor.startBtn')}</button>
    `;
  }

  private buildMechanicBody(): string {
    const tier = GameState.party.getToolTier();
    const check = GameState.party.canUpgradeTool(GameState.credits, GameState.inventory);

    let toolHtml = '';
    if (!check.recipe) {
      toolHtml = `
        <div class="summary-banner">
          <div>${t('npc.mechanic.currentTool', { tool: t(TOOL_NAME_KEYS[tier]), tier })}</div>
          <div style="margin-top:6px;color:#a4f0be">${t('npc.mechanic.maxTier')}</div>
        </div>
      `;
    } else {
      const reqLines = check.recipe.materials
        .map((m) => {
          const def = getItemDef(m.itemId);
          const have = GameState.inventory.getCount(m.itemId);
          const ok = have >= m.quantity;
          return `<span class="chip ${ok ? 'chip-alive' : 'chip-injury'}">${def ? t(def.nameKey) : m.itemId}: ${have}/${m.quantity}</span>`;
        })
        .join('');

      toolHtml = `
        <div class="summary-banner">
          <strong>${t('npc.mechanic.currentTool', { tool: t(TOOL_NAME_KEYS[tier]), tier })}</strong>
        </div>
        <div class="card">
          <div class="card-title-row">
            <span class="card-title">${t(check.recipe.nameKey)}</span>
            <span class="price-tag">${t('ui.credits', { amount: check.recipe.credits })}</span>
          </div>
          <div class="card-desc">${t(check.recipe.descKey)}</div>
          <div class="injury-chips">${reqLines}</div>
          <div class="card-actions">
            <button class="btn btn-amber" data-upgrade-tool ${check.ok ? '' : 'disabled'}>
              ${t('npc.mechanic.upgradeBtn')}
            </button>
          </div>
        </div>
      `;
    }

    const lostLimbs = GameState.permanentLosses.lostLimbs;
    const prosthetics = GameState.prostheticLimbs;
    const installedHtml =
      prosthetics.length > 0
        ? `
          <div style="margin-bottom:8px">
            <div style="font-size:11px;color:#a9c2d1;margin-bottom:4px"><strong>${t('npc.mechanic.installedLabel')}:</strong></div>
            <div class="injury-chips">${prosthetics
              .map((p) => `<span class="chip chip-tool">⚙ ${t(`prosthetic.${p}.name`)}</span>`)
              .join('')}</div>
          </div>
        `
        : '';

    let prostheticsBody = '';
    if (lostLimbs.length === 0) {
      prostheticsBody = `
        <div class="card">
          <div class="card-desc">${t('npc.mechanic.prostheticsIntact')}</div>
        </div>
      `;
    } else {
      const bothLegsLost =
        lostLimbs.includes('left_leg') && lostLimbs.includes('right_leg');
      const bundleHtml = bothLegsLost
        ? `
          <div class="card" style="border-left:4px solid #57d6be">
            <div class="card-title-row">
              <span class="card-title">⚙ ${t('prosthetic.dual_legs.name')}</span>
              <span class="price-tag">${t('ui.credits', { amount: DUAL_LEGS_BUNDLE_PRICE })}</span>
            </div>
            <div class="card-desc">${t('prosthetic.dual_legs.desc')}</div>
            <div class="card-actions">
              <button class="btn btn-primary" data-buy-dual-legs ${GameState.credits >= DUAL_LEGS_BUNDLE_PRICE ? '' : 'disabled'}>
                ${t('npc.mechanic.installBtn')}
              </button>
            </div>
          </div>
        `
        : '';

      const individualHtml = lostLimbs
        .map((part) => {
          const offer = getProstheticOffer(part);
          if (!offer) return '';
          const canBuy = GameState.credits >= offer.credits;
          return `
            <div class="card">
              <div class="card-title-row">
                <span class="card-title">⚙ ${t(offer.nameKey)}</span>
                <span class="price-tag">${t('ui.credits', { amount: offer.credits })}</span>
              </div>
              <div class="card-desc">${t(offer.descKey)}</div>
              <div class="card-actions">
                <button class="btn btn-amber" data-buy-prosthetic="${part}" ${canBuy ? '' : 'disabled'}>
                  ${t('npc.mechanic.installBtn')}
                </button>
              </div>
            </div>
          `;
        })
        .join('');

      prostheticsBody = `
        <div class="summary-banner" style="margin-bottom:8px">${t('npc.mechanic.prostheticsLostPrompt')}</div>
        ${bundleHtml}
        ${individualHtml}
      `;
    }

    return `
      ${toolHtml}
      <div class="section-label" style="margin-top:16px">⚙ ${t('npc.mechanic.prostheticsHeader')}</div>
      ${installedHtml}
      ${prostheticsBody}
    `;
  }

  private buildInvestigatorBody(): string {
    const snap = GameState.getSnapshot();
    if (snap.inApartment) {
      return `
        <div class="summary-banner" style="border-color:rgba(242,180,80,0.65);background:rgba(52,38,14,0.38)">
          <div style="margin-bottom:6px"><strong>${t('npc.investigator.aptBriefingNote')}</strong></div>
          <div style="font-size:12px;color:#dbe7f3">
            ${t('ui.casesResolved', { done: snap.resolvedCount, total: snap.totalPersons })} &nbsp;•&nbsp;
            ${t('victory.rescued', { count: snap.rescuedCount })} &nbsp;•&nbsp;
            ${t('victory.recovered', { count: snap.recoveredCount })}
          </div>
        </div>
        <div class="card-actions">
          <button class="btn btn-amber" data-deploy-mission style="font-size:13px;padding:10px 18px">
            🚀 ${t(snap.missionStarted ? 'npc.investigator.redeployBtn' : 'npc.investigator.startMissionBtn')}
          </button>
          <button class="btn btn-secondary" data-open-cases>${t('npc.investigator.viewCasesBtn')}</button>
          ${
            snap.expeditionComplete
              ? `<button class="btn btn-primary" data-open-victory>${t('npc.investigator.viewVictoryBtn')}</button>`
              : ''
          }
        </div>
      `;
    }
    return `
      <div class="summary-banner">
        ${t('ui.casesResolved', { done: snap.resolvedCount, total: snap.totalPersons })} &nbsp;•&nbsp;
        ${t('victory.rescued', { count: snap.rescuedCount })} &nbsp;•&nbsp;
        ${t('victory.recovered', { count: snap.recoveredCount })}
      </div>
      <div class="card-actions">
        <button class="btn btn-primary" data-reveal-leads>${t('npc.investigator.revealBtn')}</button>
        <button class="btn btn-secondary" data-open-cases>${t('npc.investigator.viewCasesBtn')}</button>
        ${
          snap.expeditionComplete
            ? `<button class="btn btn-amber" data-open-victory>${t('npc.investigator.viewVictoryBtn')}</button>`
            : ''
        }
      </div>
    `;
  }

  private buildMerchantBody(npc: NpcDefinition): string {
    const hasIntel = (npc.intelOffers?.length ?? 0) > 0;
    if (!hasIntel && this.shopTab === 'intel') {
      this.shopTab = 'buy';
    }

    const tabsHtml = `
      <div class="modal-tabs">
        <button class="tab-btn ${this.shopTab === 'buy' ? 'active' : ''}" data-shop-tab="buy">${t('npc.shop.buyTab')}</button>
        ${
          hasIntel
            ? `<button class="tab-btn ${this.shopTab === 'intel' ? 'active' : ''}" data-shop-tab="intel">${t('npc.shop.intelTab')}</button>`
            : ''
        }
        <button class="tab-btn ${this.shopTab === 'sell' ? 'active' : ''}" data-shop-tab="sell">
          ${t('npc.shop.sellTab')} ${npc.sellMultiplier && npc.sellMultiplier > 1 ? `(${t('npc.shop.sellPremium')})` : ''}
        </button>
      </div>
    `;

    let listHtml = '';
    if (this.shopTab === 'buy') {
      listHtml = (npc.shopOffers ?? [])
        .map((offer) => {
          const def = getItemDef(offer.itemId);
          if (!def) return '';
          const alreadyOwnedNonStack = !def.stackable && GameState.inventory.hasItem(def.id);
          const canBuy = GameState.credits >= offer.price && !alreadyOwnedNonStack;
          return `
            <div class="list-row">
              <div class="list-row-info">
                <div class="list-row-title">${t(def.nameKey)}</div>
                <div class="list-row-sub">${t(def.descKey)}</div>
              </div>
              <div class="list-row-actions">
                <span class="price-tag">${t('ui.credits', { amount: offer.price })}</span>
                <button class="btn btn-primary" data-buy-item="${def.id}" data-price="${offer.price}" ${canBuy ? '' : 'disabled'}>
                  ${alreadyOwnedNonStack ? t('ui.equipped') : t('ui.buy')}
                </button>
              </div>
            </div>
          `;
        })
        .join('');
    } else if (this.shopTab === 'intel') {
      listHtml = (npc.intelOffers ?? [])
        .map((intel) => {
          const bought = GameState.purchasedIntelIds.has(intel.id);
          const canBuy = !bought && GameState.credits >= intel.price;
          return `
            <div class="list-row">
              <div class="list-row-info">
                <div class="list-row-title">${t(intel.nameKey)}</div>
                <div class="list-row-sub">${t(intel.descKey)}</div>
              </div>
              <div class="list-row-actions">
                <span class="price-tag">${t('ui.credits', { amount: intel.price })}</span>
                <button class="btn btn-amber" data-buy-intel="${intel.id}" data-person="${intel.personId}" data-price="${intel.price}" ${canBuy ? '' : 'disabled'}>
                  ${bought ? t('npc.shop.purchased') : t('npc.shop.buyIntelBtn')}
                </button>
              </div>
            </div>
          `;
        })
        .join('');
    } else {
      const sellable = GameState.inventory.getSlots().filter((slot) => {
        const def = getItemDef(slot.itemId);
        if (!def || def.sellPrice <= 0) return false;
        if (npc.buyCategories && !npc.buyCategories.includes(def.category)) return false;
        return true;
      });
      if (sellable.length === 0) {
        listHtml = `<div class="empty-state">${t('npc.shop.noSellable')}</div>`;
      } else {
        const mult = npc.sellMultiplier ?? 1;
        listHtml = sellable
          .map((slot) => {
            const def = getItemDef(slot.itemId)!;
            const unitPrice = Math.round(def.sellPrice * mult);
            return `
              <div class="list-row">
                <div class="list-row-info">
                  <div class="list-row-title">${t(def.nameKey)} (${t('ui.owned', { count: slot.quantity })})</div>
                  <div class="list-row-sub">${t(def.descKey)}</div>
                </div>
                <div class="list-row-actions">
                  <span class="price-tag">+${t('ui.credits', { amount: unitPrice })}</span>
                  <button class="btn btn-secondary" data-sell-item="${def.id}">${t('ui.sell')}</button>
                </div>
              </div>
            `;
          })
          .join('');
      }
    }

    return `${tabsHtml}${listHtml}`;
  }

  private bindNpcActions(container: HTMLElement, npc: NpcDefinition): void {
    container.querySelector('[data-start-doctor]')?.addEventListener('click', () => {
      SoundManager.uiClick();
      EventBus.emit('modal:close');
      EventBus.emit('doctor:start');
    });

    container.querySelector('[data-upgrade-tool]')?.addEventListener('click', () => {
      if (GameState.upgradeTool()) {
        SoundManager.rescue();
        const tier = GameState.party.getToolTier();
        EventBus.emit('toast:show', {
          message: t('toast.toolUpgraded', { tool: t(TOOL_NAME_KEYS[tier]) }),
          kind: 'success',
        });
        this.renderNpc(container, npc.id);
      } else {
        SoundManager.medicalError();
        EventBus.emit('toast:show', { message: t('toast.notEnoughMaterials'), kind: 'warn' });
      }
    });

    container.querySelector('[data-buy-dual-legs]')?.addEventListener('click', () => {
      if (GameState.buyDualMetalLegs()) {
        SoundManager.rescue();
        EventBus.emit('toast:show', {
          message: t('toast.boughtDualLegs', { price: DUAL_LEGS_BUNDLE_PRICE }),
          kind: 'success',
          durationMs: 4200,
        });
        this.renderNpc(container, npc.id);
      } else {
        SoundManager.medicalError();
        EventBus.emit('toast:show', { message: t('toast.notEnoughCredits'), kind: 'warn' });
      }
    });

    container.querySelectorAll<HTMLButtonElement>('[data-buy-prosthetic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const part = btn.dataset.buyProsthetic as LimbPart;
        const offer = getProstheticOffer(part);
        if (offer && GameState.buyProstheticLimb(part)) {
          SoundManager.trade();
          EventBus.emit('toast:show', {
            message: t('toast.boughtProsthetic', {
              part: t(offer.nameKey),
              price: offer.credits,
            }),
            kind: 'success',
            durationMs: 4000,
          });
          this.renderNpc(container, npc.id);
        } else {
          SoundManager.medicalError();
          EventBus.emit('toast:show', { message: t('toast.notEnoughCredits'), kind: 'warn' });
        }
      });
    });

    container.querySelector('[data-deploy-mission]')?.addEventListener('click', () => {
      SoundManager.uiClick();
      EventBus.emit('modal:close');
      EventBus.emit('mission:deploy');
    });

    container.querySelectorAll<HTMLButtonElement>('[data-share-field-lead]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const personId = btn.dataset.shareFieldLead!;
        const rec = GameState.investigation.getRecord(personId);
        GameState.investigation.revealSector(personId);
        SoundManager.pickup();
        EventBus.emit('state:changed');
        EventBus.emit('toast:show', {
          message: t('toast.fieldLeadMarked', { name: rec?.name ?? personId }),
          kind: 'success',
          durationMs: 3600,
        });
        this.renderNpc(container, npc.id);
      });
    });

    container.querySelector('[data-reveal-leads]')?.addEventListener('click', () => {
      GameState.investigation.revealAllUnresolvedSectors();
      SoundManager.pickup();
      EventBus.emit('state:changed');
      EventBus.emit('toast:show', { message: t('npc.investigator.revealedMsg'), kind: 'success' });
      this.renderNpc(container, npc.id);
    });

    container.querySelector('[data-open-cases]')?.addEventListener('click', () => {
      SoundManager.uiClick();
      EventBus.emit('modal:open', { type: 'party', initialTab: 'cases' });
    });

    container.querySelector('[data-open-victory]')?.addEventListener('click', () => {
      SoundManager.uiClick();
      EventBus.emit('modal:open', { type: 'victory' });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-shop-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SoundManager.uiClick();
        this.shopTab = btn.dataset.shopTab as 'buy' | 'intel' | 'sell';
        this.renderNpc(container, npc.id);
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-buy-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.dataset.buyItem!;
        const price = Number(btn.dataset.price);
        const def = getItemDef(itemId);
        if (GameState.buyItem(itemId, price)) {
          SoundManager.trade();
          EventBus.emit('toast:show', {
            message: t('toast.boughtItem', { item: def ? t(def.nameKey) : itemId, price }),
            kind: 'success',
          });
          this.renderNpc(container, npc.id);
        } else {
          EventBus.emit('toast:show', { message: t('toast.notEnoughCredits'), kind: 'warn' });
        }
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-buy-intel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const intelId = btn.dataset.buyIntel!;
        const personId = btn.dataset.person!;
        const price = Number(btn.dataset.price);
        if (GameState.buyIntel(intelId, personId, price)) {
          SoundManager.trade();
          EventBus.emit('toast:show', { message: t('toast.intelPurchased'), kind: 'success' });
          this.renderNpc(container, npc.id);
        }
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-sell-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.dataset.sellItem!;
        const def = getItemDef(itemId);
        const res = GameState.sellItem(npc.id, itemId);
        if (res.sold) {
          SoundManager.trade();
          EventBus.emit('toast:show', {
            message: t('toast.soldItem', {
              item: def ? t(def.nameKey) : itemId,
              price: res.price,
            }),
            kind: 'success',
          });
          this.renderNpc(container, npc.id);
        }
      });
    });
  }

  renderPerson(container: HTMLElement, personId: string): void {
    const rec = GameState.investigation.getRecord(personId);
    if (!rec) return;

    const alreadyResolved = rec.status === 'rescued' || rec.status === 'recovered';
    const isAlive = rec.fate === 'alive';
    const dialogueKey = isAlive ? rec.aliveDialogueKey : rec.deceasedDialogueKey;
    const statusChipClass = isAlive ? 'chip-alive' : 'chip-deceased';

    container.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel" style="width:min(620px,94vw)">
          <div class="modal-header">
            <div class="modal-title-group">
              <h2>${rec.name}</h2>
              <div class="modal-subtitle">
                <span class="chip ${statusChipClass}">${t(isAlive ? 'case.fate.alive' : 'case.fate.deceased')}</span>
                &nbsp; ${t(`zone.${rec.zoneId}`)}
              </div>
            </div>
            <button class="modal-close" data-close>${t('ui.close')} (Esc)</button>
          </div>
          <div class="modal-body">
            <div class="dialogue-quote ${isAlive ? 'alive' : 'deceased'}">${t(dialogueKey)}</div>
            <div class="card-actions">
              ${
                alreadyResolved
                  ? `<span class="chip chip-healthy">${t('case.action.alreadyDone')}</span>`
                  : `<button class="btn ${isAlive ? 'btn-primary' : 'btn-amber'}" data-resolve-person="${rec.id}">
                      ${t(isAlive ? 'case.action.rescue' : 'case.action.recover')} (+${t('ui.credits', { amount: rec.rewardCredits })})
                    </button>`
              }
            </div>
          </div>
        </div>
      </div>
    `;

    this.bindCommonClose(container);
    container.querySelector('[data-resolve-person]')?.addEventListener('click', () => {
      const res = GameState.investigation.resolvePerson(personId);
      if (!res.resolved) return;

      GameState.credits += res.rewardCredits;
      if (res.recoveryItemId) {
        GameState.inventory.addItem(res.recoveryItemId, 1);
      }

      if (res.fate === 'alive') {
        SoundManager.rescue();
        EventBus.emit('toast:show', {
          message: t('toast.personRescued', { name: rec.name, credits: res.rewardCredits }),
          kind: 'success',
          durationMs: 4200,
        });
      } else {
        SoundManager.recovered();
        EventBus.emit('toast:show', {
          message: t('toast.personRecovered', { name: rec.name, credits: res.rewardCredits }),
          kind: 'info',
          durationMs: 4200,
        });
      }

      EventBus.emit('person:resolved', { personId, fate: res.fate! });
      EventBus.emit('state:changed');
      EventBus.emit('modal:close');

      if (res.allComplete && GameState.shouldOpenVictoryOnce()) {
        EventBus.emit('toast:show', {
          message: t('toast.allCasesResolved'),
          kind: 'success',
          durationMs: 5000,
        });
        window.setTimeout(() => {
          EventBus.emit('modal:open', { type: 'victory' });
        }, 500);
      }
    });
  }

  renderClue(container: HTMLElement, personId: string, alreadyDiscovered: boolean): void {
    const rec = GameState.investigation.getRecord(personId);
    if (!rec) return;

    container.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel" style="width:min(560px,92vw)">
          <div class="modal-header">
            <div class="modal-title-group">
              <h2>${t('case.clue.title')}</h2>
              <div class="modal-subtitle">${rec.name}</div>
            </div>
            <button class="modal-close" data-close>${t('ui.close')} (Esc)</button>
          </div>
          <div class="modal-body">
            <div class="dialogue-quote">${t(rec.clueNoteKey)}</div>
            <div class="card-meta">${alreadyDiscovered ? t('toast.clueRepeat') : t('case.clue.logged', { name: rec.name })}</div>
            <div class="card-actions" style="margin-top:14px">
              <button class="btn btn-primary" data-close>${t('ui.continue')}</button>
            </div>
          </div>
        </div>
      </div>
    `;
    this.bindCommonClose(container);
  }

  renderVictory(container: HTMLElement): void {
    const snap = GameState.getSnapshot();
    const listHtml = snap.missingPersons
      .map((rec) => {
        const isAlive = rec.status === 'rescued';
        return `
          <div class="list-row">
            <div class="list-row-info">
              <div class="list-row-title">${rec.name}</div>
              <div class="list-row-sub">${t(isAlive ? rec.resolvedAliveKey : rec.resolvedDeceasedKey)}</div>
            </div>
            <span class="chip ${isAlive ? 'chip-alive' : 'chip-deceased'}">${t(`case.status.${rec.status}`)}</span>
          </div>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel" style="width:min(680px,94vw)">
          <div class="modal-header">
            <div class="modal-title-group">
              <h2>${t('victory.title')}</h2>
              <div class="modal-subtitle">${t('victory.subtitle')}</div>
            </div>
            <button class="modal-close" data-close>${t('ui.close')}</button>
          </div>
          <div class="modal-body">
            <div class="summary-banner">
              <div>${t('victory.summary')}</div>
              <div style="margin-top:8px;display:flex;gap:12px">
                <span class="chip chip-alive">${t('victory.rescued', { count: snap.rescuedCount })}</span>
                <span class="chip chip-deceased">${t('victory.recovered', { count: snap.recoveredCount })}</span>
              </div>
            </div>
            ${listHtml}
            <div class="card-actions" style="margin-top:14px">
              <button class="btn btn-primary" data-restart>${t('ui.restart')}</button>
              <button class="btn btn-secondary" data-close>${t('victory.continueExploring')}</button>
            </div>
          </div>
        </div>
      </div>
    `;
    this.bindCommonClose(container);
    container.querySelector('[data-restart]')?.addEventListener('click', () => {
      SoundManager.uiClick();
      EventBus.emit('modal:close');
      EventBus.emit('game:restart');
    });
  }

  renderBloodDeath(container: HTMLElement, bloodPercent: number): void {
    container.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel blood-death-panel" style="width:min(540px,94vw)">
          <div class="modal-header" style="background:rgba(76,12,12,0.92);border-bottom-color:rgba(239,68,68,0.5)">
            <div class="modal-title-group">
              <h2 style="color:#fca5a5">${t('death.blood.title')}</h2>
              <div class="modal-subtitle" style="color:#f87171">${t('death.blood.subtitle')}</div>
            </div>
          </div>
          <div class="modal-body">
            <div class="blood-death-banner">
              <div class="blood-death-pct">🩸 ${bloodPercent}%</div>
              <div class="blood-death-level">${t('death.blood.levelLabel', { pct: bloodPercent, limit: FATAL_BLOOD_THRESHOLD_PCT })}</div>
            </div>
            <div class="dialogue-quote deceased" style="border-left-color:#ef4444">
              ${t('death.blood.detail', { pct: bloodPercent, limit: FATAL_BLOOD_THRESHOLD_PCT })}
            </div>
            <div class="card-actions" style="justify-content:center;margin-top:16px">
              <button class="btn btn-danger" style="padding:10px 22px;font-size:13px" data-restart>${t('ui.restart')}</button>
            </div>
          </div>
        </div>
      </div>
    `;
    container.querySelector('[data-restart]')?.addEventListener('click', () => {
      SoundManager.uiClick();
      EventBus.emit('modal:close');
      EventBus.emit('game:restart');
    });
  }

  renderTransportVan(container: HTMLElement): void {
    container.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel" style="width:min(540px,94vw)">
          <div class="modal-header">
            <div class="modal-title-group">
              <h2>${t('van.title')}</h2>
              <div class="modal-subtitle">${t('van.subtitle')}</div>
            </div>
            <button class="modal-close" data-close>${t('ui.close')} (Esc)</button>
          </div>
          <div class="modal-body">
            <div class="dialogue-quote">${t('van.desc')}</div>
            <div class="card-actions" style="flex-direction:column;align-items:stretch;gap:10px">
              <button class="btn btn-primary" data-van-clinic style="padding:11px 16px">
                🏥 ${t('van.goToClinicBtn')}
              </button>
              <button class="btn btn-secondary" data-van-apt style="padding:11px 16px">
                🏠 ${t('van.goToApartmentBtn')}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
    this.bindCommonClose(container);
    container.querySelector('[data-van-clinic]')?.addEventListener('click', () => {
      SoundManager.uiClick();
      EventBus.emit('modal:close');
      EventBus.emit('mission:return_apartment', { openClinic: true });
    });
    container.querySelector('[data-van-apt]')?.addEventListener('click', () => {
      SoundManager.uiClick();
      EventBus.emit('modal:close');
      EventBus.emit('mission:return_apartment', { openClinic: false });
    });
  }

  private bindCommonClose(container: HTMLElement): void {
    container.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SoundManager.uiClick();
        EventBus.emit('modal:close');
      });
    });
  }
}
