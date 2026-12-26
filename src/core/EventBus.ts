import type {
  CombatLaunchData,
  CombatResult,
  DoctorMinigameResult,
  Locale,
  ModalState,
  PromptTarget,
  ToastPayload,
} from './types';

export interface GameEventMap {
  'state:changed': void;
  'locale:changed': Locale;
  'toast:show': ToastPayload;
  'modal:open': ModalState;
  'modal:close': void;
  'doctor:start': void;
  'doctor:complete': DoctorMinigameResult;
  'combat:start': CombatLaunchData;
  'combat:complete': CombatResult;
  'world:prompt': { pickup: PromptTarget | null; interact: PromptTarget | null };
  'player:damaged': { amount: number; injuryKey?: string };
  'obstacle:cleared': { obstacleId: string };
  'person:resolved': { personId: string; fate: 'alive' | 'deceased' };
  'clue:discovered': { personId: string };
  'world:started': void;
  'game:restart': void;
  'mission:deploy': void;
  'mission:return_apartment': { openClinic?: boolean };
}

type Listener<T> = (payload: T) => void;

class TypedEventBus {
  private listeners = new Map<keyof GameEventMap, Set<Listener<unknown>>>();

  on<K extends keyof GameEventMap>(event: K, listener: Listener<GameEventMap[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(listener as Listener<unknown>);
    return () => this.off(event, listener);
  }

  off<K extends keyof GameEventMap>(event: K, listener: Listener<GameEventMap[K]>): void {
    const set = this.listeners.get(event);
    if (!set) return;
    set.delete(listener as Listener<unknown>);
  }

  emit<K extends keyof GameEventMap>(
    event: K,
    ...args: GameEventMap[K] extends void ? [] : [GameEventMap[K]]
  ): void {
    const set = this.listeners.get(event);
    if (!set) return;
    const payload = args[0] as GameEventMap[K];
    set.forEach((listener) => {
      listener(payload);
    });
  }

  clear(): void {
    this.listeners.clear();
  }
}

export const EventBus = new TypedEventBus();
