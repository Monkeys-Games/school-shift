// Lista de menu reutilizável (Título, Pausa, Opções): teclado (setas/WASD + Enter/Espaço) e mouse.
import Phaser from 'phaser';
import { bus } from '@/core/services';
import { Subscriptions } from '@/core/EventBus';
import { chalkText, INK } from './text';

export interface MenuItem {
  label: () => string;
  /** Enter/Espaço/clique. */
  onConfirm?: () => void;
  /** ←/→. Clique na metade esquerda/direita da linha também chama estes. */
  onLeft?: () => void;
  onRight?: () => void;
  /** Linha que não recebe seleção (ex.: informação). */
  inerte?: boolean;
}

export interface MenuOptions {
  size?: number;
  spacing?: number;
  align?: 'left' | 'center';
  /** Largura da área clicável (px lógicos). */
  width?: number;
  onSelect?: (index: number) => void;
}

export class MenuList {
  readonly texts: Phaser.GameObjects.Text[] = [];
  index = 0;
  /** Desligado = ignora teclado e mouse (ex.: enquanto as Opções estão abertas por cima). */
  enabled = true;
  private subs = new Subscriptions();
  private readonly cursor: Phaser.GameObjects.Text;

  constructor(
    private scene: Phaser.Scene,
    x: number,
    y: number,
    private items: MenuItem[],
    private opts: MenuOptions = {},
  ) {
    const size = opts.size ?? 10;
    const spacing = opts.spacing ?? size + 6;
    const width = opts.width ?? 200;
    const align = opts.align ?? 'center';
    items.forEach((item, i) => {
      const t = chalkText(scene, x, y + i * spacing, item.label(), { size, align }).setOrigin(align === 'center' ? 0.5 : 0, 0.5);
      if (!item.inerte) {
        const zona = new Phaser.Geom.Rectangle(align === 'center' ? (t.width - width) / 2 : -8, -2, width, t.height + 4);
        t.setInteractive({ hitArea: zona, hitAreaCallback: Phaser.Geom.Rectangle.Contains, useHandCursor: true });
        t.on('pointerover', () => this.enabled && this.select(i));
        t.on('pointerup', (p: Phaser.Input.Pointer) => {
          if (!this.enabled) return;
          this.select(i);
          if (item.onConfirm) {
            bus.emit('ui:confirm');
            item.onConfirm();
          } else {
            const meio = align === 'center' ? x : x + width / 2;
            if (p.worldX < meio) item.onLeft?.();
            else item.onRight?.();
            if (item.onLeft || item.onRight) bus.emit('ui:navigate');
          }
          this.refresh();
        });
      }
      this.texts.push(t);
    });
    this.cursor = chalkText(scene, 0, 0, '▸', { size, color: INK.dourado }).setOrigin(1, 0.5);
    this.index = Math.max(0, items.findIndex((it) => !it.inerte));
    this.bind();
    this.refresh();
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy());
  }

  setDepth(d: number): this {
    for (const t of this.texts) t.setDepth(d);
    this.cursor.setDepth(d);
    return this;
  }

  setVisible(v: boolean): this {
    for (const t of this.texts) t.setVisible(v);
    this.cursor.setVisible(v);
    return this;
  }

  select(i: number): void {
    if (this.items[i]?.inerte) return;
    if (this.index !== i) {
      this.index = i;
      this.opts.onSelect?.(i);
      bus.emit('ui:navigate');
    }
    this.refresh();
  }

  move(dir: -1 | 1): void {
    const n = this.items.length;
    for (let k = 1; k <= n; k++) {
      const i = (((this.index + dir * k) % n) + n) % n;
      if (!this.items[i]!.inerte) return this.select(i);
    }
  }

  refresh(): void {
    this.items.forEach((item, i) => {
      const t = this.texts[i]!;
      t.setText(item.label());
      t.setColor(item.inerte ? INK.apagado : i === this.index ? INK.dourado : INK.giz);
    });
    const sel = this.texts[this.index];
    if (sel) {
      const left = sel.x - sel.displayWidth * sel.originX;
      this.cursor.setPosition(left - 4, sel.y);
    }
  }

  private ativo(): boolean {
    return this.enabled && this.texts[0]?.visible !== false && this.scene.scene.isActive();
  }

  private bind(): void {
    const on = (ev: Parameters<typeof bus.on>[0], fn: () => void) => this.subs.add(bus.on(ev, () => this.ativo() && fn()));
    on('input:moveUp', () => this.move(-1));
    on('input:moveDown', () => this.move(1));
    const changeValue = (change: MenuItem['onLeft']) => {
      if (!change) return;
      change();
      bus.emit('ui:navigate');
      this.refresh();
    };
    on('input:moveLeft', () => changeValue(this.items[this.index]?.onLeft));
    on('input:moveRight', () => changeValue(this.items[this.index]?.onRight));
    on('input:confirm', () => {
      const it = this.items[this.index];
      if (it?.onConfirm) {
        bus.emit('ui:confirm');
        it.onConfirm();
      } else if (it?.onRight) {
        it.onRight();
        bus.emit('ui:navigate');
      }
      this.refresh();
    });
  }

  destroy(): void {
    this.subs.dispose();
  }
}
