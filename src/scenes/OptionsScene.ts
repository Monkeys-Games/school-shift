// Tela de Opções (abre por cima do Título ou da Pausa). Desenhada a partir de src/config/options.ts:
// para adicionar uma opção, mexa só na lista de dados.
import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '@/config/constants';
import { OPTION_TABS, optionValueLabel, optionsOf, stepOption, type OptionDef, type OptionTab } from '@/config/options';
import { Subscriptions } from '@/core/EventBus';
import { bus, save } from '@/core/services';
import { applyAudio, applyDisplay, applyFps, isFullscreen, toggleFullscreen } from '@/ui/display';
import { chalkText, INK } from '@/ui/text';

export interface OptionsData {
  /** Cena que abriu as Opções; recebe o evento 'options:closed' ao fechar. */
  from: string;
}

const PAINEL = { x: 24, y: 20, w: GAME_WIDTH - 48, h: GAME_HEIGHT - 40 };
const LINHA_Y0 = 78;
const LINHA_H = 16;
const COL_LABEL = PAINEL.x + 28;
const COL_VALOR = PAINEL.x + 190;

/** Abre as Opções por cima de `scene`. A cena chamadora deve ignorar a própria entrada até 'options:closed'. */
export function openOptions(scene: Phaser.Scene): void {
  scene.scene.launch(SCENE_KEYS.options, { from: scene.scene.key } satisfies OptionsData);
  scene.scene.bringToTop(SCENE_KEYS.options);
}

export class OptionsScene extends Phaser.Scene {
  private subs = new Subscriptions();
  private from = '';
  private tab: OptionTab = 'video';
  /** −1 = linha das abas; 0.. = opção; n = "Voltar". */
  private row = 0;
  private tabTexts: Phaser.GameObjects.Text[] = [];
  private rowObjs: { label: Phaser.GameObjects.Text; valor: Phaser.GameObjects.Text; def?: OptionDef }[] = [];
  private cursor!: Phaser.GameObjects.Text;
  private dica!: Phaser.GameObjects.Text;
  private onKeyDown = (e: KeyboardEvent) => {
    // Tela cheia precisa nascer de um evento do usuário: tratado aqui, direto no DOM.
    if ((e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') && this.atual()?.kind === 'action') toggleFullscreen();
  };

  constructor() {
    super(SCENE_KEYS.options);
  }

  create(data: OptionsData): void {
    this.from = data?.from ?? '';
    this.tab = 'video';
    this.row = 0;

    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, COLORS.noite, 0.7).setInteractive(); // bloqueia cliques atrás
    this.add
      .rectangle(PAINEL.x + PAINEL.w / 2, PAINEL.y + PAINEL.h / 2, PAINEL.w, PAINEL.h, COLORS.lousa)
      .setStrokeStyle(4, COLORS.lousaBorda);
    chalkText(this, GAME_WIDTH / 2, PAINEL.y + 16, 'OPÇÕES', { size: 14, align: 'center' }).setOrigin(0.5);

    const tabW = (PAINEL.w - 40) / OPTION_TABS.length;
    this.tabTexts = OPTION_TABS.map((t, i) => {
      const txt = chalkText(this, PAINEL.x + 20 + tabW * (i + 0.5), PAINEL.y + 38, t.label, { size: 10, align: 'center' }).setOrigin(0.5);
      txt.setInteractive({ useHandCursor: true }).on('pointerup', () => {
        this.tab = t.id;
        this.row = -1;
        this.buildRows();
      });
      return txt;
    });

    this.cursor = chalkText(this, 0, 0, '▸', { size: 10, color: INK.dourado }).setOrigin(1, 0.5);
    this.dica = chalkText(this, GAME_WIDTH / 2, PAINEL.y + PAINEL.h - 30, '', {
      size: 8,
      color: INK.apagado,
      align: 'center',
      wrap: PAINEL.w - 40,
    }).setOrigin(0.5, 0);
    chalkText(this, GAME_WIDTH / 2, PAINEL.y + PAINEL.h - 12, '↑↓ escolher · ←→ mudar · Enter confirmar · Esc voltar', {
      size: 7,
      color: INK.apagado,
      align: 'center',
    }).setOrigin(0.5);

    this.buildRows();

    const on = (ev: Parameters<typeof bus.on>[0], fn: () => void) => this.subs.add(bus.on(ev, () => this.scene.isActive() && fn()));
    on('input:moveUp', () => this.moveRow(-1));
    on('input:moveDown', () => this.moveRow(1));
    on('input:moveLeft', () => this.step(-1));
    on('input:moveRight', () => this.step(1));
    on('input:confirm', () => this.confirm());
    on('input:pause', () => this.close());
    window.addEventListener('keydown', this.onKeyDown);
    this.scale.on(Phaser.Scale.Events.ENTER_FULLSCREEN, this.refresh, this);
    this.scale.on(Phaser.Scale.Events.LEAVE_FULLSCREEN, this.refresh, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.subs.dispose();
      window.removeEventListener('keydown', this.onKeyDown);
      this.scale.off(Phaser.Scale.Events.ENTER_FULLSCREEN, this.refresh, this);
      this.scale.off(Phaser.Scale.Events.LEAVE_FULLSCREEN, this.refresh, this);
    });
  }

  private defs(): OptionDef[] {
    return optionsOf(this.tab);
  }

  private atual(): OptionDef | undefined {
    return this.row >= 0 ? this.defs()[this.row] : undefined;
  }

  private buildRows(): void {
    for (const r of this.rowObjs) {
      r.label.destroy();
      r.valor.destroy();
    }
    this.rowObjs = [];
    const defs = this.defs();
    defs.forEach((def, i) => {
      const y = LINHA_Y0 + i * LINHA_H;
      const label = chalkText(this, COL_LABEL, y, def.label, { size: 9 }).setOrigin(0, 0.5);
      const valor = chalkText(this, COL_VALOR, y, '', { size: 9 }).setOrigin(0, 0.5);
      if (def.kind !== 'info') {
        const zona = new Phaser.Geom.Rectangle(-8, -3, PAINEL.x + PAINEL.w - 20 - COL_LABEL, label.height + 6);
        label.setInteractive(zona, Phaser.Geom.Rectangle.Contains);
        label.on('pointerover', () => this.setRow(i));
        label.on('pointerup', (p: Phaser.Input.Pointer) => {
          this.setRow(i);
          if (def.kind === 'action') toggleFullscreen(); // dentro do clique: o navegador permite
          else this.step(def.kind === 'slider' && p.worldX < COL_VALOR + 40 ? -1 : 1);
        });
      }
      this.rowObjs.push({ label, valor, def });
    });
    const yVoltar = LINHA_Y0 + defs.length * LINHA_H + 8;
    const voltar = chalkText(this, COL_LABEL, yVoltar, 'Voltar', { size: 9 }).setOrigin(0, 0.5);
    voltar.setInteractive({ useHandCursor: true });
    voltar.on('pointerover', () => this.setRow(defs.length));
    voltar.on('pointerup', () => this.close());
    this.rowObjs.push({ label: voltar, valor: chalkText(this, 0, 0, '', { size: 9 }) });
    if (this.row >= this.rowObjs.length) this.row = this.rowObjs.length - 1;
    this.refresh();
  }

  private selecionavel(i: number): boolean {
    if (i === -1) return true;
    const r = this.rowObjs[i];
    return !!r && r.def?.kind !== 'info';
  }

  private setRow(i: number): void {
    this.row = i;
    this.refresh();
  }

  private moveRow(dir: -1 | 1): void {
    const n = this.rowObjs.length + 1; // + linha das abas
    let i = this.row;
    for (let k = 0; k < n; k++) {
      i = ((((i + 1 + dir) % n) + n) % n) - 1;
      if (this.selecionavel(i)) break;
    }
    this.setRow(i);
  }

  private step(dir: -1 | 1): void {
    if (this.row === -1) {
      const idx = OPTION_TABS.findIndex((t) => t.id === this.tab);
      const n = OPTION_TABS.length;
      this.tab = OPTION_TABS[(((idx + dir) % n) + n) % n]!.id;
      this.buildRows();
      return;
    }
    const def = this.atual();
    if (!def) return;
    if (stepOption(def, save.data.opcoes, dir)) {
      save.save();
      this.aplicar(def);
    }
    this.refresh();
  }

  private confirm(): void {
    if (this.row === this.rowObjs.length - 1) return this.close();
    if (this.row === -1) return this.moveRow(1);
    const def = this.atual();
    // 'action' (tela cheia) já foi tratada no keydown do DOM.
    if (def && def.kind !== 'action') this.step(1);
  }

  private aplicar(def: OptionDef): void {
    if (def.efeito === 'display') applyDisplay();
    else if (def.efeito === 'audio') applyAudio();
    else if (def.efeito === 'fps') applyFps();
  }

  private refresh(): void {
    OPTION_TABS.forEach((t, i) => {
      const txt = this.tabTexts[i]!;
      const ativa = t.id === this.tab;
      txt.setText(ativa ? `[${t.label}]` : t.label);
      txt.setColor(ativa ? (this.row === -1 ? INK.dourado : INK.giz) : INK.apagado);
    });
    const extra = { telaCheia: isFullscreen(), resolucao: `${this.game.canvas.width}×${this.game.canvas.height}` };
    this.rowObjs.forEach((r, i) => {
      const sel = i === this.row;
      const info = r.def?.kind === 'info';
      r.label.setColor(sel ? INK.dourado : info ? INK.apagado : INK.giz);
      if (r.def) {
        const v = optionValueLabel(r.def, save.data.opcoes, extra);
        const setas = sel && (r.def.kind === 'choice' || r.def.kind === 'slider') ? `◂ ${v} ▸` : v;
        r.valor.setText(setas).setColor(sel ? INK.dourado : INK.giz);
      }
    });
    if (this.row === -1) {
      const t = this.tabTexts[OPTION_TABS.findIndex((x) => x.id === this.tab)]!;
      this.cursor.setPosition(t.x - t.displayWidth / 2 - 3, t.y);
    } else {
      const r = this.rowObjs[this.row]!;
      this.cursor.setPosition(r.label.x - 4, r.label.y);
    }
    this.dica.setText(this.atual()?.dica ?? '');
  }

  private close(): void {
    save.save();
    const from = this.from;
    this.scene.stop();
    if (from) this.scene.get(from).events.emit('options:closed');
  }
}
