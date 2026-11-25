// GDD 15.4 — input no navegador.
// - Left/Right Shift distinguidos por KeyboardEvent.code (nunca `key`/`keyCode`; o Phaser 3 mapeia
//   por keyCode e não distingue os lados — por isso este listener próprio).
// - Dispara no keydown, ignora `repeat`, nunca depende do keyup do Shift.
// - preventDefault nas teclas mapeadas; limpa estado em blur/visibilitychange/fullscreenchange.
// - Detecta spam de Shift (Teclas de Aderência do Windows) e emite dica.
import { BALANCE } from '@/config/balance';
import { ACTIONS, SHIFT_CODES, type Action, type Binds } from '@/config/binds';
import type { EventBus } from './EventBus';
import type { GameEvents } from './events';

export class InputManager {
  private shiftTaps: number[] = [];
  private held = new Set<string>();
  private codeToActions = new Map<string, Action[]>();
  private keyCapture: ((code: string) => void) | null = null;

  constructor(
    private bus: EventBus<GameEvents>,
    binds: Binds,
  ) {
    this.setBinds(binds);
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onFocusLost);
    document.addEventListener('visibilitychange', this.onVisibility);
    document.addEventListener('fullscreenchange', this.onFocusLost);
  }

  setBinds(binds: Binds): void {
    this.codeToActions.clear();
    for (const action of ACTIONS) {
      for (const code of binds[action] ?? []) {
        const list = this.codeToActions.get(code) ?? [];
        list.push(action);
        this.codeToActions.set(code, list);
      }
    }
  }

  captureNextKey(onKey: (code: string) => void): void {
    this.keyCapture = onKey;
  }

  cancelKeyCapture(): void {
    this.keyCapture = null;
  }

  get capturingKey(): boolean {
    return this.keyCapture !== null;
  }

  /** Ação contínua (movimento): alguma tecla dessa ação está pressionada? */
  isDown(action: Action): boolean {
    for (const code of this.held) {
      if (this.codeToActions.get(code)?.includes(action)) return true;
    }
    return false;
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onFocusLost);
    document.removeEventListener('visibilitychange', this.onVisibility);
    document.removeEventListener('fullscreenchange', this.onFocusLost);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    // Nunca capturar combinações com Ctrl/Meta (Ctrl+W, Ctrl+Shift+T… são do navegador).
    if (e.ctrlKey || e.metaKey) return;
    const code = this.resolveCode(e);
    if (this.keyCapture) return this.deliverCapturedKey(e, code);
    const actions = this.codeToActions.get(code);
    if (!actions) return;
    e.preventDefault();
    this.held.add(code);
    if (e.repeat) return; // Shift segurado não dispara de novo
    if ((SHIFT_CODES as readonly string[]).includes(code)) this.trackStickyKeys(performance.now());
    for (const action of actions) this.bus.emit(`input:${action}`);
  };

  private deliverCapturedKey(e: KeyboardEvent, code: string): void {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    const onKey = this.keyCapture;
    this.keyCapture = null;
    this.held.clear();
    onKey?.(code);
  }

  private onKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(this.resolveCode(e));
  };

  /** Fallback por `location` para navegadores que entregam `code` vazio no Shift. */
  private resolveCode(e: KeyboardEvent): string {
    if (e.code) return e.code;
    if (e.key === 'Shift') return e.location === 2 ? 'ShiftRight' : 'ShiftLeft';
    return e.key;
  }

  private trackStickyKeys(t: number): void {
    const { toques, janelaMs } = BALANCE.stickyKeys;
    this.shiftTaps = this.shiftTaps.filter((x) => t - x < janelaMs);
    this.shiftTaps.push(t);
    if (this.shiftTaps.length >= toques) {
      this.bus.emit('ui:hintStickyKeys');
      this.shiftTaps = [];
    }
  }

  private onVisibility = (): void => {
    if (document.hidden) this.onFocusLost();
  };

  private onFocusLost = (): void => {
    this.held.clear();
    this.keyCapture = null;
    this.bus.emit('game:autoPause');
  };
}
