import { EventBus } from '../core/EventBus';
import type { ToastPayload } from '../core/types';

export class ToastManager {
  private container: HTMLElement;

  constructor(parent: HTMLElement) {
    this.container = document.createElement('div');
    this.container.className = 'toast-container';
    parent.appendChild(this.container);

    EventBus.on('toast:show', (payload) => this.show(payload));
  }

  show(payload: ToastPayload): void {
    const el = document.createElement('div');
    el.className = `toast ${payload.kind ?? 'info'}`;
    el.textContent = payload.message;
    this.container.appendChild(el);

    const duration = payload.durationMs ?? 3000;
    window.setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      window.setTimeout(() => el.remove(), 260);
    }, duration);
  }
}
