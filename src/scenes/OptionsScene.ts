import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '@/config/constants';
import { ACTION_NAMES, OPTION_TABS, bindHint, bindValueLabel, optionValueLabel, optionsOf, stepOption, type BindOption, type OptionDef, type OptionTab } from '@/config/options';
import type { Action } from '@/config/binds';
import { Subscriptions } from '@/core/EventBus';
import { assignKey, clearKey, defaultBinds, isOneHandLocked, type BindSlot, type RebindFailure, type RebindResult } from '@/core/keyBindings';
import { keyLabel, loadKeyboardLayout } from '@/core/keyNames';
import { applyBinds, bus, input, save } from '@/core/services';
import { applyAudio, applyColorFilters, applyDisplay, applyFps, isFullscreen, toggleFullscreen } from '@/ui/display';
import { chalkText, INK } from '@/ui/text';

export interface OptionsData {
  from: string;
}

interface Row {
  label: Phaser.GameObjects.Text;
  value: Phaser.GameObjects.Text;
  def?: OptionDef;
}

const PANEL = { x: 24, y: 20, w: GAME_WIDTH - 48, h: GAME_HEIGHT - 40 };
const TABS_Y = PANEL.y + 38;
const TAB_RULE_Y = TABS_Y + 11;
const ROW_Y0 = TAB_RULE_Y + 13;
const FOOTER_Y = PANEL.y + PANEL.h - 12;
const HINT_BOTTOM = FOOTER_Y - 7;
const ROW_H = 15;
const VISIBLE_ROWS = 9;
const LABEL_X = PANEL.x + 28;
const VALUE_X = PANEL.x + 190;
const TABS_ROW = -1;
const STATUS_MS = 2500;
const ACTIVATE_CODES = ['Enter', 'NumpadEnter', 'Space'];
const CLEAR_CODES = ['Backspace', 'Delete'];
const CANCEL_CODE = 'Escape';

const FAILURE_TEXT: Record<RebindFailure, (key: string) => string> = {
  reserved: (key) => `${key} é reservada pelo jogo.`,
  lastKey: () => 'Cada ação precisa de pelo menos uma tecla.',
  oneHandLocked: () => 'Desligue o modo uma mão para mudar esta tecla.',
  oneHandKey: (key) => `${key} é usada pelo modo uma mão.`,
};

export function openOptions(scene: Phaser.Scene): void {
  scene.scene.launch(SCENE_KEYS.options, { from: scene.scene.key } satisfies OptionsData);
  scene.scene.bringToTop(SCENE_KEYS.options);
}

function actionName(action: Action): string {
  return action === 'pause' ? 'Pausa' : (ACTION_NAMES[action as keyof typeof ACTION_NAMES] ?? action);
}

export class OptionsScene extends Phaser.Scene {
  private subs = new Subscriptions();
  private from = '';
  private tab: OptionTab = 'video';
  private row = 0;
  private scrollTop = 0;
  private bindSlot: BindSlot = 0;
  private capturing = false;
  private status = '';
  private statusTimer?: Phaser.Time.TimerEvent;
  private tabTexts: Phaser.GameObjects.Text[] = [];
  private rows: Row[] = [];
  private cursor!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private moreAbove!: Phaser.GameObjects.Text;
  private moreBelow!: Phaser.GameObjects.Text;
  private onKeyDown = (e: KeyboardEvent) => {
    if (ACTIVATE_CODES.includes(e.code) && this.isFullscreenRow(this.current())) toggleFullscreen();
  };

  constructor() {
    super(SCENE_KEYS.options);
  }

  create(data: OptionsData): void {
    this.from = data?.from ?? '';
    this.tab = 'video';
    this.row = 0;
    this.scrollTop = 0;
    this.bindSlot = 0;
    this.capturing = false;
    this.status = '';

    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, COLORS.noite, 0.7).setInteractive();
    this.add.rectangle(PANEL.x + PANEL.w / 2, PANEL.y + PANEL.h / 2, PANEL.w, PANEL.h, COLORS.lousa).setStrokeStyle(4, COLORS.lousaBorda);
    chalkText(this, GAME_WIDTH / 2, PANEL.y + 16, 'OPÇÕES', { size: 14, align: 'center' }).setOrigin(0.5);
    this.createTabs();
    this.add.rectangle(GAME_WIDTH / 2, TAB_RULE_Y, PANEL.w - 40, 1, COLORS.giz, 0.25);

    this.cursor = chalkText(this, 0, 0, '▸', { size: 10, color: INK.dourado }).setOrigin(1, 0.5);
    this.moreAbove = chalkText(this, PANEL.x + PANEL.w - 16, ROW_Y0 - 6, '▲', { size: 7, color: INK.apagado }).setOrigin(0.5);
    this.moreBelow = chalkText(this, PANEL.x + PANEL.w - 16, ROW_Y0 + (VISIBLE_ROWS - 1) * ROW_H + 6, '▼', { size: 7, color: INK.apagado }).setOrigin(0.5);
    this.hint = chalkText(this, GAME_WIDTH / 2, HINT_BOTTOM, '', { size: 8, color: INK.apagado, align: 'center', wrap: PANEL.w - 40 }).setOrigin(0.5, 1);
    chalkText(this, GAME_WIDTH / 2, FOOTER_Y, '↑↓ escolher · ←→ mudar · Enter confirmar · Esc voltar', {
      size: 7,
      color: INK.apagado,
      align: 'center',
    }).setOrigin(0.5);

    this.buildRows();
    this.bindControls();
    void loadKeyboardLayout().then(() => this.scene.isActive() && this.refresh());
  }

  private createTabs(): void {
    const tabW = (PANEL.w - 40) / OPTION_TABS.length;
    this.tabTexts = OPTION_TABS.map((tab, i) => {
      const text = chalkText(this, PANEL.x + 20 + tabW * (i + 0.5), TABS_Y, tab.label, { size: 10, align: 'center' }).setOrigin(0.5);
      text.setInteractive({ useHandCursor: true }).on('pointerup', () => this.openTab(tab.id, TABS_ROW));
      return text;
    });
  }

  private bindControls(): void {
    const on = (event: Parameters<typeof bus.on>[0], fn: () => void) => this.subs.add(bus.on(event, () => this.scene.isActive() && fn()));
    on('input:moveUp', () => this.moveRow(-1));
    on('input:moveDown', () => this.moveRow(1));
    on('input:moveLeft', () => this.step(-1));
    on('input:moveRight', () => this.step(1));
    on('input:confirm', () => this.confirm());
    on('input:pause', () => this.close());
    this.input.on('pointerdown', () => this.capturing && this.cancelCapture());
    this.input.on('wheel', (_p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => this.moveRow(dy > 0 ? 1 : -1));
    window.addEventListener('keydown', this.onKeyDown);
    this.scale.on(Phaser.Scale.Events.ENTER_FULLSCREEN, this.refresh, this);
    this.scale.on(Phaser.Scale.Events.LEAVE_FULLSCREEN, this.refresh, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.subs.dispose();
      input.cancelKeyCapture();
      window.removeEventListener('keydown', this.onKeyDown);
      this.scale.off(Phaser.Scale.Events.ENTER_FULLSCREEN, this.refresh, this);
      this.scale.off(Phaser.Scale.Events.LEAVE_FULLSCREEN, this.refresh, this);
    });
  }

  private defs(): OptionDef[] {
    return optionsOf(this.tab);
  }

  private current(): OptionDef | undefined {
    return this.row >= 0 ? this.defs()[this.row] : undefined;
  }

  private isBackRow(index: number): boolean {
    return index === this.rows.length - 1;
  }

  private isFullscreenRow(def: OptionDef | undefined): boolean {
    return def?.kind === 'action' && def.action === 'telaCheia';
  }

  private openTab(tab: OptionTab, row: number): void {
    this.cancelCapture();
    this.status = '';
    this.tab = tab;
    this.row = row;
    this.scrollTop = 0;
    this.buildRows();
  }

  private buildRows(): void {
    for (const row of this.rows) {
      row.label.destroy();
      row.value.destroy();
    }
    this.rows = this.defs().map((def, i) => this.createRow(def, i));
    const back = chalkText(this, LABEL_X, 0, 'Voltar', { size: 9 }).setOrigin(0, 0.5);
    back.setInteractive({ useHandCursor: true });
    back.on('pointerover', () => this.setRow(this.rows.length - 1));
    back.on('pointerup', () => this.close());
    this.rows.push({ label: back, value: chalkText(this, 0, 0, '', { size: 9 }) });
    this.row = Math.min(this.row, this.rows.length - 1);
    this.refresh();
  }

  private createRow(def: OptionDef, index: number): Row {
    const label = chalkText(this, LABEL_X, 0, def.label, { size: 9 }).setOrigin(0, 0.5);
    const value = chalkText(this, VALUE_X, 0, '', { size: 9 }).setOrigin(0, 0.5);
    if (def.kind !== 'info') {
      const zone = new Phaser.Geom.Rectangle(-8, -3, PANEL.x + PANEL.w - 20 - LABEL_X, label.height + 6);
      label.setInteractive(zone, Phaser.Geom.Rectangle.Contains);
      label.on('pointerover', () => !this.capturing && this.setRow(index));
      label.on('pointerup', (pointer: Phaser.Input.Pointer) => this.click(def, index, pointer));
    }
    return { label, value, def };
  }

  private click(def: OptionDef, index: number, pointer: Phaser.Input.Pointer): void {
    this.setRow(index);
    if (this.isFullscreenRow(def)) return toggleFullscreen();
    if (def.kind === 'action') return this.restoreBinds();
    if (def.kind === 'bind') return this.startCapture(def);
    this.step(def.kind === 'slider' && pointer.worldX < VALUE_X + 40 ? -1 : 1);
  }

  private selectable(index: number): boolean {
    if (index === TABS_ROW) return true;
    const row = this.rows[index];
    return !!row && row.def?.kind !== 'info';
  }

  private setRow(index: number): void {
    this.row = index;
    this.refresh();
  }

  private moveRow(dir: -1 | 1): void {
    if (this.capturing) return;
    const count = this.rows.length + 1;
    let index = this.row;
    for (let k = 0; k < count; k++) {
      index = ((((index + 1 + dir) % count) + count) % count) - 1;
      if (this.selectable(index)) break;
    }
    this.setRow(index);
  }

  private step(dir: -1 | 1): void {
    if (this.capturing) return;
    if (this.row === TABS_ROW) return this.stepTab(dir);
    const def = this.current();
    if (!def) return;
    if (def.kind === 'bind') {
      this.bindSlot = dir < 0 ? 0 : 1;
      return this.refresh();
    }
    if (stepOption(def, save.data.opcoes, dir)) {
      save.save();
      this.applyEffect(def);
    }
    this.refresh();
  }

  private stepTab(dir: -1 | 1): void {
    const index = OPTION_TABS.findIndex((tab) => tab.id === this.tab);
    const count = OPTION_TABS.length;
    this.openTab(OPTION_TABS[(((index + dir) % count) + count) % count]!.id, TABS_ROW);
  }

  private confirm(): void {
    if (this.capturing) return;
    if (this.isBackRow(this.row)) return this.close();
    if (this.row === TABS_ROW) return this.moveRow(1);
    const def = this.current();
    if (!def || this.isFullscreenRow(def)) return;
    if (def.kind === 'action') return this.restoreBinds();
    if (def.kind === 'bind') return this.startCapture(def);
    this.step(1);
  }

  private startCapture(def: BindOption): void {
    if (isOneHandLocked(def.action, save.data.opcoes.umaMao)) return this.showStatus(FAILURE_TEXT.oneHandLocked(''));
    this.capturing = true;
    this.status = '';
    input.captureNextKey((code) => this.onCapturedKey(def, code));
    this.refresh();
  }

  private cancelCapture(): void {
    if (!this.capturing) return;
    this.capturing = false;
    input.cancelKeyCapture();
    this.refresh();
  }

  private onCapturedKey(def: BindOption, code: string): void {
    if (!this.scene.isActive()) return;
    this.capturing = false;
    if (code === CANCEL_CODE) return this.refresh();
    const binds = save.data.opcoes.binds;
    const result = CLEAR_CODES.includes(code) ? clearKey(binds, def.action, this.bindSlot) : assignKey(binds, def.action, this.bindSlot, code, save.data.opcoes.umaMao);
    this.applyRebind(result, keyLabel(code));
  }

  private applyRebind(result: RebindResult, key: string): void {
    if (!result.ok) return this.showStatus(FAILURE_TEXT[result.reason](key));
    save.data.opcoes.binds = result.binds;
    save.save();
    applyBinds();
    if (result.displaced) this.showStatus(`${key} saiu de ${actionName(result.displaced)}.`);
    else this.refresh();
  }

  private restoreBinds(): void {
    save.data.opcoes.binds = defaultBinds();
    save.save();
    applyBinds();
    this.showStatus('Teclas restauradas.');
  }

  private showStatus(text: string): void {
    this.status = text;
    this.statusTimer?.remove();
    this.statusTimer = this.time.delayedCall(STATUS_MS, () => {
      this.status = '';
      if (this.scene.isActive()) this.refresh();
    });
    this.refresh();
  }

  private applyEffect(def: OptionDef): void {
    if (def.efeito === 'display') applyDisplay();
    else if (def.efeito === 'audio') applyAudio();
    else if (def.efeito === 'fps') applyFps();
    else if (def.efeito === 'binds') applyBinds();
    else if (def.efeito === 'colorFilter') applyColorFilters();
  }

  private keepRowVisible(): void {
    if (this.row < 0) return;
    if (this.row < this.scrollTop) this.scrollTop = this.row;
    if (this.row >= this.scrollTop + VISIBLE_ROWS) this.scrollTop = this.row - VISIBLE_ROWS + 1;
  }

  private refresh(): void {
    this.keepRowVisible();
    this.refreshTabs();
    this.rows.forEach((row, i) => this.refreshRow(row, i));
    this.moreAbove.setVisible(this.scrollTop > 0);
    this.moreBelow.setVisible(this.scrollTop + VISIBLE_ROWS < this.rows.length);
    this.refreshCursor();
    this.hint.setText(this.hintText());
  }

  private refreshTabs(): void {
    OPTION_TABS.forEach((tab, i) => {
      const text = this.tabTexts[i]!;
      const active = tab.id === this.tab;
      text.setText(active ? `[${tab.label}]` : tab.label);
      text.setColor(active ? (this.row === TABS_ROW ? INK.dourado : INK.giz) : INK.apagado);
    });
  }

  private refreshRow(row: Row, index: number): void {
    const slot = index - this.scrollTop;
    const visible = slot >= 0 && slot < VISIBLE_ROWS;
    const y = ROW_Y0 + slot * ROW_H;
    row.label.setVisible(visible).setY(y);
    row.value.setVisible(visible).setY(y);
    if (!visible) return;
    const selected = index === this.row;
    const dimmed = row.def?.kind === 'info' || (row.def?.kind === 'bind' && isOneHandLocked(row.def.action, save.data.opcoes.umaMao));
    row.label.setColor(selected ? INK.dourado : dimmed ? INK.apagado : INK.giz);
    if (!row.def) return;
    row.value.setText(this.valueText(row.def, selected)).setColor(selected ? INK.dourado : dimmed ? INK.apagado : INK.giz);
  }

  private valueText(def: OptionDef, selected: boolean): string {
    const o = save.data.opcoes;
    if (def.kind === 'bind') return bindValueLabel(def, o, selected ? this.bindSlot : null, selected && this.capturing);
    const value = optionValueLabel(def, o, { telaCheia: isFullscreen(), resolucao: `${this.game.canvas.width}×${this.game.canvas.height}` });
    return selected && (def.kind === 'choice' || def.kind === 'slider') ? `◂ ${value} ▸` : value;
  }

  private refreshCursor(): void {
    if (this.row === TABS_ROW) {
      const tab = this.tabTexts[OPTION_TABS.findIndex((t) => t.id === this.tab)]!;
      this.cursor.setPosition(tab.x - tab.displayWidth / 2 - 3, tab.y);
      return;
    }
    const row = this.rows[this.row]!;
    this.cursor.setPosition(row.label.x - 4, row.label.y);
  }

  private hintText(): string {
    if (this.capturing) return 'Aperte a nova tecla · Esc cancela · Backspace apaga';
    if (this.status) return this.status;
    const def = this.current();
    if (def?.kind === 'bind') return bindHint(def, save.data.opcoes);
    return def?.dica ?? '';
  }

  private close(): void {
    this.cancelCapture();
    save.save();
    const from = this.from;
    this.scene.stop();
    if (from) this.scene.get(from).events.emit('options:closed');
  }
}
