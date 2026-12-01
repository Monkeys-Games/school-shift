import Phaser from 'phaser';
import { BALANCE } from '@/config/balance';
import { COLORS, GAME_WIDTH, RARIDADES, RARIDADE_INFO, TAG_INFO } from '@/config/constants';
import { revealLayout, revealSchedule } from '@/core/cardReveal';
import { keysLabel } from '@/core/keyNames';
import { wonCardsLine } from '@/core/listLabel';
import { activeBinds, bus, save } from '@/core/services';
import { tr } from '@/core/i18n';
import { fillTemplate } from '@/core/textTemplate';
import { LINES } from '@/data/content';
import type { WheelResult } from '@/systems/RouletteSystem';
import { BuffCard, type BuffCardContent } from '@/ui/buffCard';
import type { ChalkWriting } from '@/ui/chalkWriter';
import { chalkText, INK } from '@/ui/text';

const PRESENT_LINES = LINES.presente;
const CARD_TOP = 42;
const CARD_HEIGHT = 150;
const CARD_MAX_WIDTH = 104;
const CARD_GAP = 6;
const CARD_GROUP_GAP = 22;
const CARD_MAX_SCALE = 0.88;
const REVEAL_MARGIN = 12;
const REVEAL_LINE_Y = 180;
const REVEAL_FOOTER_Y = 202;
const REVEAL_SIDE_MARGIN = 18;
const GROUP_LABEL_Y = CARD_TOP - 7;
const GROUP_LINE_Y = CARD_TOP - 5;
const GROUP_TICK = 3;
const PARTY_CORNER = { x: GAME_WIDTH - 30, y: 24 } as const;
const VILLAIN_CORNER = { x: 30, y: 24 } as const;
const STORE_STAGGER_MS = 70;
const STORE_MS = 420;

export type SayLine = (text: string, y: number) => ChalkWriting;

function revealContents(w: WheelResult): BuffCardContent[] {
  return [
    ...w.buffsJogador.map((b): BuffCardContent =>
      b
        ? { title: b.nome, subtitle: `${tr(RARIDADE_INFO[b.raridade].nome)} · ${tr(TAG_INFO[b.tag].nome)}`, body: b.descricao, frame: b.raridade, tag: b.tag, illustrations: [`ilustra_${b.id}`, `ilustra_tag_${b.tag}`], glowColor: RARIDADE_INFO[b.raridade].cor }
        : { title: fillTemplate(tr('+{notas} Notas'), { notas: BALANCE.roleta.notasSemBuffDisponivel }), subtitle: tr('nenhum buff disponível'), body: '', frame: 'comum', illustrations: [], glowColor: RARIDADE_INFO.comum.cor },
    ),
    ...w.vilao.map((v): BuffCardContent => ({
      title: fillTemplate(tr('Vilão: {nome}'), { nome: v.buff.nome }),
      subtitle: tr(RARIDADE_INFO[v.raridade].nome),
      body: fillTemplate(v.buff.descricao, { v: v.buff.valores[RARIDADES.indexOf(v.raridade)] }),
      frame: 'vilao',
      tag: v.buff.tag,
      illustrations: [`ilustra_tag_${v.buff.tag}`],
      glowColor: COLORS.perigo,
    })),
  ];
}

export class CardRevealStage {
  private readonly cards: BuffCard[];
  private readonly villains: boolean[];
  private readonly wonNames: string[];
  private flipping = true;
  private storing = false;
  private disposed = false;
  private focus = -1;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly layer: Phaser.GameObjects.Container,
    wheel: WheelResult,
    private readonly say: SayLine,
  ) {
    const contents = revealContents(wheel);
    this.villains = contents.map((c) => c.frame === 'vilao');
    this.wonNames = contents.filter((c) => c.frame !== 'vilao').map((c) => c.title);
    const { scale, xs } = revealLayout(this.villains, {
      cardWidth: CARD_MAX_WIDTH,
      gap: CARD_GAP,
      groupGap: CARD_GROUP_GAP,
      availableWidth: GAME_WIDTH - REVEAL_MARGIN * 2,
      maxScale: CARD_MAX_SCALE,
    });
    const lefts = xs.map((x) => REVEAL_MARGIN + x);
    const cardY = CARD_TOP - (CARD_HEIGHT * (1 - scale)) / 2;
    const schedule = revealSchedule(this.villains);
    const calm = save.data.opcoes.reduzirFlashes;
    this.cards = contents.map((content, i) => {
      const card = new BuffCard(scene, layer, lefts[i], cardY, CARD_MAX_WIDTH, CARD_HEIGHT, content, scale, (focused) => this.pointerFocus(focused ? i : -1));
      card.deal(schedule.cards[i].dealAt);
      card.flip(schedule.cards[i].flipAt, calm, () => bus.emit('roulette:cardFlipped', { vilao: this.villains[i] }));
      return card;
    });
    this.drawGroups(lefts, CARD_MAX_WIDTH * scale);
    scene.time.delayedCall(schedule.doneAt, () => this.finishFlipping());
  }

  get animating(): boolean {
    return this.flipping;
  }

  get stored(): boolean {
    return this.storing;
  }

  skip(): void {
    if (!this.flipping) return;
    this.cards.forEach((card) => card.revealNow());
    this.finishFlipping();
  }

  moveFocus(direction: -1 | 1): void {
    const count = this.cards.length;
    if (this.flipping || this.storing || count === 0) return;
    const start = this.focus < 0 ? (direction > 0 ? -1 : count) : this.focus;
    this.applyFocus((start + direction + count) % count);
    bus.emit('ui:navigate');
  }

  store(onStored: () => void): void {
    if (this.storing) return;
    this.storing = true;
    this.cards.forEach((card, i) => {
      const corner = this.villains[i] ? VILLAIN_CORNER : PARTY_CORNER;
      card.flyTo(corner.x, corner.y, i * STORE_STAGGER_MS);
    });
    const total = Math.max(0, this.cards.length - 1) * STORE_STAGGER_MS + STORE_MS;
    this.scene.time.delayedCall(total, () => {
      if (!this.disposed) onStored();
    });
  }

  dispose(): void {
    this.disposed = true;
  }

  private pointerFocus(index: number): void {
    if (this.disposed || this.storing) return;
    this.applyFocus(index);
  }

  private applyFocus(index: number): void {
    this.focus = index;
    this.cards.forEach((card, i) => card.setFocused(i === index));
  }

  private finishFlipping(): void {
    if (this.disposed || !this.flipping) return;
    this.flipping = false;
    this.showLine();
  }

  private showLine(): void {
    const won = wonCardsLine(this.wonNames, PRESENT_LINES.cartasGanhas);
    const speech = this.say(`${won} ${PRESENT_LINES.revelacao}`.trim(), REVEAL_LINE_Y);
    this.scene.time.delayedCall(speech.durationMs, () => {
      if (!speech.text.active) return;
      this.layer.add(chalkText(this.scene, REVEAL_SIDE_MARGIN, REVEAL_FOOTER_Y, PRESENT_LINES.reacaoRevelacao, { size: 8, color: INK.apagado }));
    });
    const binds = activeBinds();
    const keys = `${keysLabel(binds.moveLeft, '/')} ${keysLabel(binds.moveRight, '/')}`;
    const hint = fillTemplate(PRESENT_LINES.guardarCartas, { teclas: keys });
    this.layer.add(chalkText(this.scene, GAME_WIDTH - REVEAL_SIDE_MARGIN, REVEAL_FOOTER_Y, hint, { size: 8, color: INK.apagado, align: 'right' }).setOrigin(1, 0));
  }

  private drawGroups(lefts: readonly number[], cardWidth: number): void {
    const groups = [
      { villain: false, label: PRESENT_LINES.turmaGanhou, color: INK.dourado, line: COLORS.dourado },
      { villain: true, label: PRESENT_LINES.vilaoGanhou, color: INK.perigo, line: COLORS.perigo },
    ];
    for (const group of groups) {
      const indices = this.villains.flatMap((flag, i) => (flag === group.villain ? [i] : []));
      if (indices.length === 0) continue;
      const left = lefts[Math.min(...indices)];
      const right = lefts[Math.max(...indices)] + cardWidth;
      const label = chalkText(this.scene, (left + right) / 2, GROUP_LABEL_Y, group.label, { size: 10, color: group.color, align: 'center' }).setOrigin(0.5, 1);
      const bracket = this.scene.add.graphics().lineStyle(1, group.line, 1);
      bracket.lineBetween(left, GROUP_LINE_Y, right, GROUP_LINE_Y);
      bracket.lineBetween(left, GROUP_LINE_Y, left, GROUP_LINE_Y + GROUP_TICK);
      bracket.lineBetween(right, GROUP_LINE_Y, right, GROUP_LINE_Y + GROUP_TICK);
      this.layer.add([bracket, label]);
    }
  }
}
