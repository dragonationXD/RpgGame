import { EventBus } from '../core/EventBus';
import { GameState } from '../core/GameState';
import { SoundManager } from '../core/SoundManager';
import type { ModalState } from '../core/types';
import { I18nManager, t } from '../i18n/I18nManager';
import { DialogueModal } from './DialogueModal';
import { HudView } from './HudView';
import { InventoryModal } from './InventoryModal';
import { MedicalSheetModal } from './MedicalSheetModal';
import { PartyDossierModal } from './PartyDossierModal';
import { ToastManager } from './ToastManager';

export class UIManager {
  private hud: HudView;
  private modalHost: HTMLElement;
  private visionOverlay: HTMLElement;
  private gameContainer: HTMLElement | null;
  private inventoryModal = new InventoryModal();
  private medicalSheetModal = new MedicalSheetModal();
  private partyModal = new PartyDossierModal();
  private dialogueModal = new DialogueModal();
  private currentModal: ModalState = { type: 'none' };
  private worldStarted = false;

  constructor(uiRoot: HTMLElement) {
    this.gameContainer = document.getElementById('game-container');
    this.visionOverlay = document.createElement('div');
    this.visionOverlay.className = 'vision-overlay';
    document.body.appendChild(this.visionOverlay);

    new ToastManager(uiRoot);
    this.hud = new HudView(uiRoot);

    this.modalHost = document.createElement('div');
    this.modalHost.className = 'hidden';
    uiRoot.appendChild(this.modalHost);

    this.bindEvents();
    this.bindGlobalHotkeys();
  }

  isAnyModalOpen(): boolean {
    return this.currentModal.type !== 'none';
  }

  /**
   * Applies conjunctivitis vision blur and eye-loss peripheral darkness
   * only during field exploration (keeps the Doctor's surgical view crystal clear).
   */
  private syncVisionEffects(): void {
    const activeInField =
      this.worldStarted && !GameState.inDoctorMinigame && !GameState.inCombat;
    if (this.gameContainer) {
      this.gameContainer.classList.remove('blur-mild', 'blur-heavy', 'blind-total');
    }
    this.visionOverlay.className = 'vision-overlay';
    this.visionOverlay.innerHTML = '';

    if (!activeInField) return;

    const snap = GameState.getSnapshot();
    const lostLeft = snap.permanentLosses.lostEyes.includes('left_eye');
    const lostRight = snap.permanentLosses.lostEyes.includes('right_eye');
    const hasConjunctivitis = snap.conjunctivitisCount > 0;

    if (snap.isTotallyBlind) {
      this.gameContainer?.classList.add('blind-total');
      this.visionOverlay.classList.add('eye-both-lost');
      this.visionOverlay.innerHTML = `
        <div class="blind-banner">${t('vision.blindTitle')}</div>
        <div class="blind-sub">${t('vision.blindSub')}</div>
      `;
      return;
    }

    if (snap.conjunctivitisCount >= 2) {
      this.gameContainer?.classList.add('blur-heavy');
    } else if (hasConjunctivitis) {
      this.gameContainer?.classList.add('blur-mild');
    }

    if (lostLeft) {
      this.visionOverlay.classList.add('eye-left-lost');
    } else if (lostRight) {
      this.visionOverlay.classList.add('eye-right-lost');
    } else if (hasConjunctivitis) {
      this.visionOverlay.classList.add('conjunctivitis');
    }
  }

  private bindEvents(): void {
    EventBus.on('world:started', () => {
      this.worldStarted = true;
      this.hud.setVisible(!GameState.inDoctorMinigame && !GameState.inCombat);
      this.syncVisionEffects();
    });

    EventBus.on('state:changed', () => {
      const showHud =
        this.worldStarted && !GameState.inDoctorMinigame && !GameState.inCombat;
      this.hud.setVisible(showHud);
      this.syncVisionEffects();
    });

    EventBus.on('doctor:start', () => {
      this.hud.setVisible(false);
      this.syncVisionEffects();
    });

    EventBus.on('doctor:complete', () => {
      if (this.worldStarted) {
        this.hud.setVisible(true);
      }
      this.syncVisionEffects();
    });

    EventBus.on('combat:start', () => {
      this.hud.setVisible(false);
      this.syncVisionEffects();
    });

    EventBus.on('combat:complete', () => {
      if (this.worldStarted) {
        this.hud.setVisible(true);
      }
      this.syncVisionEffects();
    });

    EventBus.on('modal:open', (modal) => {
      this.currentModal = modal;
      if (modal.type === 'party' && modal.initialTab) {
        this.partyModal.setTab(modal.initialTab);
      }
      this.renderCurrentModal();
    });

    EventBus.on('modal:close', () => {
      this.currentModal = { type: 'none' };
      this.modalHost.classList.add('hidden');
      this.modalHost.innerHTML = '';
    });

    EventBus.on('locale:changed', () => {
      this.hud.render();
      this.syncVisionEffects();
      if (this.currentModal.type !== 'none') {
        this.renderCurrentModal();
      }
    });
  }

  private renderCurrentModal(): void {
    if (this.currentModal.type === 'none') {
      this.modalHost.classList.add('hidden');
      this.modalHost.innerHTML = '';
      return;
    }

    this.modalHost.classList.remove('hidden');
    switch (this.currentModal.type) {
      case 'inventory':
        this.inventoryModal.render(this.modalHost);
        break;
      case 'party':
        this.partyModal.render(this.modalHost);
        break;
      case 'medical_sheet':
        this.medicalSheetModal.render(this.modalHost, this.currentModal.isIntro);
        break;
      case 'npc':
        this.dialogueModal.renderNpc(this.modalHost, this.currentModal.npcId);
        break;
      case 'person':
        this.dialogueModal.renderPerson(this.modalHost, this.currentModal.personId);
        break;
      case 'clue':
        this.dialogueModal.renderClue(
          this.modalHost,
          this.currentModal.personId,
          this.currentModal.alreadyDiscovered,
        );
        break;
      case 'victory':
        this.dialogueModal.renderVictory(this.modalHost);
        break;
      case 'blood_death':
        this.dialogueModal.renderBloodDeath(this.modalHost, this.currentModal.bloodPercent);
        break;
      case 'transport_van':
        this.dialogueModal.renderTransportVan(this.modalHost);
        break;
    }
  }

  /** Centralized global hotkey handler preventing duplicate listeners or key conflicts. */
  private bindGlobalHotkeys(): void {
    window.addEventListener('keydown', (event) => {
      if (!this.worldStarted || GameState.inDoctorMinigame || GameState.inCombat) return;
      if (event.repeat) return;

      const key = event.key.toLowerCase();

      if (this.currentModal.type === 'blood_death') {
        if (key === 'l') {
          event.preventDefault();
          SoundManager.uiClick();
          I18nManager.toggleLocale();
        }
        return;
      }

      if (key === 'escape') {
        if (this.isAnyModalOpen()) {
          event.preventDefault();
          SoundManager.uiClick();
          EventBus.emit('modal:close');
        }
        return;
      }

      if (key === 'e') {
        event.preventDefault();
        SoundManager.uiClick();
        if (this.currentModal.type === 'inventory') {
          EventBus.emit('modal:close');
        } else {
          EventBus.emit('modal:open', { type: 'inventory' });
        }
        return;
      }

      if (key === 'p' || key === 'tab') {
        event.preventDefault();
        SoundManager.uiClick();
        if (this.currentModal.type === 'party') {
          EventBus.emit('modal:close');
        } else {
          EventBus.emit('modal:open', { type: 'party', initialTab: 'squad' });
        }
        return;
      }

      if (key === 'm') {
        event.preventDefault();
        SoundManager.uiClick();
        if (this.currentModal.type === 'medical_sheet') {
          EventBus.emit('modal:close');
        } else {
          EventBus.emit('modal:open', { type: 'medical_sheet', isIntro: false });
        }
        return;
      }

      if (key === 'l') {
        event.preventDefault();
        SoundManager.uiClick();
        I18nManager.toggleLocale();
        EventBus.emit('toast:show', {
          message: t('game.langSwitched'),
          kind: 'info',
          durationMs: 1800,
        });
      }
    });
  }
}
