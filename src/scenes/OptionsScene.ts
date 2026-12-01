import Phaser from 'phaser';
import type { ControlContext, ControlsSource } from '@/core/controlsPanel';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '@/config/constants';
import { ACTION_NAMES, OPTION_TABS, bindHint, bindSlots, optionValueLabel, optionsOf, sliderFraction, sliderPercent, stepOption, type BindOption, type OptionDef, type OptionTab } from '@/config/options';
import type { Action } from '@/config/binds';
import { Subscriptions } from '@/core/EventBus';
import { tr } from '@/core/i18n';
import { assignKey, clearKey, defaultBinds, isOneHandLocked, type BindSlot, type RebindFailure, type RebindResult } from '@/core/keyBindings';
import { keyLabel, loadKeyboardLayout } from '@/core/keyNames';
import { applyBinds, bus, input, save } from '@/core/services';
import { fillTemplate } from '@/core/textTemplate';
import { applyAudio, applyColorFilters, applyDisplay, applyFps, isFullscreen, toggleFullscreen } from '@/ui/display';
import { drawKeySlots, drawSliderBar, drawToggle } from '@/ui/optionWidgets';
import { chalkText, INK } from '@/ui/text';

export interface OptionsData {
  from: string;
}

interface Row {
  label: Phaser.GameObjects.Text;
  value: Phaser.GameObjects.Text;
  widget?: Phaser.GameObjects.Container;
  def: OptionDef;
}

interface TabView {
  box: Phaser.GameObjects.Rectangle;
  text: Phaser.GameObjects.Text;
}

const PANEL = { x: 12, y: 12, w: GAME_WIDTH - 24, h: GAME_HEIGHT - 24 };
const TITLE_Y = PANEL.y + 18;
const TITLE_UNDERLINE = { width: 84, offsetY: 11 } as const;
const TABS_Y = PANEL.y + 48;
const TAB = { height: 16, gap: 8, activeAlpha: 0.14, idleStrokeAlpha: 0.3 } as const;
const ROW_Y0 = TABS_Y + 25;
const ROW_H = 18;
const VISIBLE_ROWS = 7;
const LABEL_X = PANEL.x + 36;
const VALUE_RIGHT = PANEL.x + PANEL.w - 32;
const SLIDER_SPLIT_X = VALUE_RIGHT - 50;
const HIGHLIGHT = { width: PANEL.w - 44, alpha: 0.09 } as const;
const HINT_BOX = { y: PANEL.y + PANEL.h - 37, height: 24, alpha: 0.35 } as const;
const FOOTER_Y = PANEL.y + PANEL.h - 11;
const TABS_ROW = -1;
const STATUS_MS = 2500;
const LANGUAGE_WARNING_MS = 5000;
const ACTIVATE_CODES = ['Enter', 'NumpadEnter', 'Space'];
const CLEAR_CODES = ['Backspace', 'Delete'];
const CANCEL_CODE = 'Escape';

const FAILURE_TEXT: Record<RebindFailure, (key: string) => string> = {
  reserved: (key) => fillTemplate(tr('{tecla} é reservada pelo jogo.'), { tecla: key }),
  lastKey: () => tr('Cada ação precisa de pelo menos uma tecla.'),
  oneHandLocked: () => tr('Desligue o modo uma mão para mudar esta tecla.'),
  oneHandKey: (key) => fillTemplate(tr('{tecla} é usada pelo modo uma mão.'), { tecla: key }),
};

export function openOptions(scene: Phaser.Scene): void {
  scene.scene.launch(SCENE_KEYS.options, { from: scene.scene.key } satisfies OptionsData);
  scene.scene.bringToTop(SCENE_KEYS.options);
}

function actionName(action: Action): string {
  return action === 'pause' ? tr('Pausa') : (ACTION_NAMES[action as keyof typeof ACTION_NAMES] ?? action);
}

export class OptionsScene extends Phaser.Scene implements ControlsSource {
  private subs = new Subscriptions();
  private from = '';
  private tab: OptionTab = 'video';
  private row = 0;
  private scrollTop = 0;
  private bindSlot: BindSlot = 0;
  private capturing = false;
  private status = '';
  private languageArmed = false;
  private statusTimer?: Phaser.Time.TimerEvent;
  private tabs: TabView[] = [];
  private highlight!: Phaser.GameObjects.Rectangle;
  private rows: Row[] = [];
  private cursor!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private hintBox!: Phaser.GameObjects.Rectangle;
  private moreAbove!: Phaser.GameObjects.Text;
  private moreBelow!: Phaser.GameObjects.Text;
  private onKeyDown = (e: KeyboardEvent) => {
    if (ACTIVATE_CODES.includes(e.code) && this.isFullscreenRow(this.current())) toggleFullscreen();
  };

  constructor() {
    super(SCENE_KEYS.options);
  }

  controlsContext(): ControlContext {
    return 'options';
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
    chalkText(this, GAME_WIDTH / 2, TITLE_Y, tr('Opções'), { size: 16, align: 'center', color: INK.dourado }).setOrigin(0.5);
    this.add.rectangle(GAME_WIDTH / 2, TITLE_Y + TITLE_UNDERLINE.offsetY, TITLE_UNDERLINE.width, 1, COLORS.giz, 0.5);
    this.createTabs();

    this.highlight = this.add.rectangle(GAME_WIDTH / 2, 0, HIGHLIGHT.width, ROW_H - 1, COLORS.giz, HIGHLIGHT.alpha).setVisible(false);
    this.cursor = chalkText(this, 0, 0, '▸', { size: 10, color: INK.dourado }).setOrigin(1, 0.5);
    this.moreAbove = chalkText(this, PANEL.x + PANEL.w - 16, ROW_Y0 - 7, '▲', { size: 7, color: INK.apagado }).setOrigin(0.5);
    this.moreBelow = chalkText(this, PANEL.x + PANEL.w - 16, ROW_Y0 + (VISIBLE_ROWS - 1) * ROW_H + 7, '▼', { size: 7, color: INK.apagado }).setOrigin(0.5);
    this.hintBox = this.add.rectangle(GAME_WIDTH / 2, HINT_BOX.y, HIGHLIGHT.width, HINT_BOX.height, COLORS.noite, HINT_BOX.alpha);
    this.hint = chalkText(this, GAME_WIDTH / 2, HINT_BOX.y, '', { size: 8, color: INK.apagado, align: 'center', wrap: HIGHLIGHT.width - 16 }).setOrigin(0.5);
    chalkText(this, GAME_WIDTH / 2, FOOTER_Y, tr('↑↓ escolher · ←→ mudar · Enter confirmar · Esc voltar'), {
      size: 7,
      color: INK.apagado,
      align: 'center',
    }).setOrigin(0.5);

    this.buildRows();
    this.bindControls();
    void loadKeyboardLayout().then(() => this.scene.isActive() && this.refresh());
  }

  private createTabs(): void {
    const tabW = HIGHLIGHT.width / OPTION_TABS.length;
    const left = GAME_WIDTH / 2 - HIGHLIGHT.width / 2;
    this.tabs = OPTION_TABS.map((tab, i) => {
      const x = left + tabW * (i + 0.5);
      const box = this.add.rectangle(x, TABS_Y, tabW - TAB.gap, TAB.height, COLORS.giz, 0);
      const text = chalkText(this, x, TABS_Y, tab.label, { size: 9, align: 'center' }).setOrigin(0.5);
      box.setInteractive({ useHandCursor: true }).on('pointerup', () => this.pickTab(tab.id));
      return { box, text };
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

  private isFullscreenRow(def: OptionDef | undefined): boolean {
    return def?.kind === 'action' && def.action === 'telaCheia';
  }

  private openTab(tab: OptionTab, row: number): void {
    this.cancelCapture();
    this.status = '';
    this.languageArmed = false;
    this.tab = tab;
    this.row = row;
    this.scrollTop = 0;
    this.buildRows();
  }

  private buildRows(): void {
    for (const row of this.rows) {
      row.label.destroy();
      row.value.destroy();
      row.widget?.destroy();
    }
    this.rows = this.defs().map((def, i) => this.createRow(def, i));
    this.row = Math.min(this.row, this.rows.length - 1);
    this.refresh();
  }

  private createRow(def: OptionDef, index: number): Row {
    const label = chalkText(this, LABEL_X, 0, def.label, { size: 9 }).setOrigin(0, 0.5);
    const value = chalkText(this, VALUE_RIGHT, 0, '', { size: 9 }).setOrigin(1, 0.5);
    if (def.kind !== 'info') {
      const zone = new Phaser.Geom.Rectangle(-8, -3, PANEL.x + PANEL.w - 20 - LABEL_X, label.height + 6);
      label.setInteractive({ hitArea: zone, hitAreaCallback: Phaser.Geom.Rectangle.Contains, useHandCursor: true });
      label.on('pointerover', () => !this.capturing && this.setRow(index));
      label.on('pointerup', (pointer: Phaser.Input.Pointer) => this.click(def, index, pointer));
    }
    return { label, value, def };
  }

  private click(def: OptionDef, index: number, pointer: Phaser.Input.Pointer): void {
    this.setRow(index);
    if (this.isFullscreenRow(def)) {
      bus.emit('ui:confirm');
      return toggleFullscreen();
    }
    if (def.kind === 'action' || def.kind === 'bind') return this.activate(def);
    this.step(def.kind === 'slider' && pointer.worldX < SLIDER_SPLIT_X ? -1 : 1);
  }

  private selectable(index: number): boolean {
    if (index === TABS_ROW) return true;
    const row = this.rows[index];
    return !!row && row.def.kind !== 'info';
  }

  private setRow(index: number): void {
    if (index !== this.row) {
      bus.emit('ui:navigate');
      this.disarmLanguageChange();
    }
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
    if (def.kind === 'bind') return this.pickBindSlot(dir < 0 ? 0 : 1);
    if (def.efeito === 'idioma' && this.inRun() && !this.languageArmed) return this.armLanguageChange();
    if (stepOption(def, save.data.opcoes, dir)) {
      bus.emit('ui:navigate');
      save.save();
      this.applyEffect(def);
    }
    this.refresh();
  }

  private stepTab(dir: -1 | 1): void {
    const index = OPTION_TABS.findIndex((tab) => tab.id === this.tab);
    const count = OPTION_TABS.length;
    this.pickTab(OPTION_TABS[(((index + dir) % count) + count) % count]!.id);
  }

  private pickTab(tab: OptionTab): void {
    if (tab !== this.tab) bus.emit('ui:navigate');
    this.openTab(tab, TABS_ROW);
  }

  private pickBindSlot(slot: BindSlot): void {
    if (slot !== this.bindSlot) bus.emit('ui:navigate');
    this.bindSlot = slot;
    this.refresh();
  }

  private activate(def: OptionDef): void {
    bus.emit('ui:confirm');
    if (def.kind === 'action') return this.restoreBinds();
    if (def.kind === 'bind') this.startCapture(def);
  }

  private confirm(): void {
    if (this.capturing) return;
    if (this.row === TABS_ROW) return this.moveRow(1);
    const def = this.current();
    if (!def || this.isFullscreenRow(def)) return;
    if (def.kind === 'action' || def.kind === 'bind') return this.activate(def);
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
    if (result.displaced) this.showStatus(fillTemplate(tr('{tecla} saiu de {acao}.'), { tecla: key, acao: actionName(result.displaced) }));
    else this.refresh();
  }

  private restoreBinds(): void {
    save.data.opcoes.binds = defaultBinds();
    save.save();
    applyBinds();
    this.showStatus(tr('Teclas restauradas.'));
  }

  private inRun(): boolean {
    return this.from !== SCENE_KEYS.title;
  }

  private disarmLanguageChange(): void {
    if (!this.languageArmed) return;
    this.languageArmed = false;
    this.status = '';
    this.statusTimer?.remove();
  }

  private armLanguageChange(): void {
    this.languageArmed = true;
    bus.emit('ui:navigate');
    this.showStatus(tr('Mudar o idioma recarrega o jogo e a aula de hoje será perdida. Aperte ←→ ou clique de novo para confirmar.'), LANGUAGE_WARNING_MS);
  }

  private showStatus(text: string, durationMs = STATUS_MS): void {
    this.status = text;
    this.statusTimer?.remove();
    this.statusTimer = this.time.delayedCall(durationMs, () => {
      this.status = '';
      this.languageArmed = false;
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
    else if (def.efeito === 'idioma') globalThis.location.reload();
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
    this.refreshHighlight();
    const hint = this.hintText();
    this.hint.setText(hint).setColor(this.languageArmed ? INK.perigo : INK.apagado);
    this.hintBox.setVisible(hint !== '');
  }

  private refreshHighlight(): void {
    const slot = this.row - this.scrollTop;
    const visible = this.row >= 0 && slot >= 0 && slot < VISIBLE_ROWS;
    this.highlight.setVisible(visible).setY(ROW_Y0 + slot * ROW_H);
  }

  private refreshTabs(): void {
    OPTION_TABS.forEach((tab, i) => {
      const { box, text } = this.tabs[i]!;
      const active = tab.id === this.tab;
      const focused = active && this.row === TABS_ROW;
      box.setFillStyle(COLORS.giz, active ? TAB.activeAlpha : 0);
      box.setStrokeStyle(1, focused ? COLORS.dourado : COLORS.giz, active ? 0.7 : TAB.idleStrokeAlpha);
      text.setColor(active ? INK.dourado : INK.apagado);
    });
  }

  private refreshRow(row: Row, index: number): void {
    const slot = index - this.scrollTop;
    const visible = slot >= 0 && slot < VISIBLE_ROWS;
    const y = ROW_Y0 + slot * ROW_H;
    row.widget?.destroy();
    row.widget = undefined;
    row.label.setVisible(visible).setY(y);
    row.value.setVisible(visible).setY(y);
    if (!visible) return;
    const selected = index === this.row;
    const dimmed = row.def.kind === 'info' || (row.def.kind === 'bind' && isOneHandLocked(row.def.action, save.data.opcoes.umaMao));
    row.label.setColor(selected ? INK.dourado : dimmed ? INK.apagado : INK.giz);
    row.widget = this.drawWidget(row.def, y, selected, dimmed);
    row.value.setVisible(!row.widget);
    if (row.widget) return;
    row.value.setText(this.valueText(row.def, selected)).setColor(selected ? INK.dourado : dimmed ? INK.apagado : INK.giz);
  }

  private drawWidget(def: OptionDef, y: number, selected: boolean, dimmed: boolean): Phaser.GameObjects.Container | undefined {
    const o = save.data.opcoes;
    if (def.kind === 'slider') return drawSliderBar(this, VALUE_RIGHT, y, sliderFraction(def, o), sliderPercent(def, o), selected);
    if (def.kind === 'toggle') return drawToggle(this, VALUE_RIGHT, y, def.get(o), optionValueLabel(def, o), selected);
    if (def.kind === 'bind') {
      return drawKeySlots(this, VALUE_RIGHT, y, bindSlots(def, o, selected ? this.bindSlot : null, selected && this.capturing), dimmed);
    }
    return undefined;
  }

  private valueText(def: OptionDef, selected: boolean): string {
    const o = save.data.opcoes;
    const value = optionValueLabel(def, o, { telaCheia: isFullscreen(), resolucao: `${this.game.canvas.width}×${this.game.canvas.height}` });
    return selected && def.kind === 'choice' ? `◂ ${value} ▸` : value;
  }

  private refreshCursor(): void {
    const row = this.rows[this.row];
    this.cursor.setVisible(this.row !== TABS_ROW && !!row?.label.visible);
    if (this.row === TABS_ROW || !row) return;
    this.cursor.setPosition(row.label.x - 4, row.label.y);
  }

  private hintText(): string {
    if (this.capturing) return tr('Aperte a nova tecla · Esc cancela · Backspace apaga');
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
