import Phaser from 'phaser';
import { enterFromBoard } from '@/ui/boardTransition';
import { BALANCE } from '@/config/balance';
import { COLORS, ERAS, GAME_HEIGHT, GAME_WIDTH, RARIDADES, RARIDADE_INFO, SCENE_KEYS, TAG_INFO, type Era } from '@/config/constants';
import { Subscriptions } from '@/core/EventBus';
import type { PresentMotivo } from '@/core/events';
import { carteira } from '@/core/RunState';
import { hintContent } from '@/core/onboardingHints';
import { activeBinds, bus, save, session, type Session } from '@/core/services';
import { fillTemplate } from '@/core/textTemplate';
import { BUFFS, ENEMY_BUFFS, hero, LINES, moral } from '@/data/content';
import type { HeroId, MoralDef } from '@/data/types';
import type { BuiltOption, BuiltScene, Lineup, OpeningKind } from '@/systems/NarrationSystem';
import { quadBrakeDurationMs, sliceCrossingSpeed, spinWheel, type WheelResult } from '@/systems/RouletteSystem';
import { relogio } from '@/ui/clock';
import { drawKeycapHint } from '@/ui/keycapHint';
import { addStudentFigure } from '@/ui/studentFigure';
import { BuffCard, type BuffCardContent } from '@/ui/buffCard';
import { chalkBurstAtPointers, glowPointerSlices } from '@/ui/wheelGlow';
import { RouletteWheel } from '@/ui/rouletteWheel';
import { revealLayout, revealSchedule } from '@/core/cardReveal';
import { keysLabel } from '@/core/keyNames';
import { joinWithAnd, wonCardsLine } from '@/core/listLabel';
import { locateKeyword } from '@/core/keywordLine';
import { lineupChange, type LineupChange } from '@/systems/lineupPreview';
import type { ArtEra } from '@/ui/studentThumbnail';
import { writeInChalk, type ChalkWriting } from '@/ui/chalkWriter';
import { chalkText, INK } from '@/ui/text';

type Step = 'ERA' | 'NARRACAO' | 'ROLETA' | 'REVELACAO' | 'RECOMPOSICAO';

const STEP_GUARD_MS = 200;
const STUDENT_FEET_Y = 9;
const BUBBLE_GAP = 6;

/** GDD 5.5 — bolha de reação de cada aluno. */
const BOLHA: Record<HeroId, string> = { cida: '❤', kenji: '💡', livia: '👀', duda: '❗', bene: '🔧', rafa: '😂', tati: '😱', jonas: '💪' };

/** GDD 3.1 Q3, camada 3 — ícone de categoria da Moral rabiscado na lousa. */
const RABISCO: Record<MoralDef['icone'], string> = { espada: '⚔ espada', escudo: '🛡 escudo', coracao: '♥ coração', moeda: '¤ moeda', relogio: '◷ relógio' };
const ERA_OPTION_COLOR: Record<Era, number> = { PASSADO: 0xc98a3f, FUTURO: 0x1fb5c9 };
const PRESENT_LINES = LINES.presente;
const WHEEL_SPEED = 600; // graus/s enquanto gira livre
const AUTO_BRAKE_MS = 3500;
const BRAKE_EXTRA_TURN_DEG = 360;
const BRAKE_HINT = { x: GAME_WIDTH / 2 + 60, y: 182 };
const WHEEL_CENTER = { x: GAME_WIDTH / 2, y: 118 };
const WHEEL_RADIUS = 70;
const REVEAL_DELAY_MS = 900;
const CARD_TOP = 42;
const CARD_HEIGHT = 150;
const REVEAL_LINE_Y = 180;
const REVEAL_FOOTER_Y = 202;
const REVEAL_SIDE_MARGIN = 18;
const OPTION_TOP = 66;
const ERA_BAR_X = 18;
const ERA_TEXT_X = 26;
const OPTION_SPACING = 46;
const OPTION_BADGE_X = 26;
const OPTION_TEXT_X = 40;
const OPTION_RIGHT_PAD = 18;
const OPTION_MEDAL_SIZE = 18;
const OPTION_MEDAL_SCALE = 0.5;
const KEYWORD_UNDERLINE_LIFT = 1;
const KEYWORD_UNDERLINE_ALPHA = 0.9;
const ENTERING_LIFT = 4;
const LEAVING_ALPHA = 0.35;
const CARD_ATLAS = 'atlas:cartas_buff';
const PARTY_CORNER = { x: GAME_WIDTH - 30, y: 24 };
const VILLAIN_CORNER = { x: 30, y: 24 };
const CARD_STORE_STAGGER_MS = 70;
const REVEAL_GROUP_LABEL = { party: PRESENT_LINES.turmaGanhou, villain: PRESENT_LINES.vilaoGanhou } as const;
const REVEAL_GROUP_Y = CARD_TOP - 7;
const REVEAL_GROUP_LINE_Y = CARD_TOP - 5;
const REVEAL_GROUP_TICK = 3;
const CARD_GROUP_GAP = 22;
const CARD_MAX_SCALE = 0.88;
const REVEAL_MARGIN = 12;
const CARD_STORE_MS = 420;
const CARD_GAP = 6;
const CARD_MAX_WIDTH = 104;

/**
 * Presente (GDD 3.1 Q2, 9.6, 14.2): narração → roleta → revelação → recomposição.
 * Na Aula de Abertura do Cap. 1 há antes a escolha da era.
 */
export class ClassroomScene extends Phaser.Scene {
  private s!: Session;
  private motivo: PresentMotivo = 'voluntario';
  private fromBoard = false;
  private step: Step = 'NARRACAO';
  private stepAt = 0;
  private subs = new Subscriptions();
  private layer!: Phaser.GameObjects.Container;
  private turmaLayer!: Phaser.GameObjects.Container;

  private built?: BuiltScene;
  private chosen?: BuiltOption;
  private wheel?: WheelResult;
  private wheelGfx?: Phaser.GameObjects.Container;
  private wheelView?: RouletteWheel;
  private wheelAngle = 0;
  private spinning = false;
  private braking = false;
  private autoBrakeAt = 0;
  private brakeHint?: Phaser.GameObjects.Container;
  private revealCards: BuffCard[] = [];
  private revealDoneAt = 0;
  private revealFocus = -1;
  private revealVillains: boolean[] = [];
  private revealWonNames: string[] = [];
  private storingCards = false;

  constructor() {
    super(SCENE_KEYS.classroom);
  }

  init(data: { motivo?: PresentMotivo; fromBoard?: boolean }): void {
    this.motivo = data.motivo ?? 'voluntario';
    this.fromBoard = !!data.fromBoard;
    this.spinning = false;
    this.braking = false;
    this.built = this.chosen = this.wheel = undefined;
  }

  create(): void {
    this.s = session();
    const { run } = this.s;

    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x2a2420);
    this.add.rectangle(GAME_WIDTH / 2, 118, GAME_WIDTH - 16, 220, COLORS.lousa).setStrokeStyle(4, COLORS.lousaBorda);
    if (this.fromBoard) enterFromBoard(this);

    const titulo =
      this.motivo === 'abertura'
        ? `Cap. ${run.capitulo} · Aula de Abertura`
        : this.motivo === 'sinal'
          ? 'SALVO PELO SINAL!'
          : this.motivo === 'salaDeAula'
            ? `Cap. ${run.capitulo} · Sala de Aula (visita livre)`
            : `Cap. ${run.capitulo} · De volta à aula`;
    chalkText(this, 14, 10, titulo, { size: 9, color: this.motivo === 'sinal' ? INK.perigo : INK.dourado });
    chalkText(this, GAME_WIDTH - 14, 10, `◷ ${relogio(run.capitulo, run.camada)}   seed ${run.seed}`, { size: 7, color: INK.apagado }).setOrigin(1, 0);

    this.layer = this.add.container(0, 0);
    this.turmaLayer = this.add.container(0, 0);
    this.drawTurma();

    const when = (fn: () => void) => () => {
      if (this.scene.isActive() && performance.now() - this.stepAt >= STEP_GUARD_MS) fn();
    };
    this.subs.add(bus.on('input:option1', when(() => this.onOption(0))));
    this.subs.add(bus.on('input:option2', when(() => this.onOption(1))));
    this.subs.add(bus.on('input:option3', when(() => this.onOption(2))));
    this.subs.add(bus.on('input:moveLeft', when(() => this.moveRevealFocus(-1))));
    this.subs.add(bus.on('input:moveRight', when(() => this.moveRevealFocus(1))));
    this.subs.add(bus.on('input:brake', when(() => this.brake())));
    this.subs.add(bus.on('input:confirm', when(() => this.onConfirm())));
    this.subs.add(bus.on('onboarding:hint', ({ hint }) => hint === 'brake' && this.showBrakeHint()));
    this.subs.add(bus.on('onboarding:learned', ({ hint }) => hint === 'brake' && this.hideBrakeHint()));
    this.input.on('pointerdown', when(() => this.onConfirm()));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.subs.dispose());

    if (this.motivo === 'abertura' && run.era === null) this.showEra();
    else this.showNarration();
  }

  update(time: number, delta: number): void {
    if (!this.spinning || this.braking || !this.wheelGfx) return;
    this.turnWheel(this.wheelAngle + (WHEEL_SPEED * delta) / 1000, delta);
    if (time >= this.autoBrakeAt) this.brake();
  }

  private turnWheel(angle: number, deltaMs: number): void {
    const sliceCount = this.wheel?.fatias.length ?? 0;
    const tickSpeed = sliceCrossingSpeed({ fromAngle: this.wheelAngle, toAngle: angle, sliceCount, deltaMs, freeSpinSpeed: WHEEL_SPEED });
    this.wheelAngle = angle;
    this.wheelView?.setAngle(angle);
    if (tickSpeed === null) return;
    this.wheelView?.advanceLights();
    bus.emit('roulette:tick', { speed: tickSpeed });
  }

  // ---------------------------------------------------------------- etapas

  private setStep(step: Step): void {
    this.step = step;
    this.stepAt = performance.now();
    this.hideBrakeHint();
    this.revealCards = [];
    this.revealDoneAt = 0;
    this.revealFocus = -1;
    this.storingCards = false;
    this.layer.removeAll(true);
  }

  private showEra(): void {
    this.setStep('ERA');
    this.say(PRESENT_LINES.boasVindas);
    ERAS.forEach((era, i) => {
      this.eraButton(70 + i * 44, `${i + 1}) ${PRESENT_LINES.eras[era]}`, ERA_OPTION_COLOR[era], () => this.chooseEra(era));
    });
  }

  private chooseEra(era: Era): void {
    const { run } = this.s;
    run.era = era;
    run.eraInicial = era;
    bus.emit('ui:confirm');
    bus.emit('era:changed', { era });
    this.drawTurma();
    this.showNarration();
  }

  private showNarration(): void {
    this.setStep('NARRACAO');
    const max = this.motivo === 'sinal' ? 2 : 3; // GDD 3.2.5: Salvo pelo Sinal tem só 2 opções
    this.built = this.s.narration.build(this.s.run, this.s.rng.stream('narracao'), max, this.openingKind());
    this.say(this.built.abertura);

    this.built.opcoes.forEach((o, i) => {
      const change = lineupChange(this.s.run, o.lineup, this.motivo === 'sinal');
      this.optionButton(i, OPTION_TOP + i * OPTION_SPACING, o, () => this.chooseOption(i), () => this.drawTurma(this.reacoes(o), change));
    });
  }

  private chooseOption(i: number): void {
    if (!this.built) return;
    const opcao = this.built.opcoes[i];
    if (!opcao) return;
    this.chosen = opcao;
    this.drawTurma(); // tira as bolhas de reação do hover
    this.s.narration.aplicarEscolha(this.s.run, this.built.id, opcao);
    bus.emit('narration:optionChosen', { index: i, moral: opcao.moral });
    this.s.time.advancePresent();
    this.showRoulette();
  }

  private showRoulette(): void {
    if (!this.chosen) return;
    this.setStep('ROLETA');
    const paradoxo = this.s.buffs.stacks('B25') > 0 ? 1 : 0;
    this.wheel = spinWheel({
      tagFoco: this.chosen.tag,
      exagero: this.chosen.exagero,
      rnd: this.s.rng.stream('roleta'),
      buffs: BUFFS,
      enemyBuffs: ENEMY_BUFFS,
      pilhas: this.s.run.buffs,
      ponteirosJogador: 3 + paradoxo,
      ponteirosVilao: 1 + paradoxo,
    });
    this.drawWheel(this.wheel, WHEEL_CENTER.x, WHEEL_CENTER.y, WHEEL_RADIUS);
    const m = moral(this.chosen.moral);
    if (m) this.layer.add(chalkText(this, 18, 30, `Rabisco na lousa:\n${RABISCO[m.icone]}`, { size: 8, color: INK.apagado }));
    this.layer.add(
      chalkText(this, GAME_WIDTH / 2, 212, PRESENT_LINES.freioRoleta, { size: 8, align: 'center' }).setOrigin(0.5),
    );
    this.spinning = true;
    this.braking = false;
    this.autoBrakeAt = this.time.now + AUTO_BRAKE_MS;
    bus.emit('roulette:spinStart');
  }

  private showBrakeHint(): void {
    if (!this.scene.isActive()) return;
    this.hideBrakeHint();
    this.brakeHint = drawKeycapHint(this, BRAKE_HINT.x, BRAKE_HINT.y, hintContent('brake', activeBinds()), save.data.opcoes.reduzirFlashes);
    this.layer.add(this.brakeHint);
  }

  private hideBrakeHint(): void {
    if (!this.brakeHint) return;
    this.tweens.killTweensOf(this.brakeHint.list);
    this.brakeHint.destroy();
    this.brakeHint = undefined;
  }

  private brake(): void {
    if (this.step !== 'ROLETA' || !this.spinning || this.braking || !this.wheel || !this.wheelGfx) return;
    this.braking = true;
    bus.emit('roulette:brake');
    this.hideBrakeHint();
    const fatia = 360 / this.wheel.fatias.length;
    const alvo = -(this.wheel.offset * fatia + fatia / 2); // centro da fatia `offset` sob o ponteiro do topo
    const falta = (((alvo - this.wheelAngle) % 360) + 360) % 360;
    const proxy = { a: this.wheelAngle };
    const brakeDistance = falta + BRAKE_EXTRA_TURN_DEG;
    this.tweens.add({
      targets: proxy,
      a: this.wheelAngle + brakeDistance,
      duration: quadBrakeDurationMs(brakeDistance, WHEEL_SPEED),
      ease: 'Quad.easeOut',
      onUpdate: () => this.turnWheel(proxy.a, this.game.loop.delta),
      onComplete: () => {
        this.spinning = false;
        bus.emit('roulette:stopped');
        this.celebrateStop();
        this.s.time.advancePresent();
        this.time.delayedCall(REVEAL_DELAY_MS, () => this.showReveal());
      },
    });
  }

  private showReveal(): void {
    const w = this.wheel;
    if (!w) return;
    this.setStep('REVELACAO');

    const cartas: BuffCardContent[] = [
      ...w.buffsJogador.map((b): BuffCardContent =>
        b
          ? { title: b.nome, subtitle: `${RARIDADE_INFO[b.raridade].nome} · ${TAG_INFO[b.tag].nome}`, body: b.descricao, frame: b.raridade, tag: b.tag, illustrations: [`ilustra_${b.id}`, `ilustra_tag_${b.tag}`], glowColor: RARIDADE_INFO[b.raridade].cor }
          : { title: `+${BALANCE.roleta.notasSemBuffDisponivel} Notas`, subtitle: 'nenhum buff disponível', body: '', frame: 'comum', illustrations: [], glowColor: RARIDADE_INFO.comum.cor },
      ),
      ...w.vilao.map((v): BuffCardContent => ({
        title: `Vilão: ${v.buff.nome}`,
        subtitle: RARIDADE_INFO[v.raridade].nome,
        body: fillTemplate(v.buff.descricao, { v: v.buff.valores[RARIDADES.indexOf(v.raridade)] }),
        frame: 'vilao',
        tag: v.buff.tag,
        illustrations: [`ilustra_tag_${v.buff.tag}`],
        glowColor: COLORS.perigo,
      })),
    ];
    const cw = CARD_MAX_WIDTH;
    const villainFlags = cartas.map((c) => c.frame === 'vilao');
    const { scale, xs } = revealLayout(villainFlags, { cardWidth: cw, gap: CARD_GAP, groupGap: CARD_GROUP_GAP, availableWidth: GAME_WIDTH - REVEAL_MARGIN * 2, maxScale: CARD_MAX_SCALE });
    const cardY = CARD_TOP - (CARD_HEIGHT * (1 - scale)) / 2;
    const schedule = revealSchedule(cartas.map((c) => c.frame === 'vilao'));
    const calm = save.data.opcoes.reduzirFlashes;
    this.revealCards = cartas.map((c, i) => {
      const card = new BuffCard(this, this.layer, REVEAL_MARGIN + xs[i], cardY, cw, CARD_HEIGHT, c, scale, (focused) =>
        this.focusRevealCard(focused ? i : -1),
      );
      card.deal(schedule.cards[i].dealAt);
      card.flip(schedule.cards[i].flipAt, calm, () => bus.emit('roulette:cardFlipped', { vilao: c.frame === 'vilao' }));
      return card;
    });
    this.drawRevealGroups(villainFlags, xs.map((x) => REVEAL_MARGIN + x), cw * scale);
    this.revealVillains = cartas.map((c) => c.frame === 'vilao');
    this.revealWonNames = cartas.filter((c) => c.frame !== 'vilao').map((c) => c.title);
    this.revealDoneAt = this.time.now + schedule.doneAt;
    this.time.delayedCall(schedule.doneAt, () => this.showRevealLine());
  }

  private drawRevealGroups(villainFlags: readonly boolean[], lefts: readonly number[], cardWidth: number): void {
    const groups = [
      { villain: false, label: REVEAL_GROUP_LABEL.party, color: INK.dourado, line: COLORS.dourado },
      { villain: true, label: REVEAL_GROUP_LABEL.villain, color: INK.perigo, line: COLORS.perigo },
    ];
    for (const group of groups) {
      const indices = villainFlags.flatMap((flag, i) => (flag === group.villain ? [i] : []));
      if (indices.length === 0) continue;
      const left = lefts[Math.min(...indices)];
      const right = lefts[Math.max(...indices)] + cardWidth;
      const label = chalkText(this, (left + right) / 2, REVEAL_GROUP_Y, group.label, { size: 10, color: group.color, align: 'center' }).setOrigin(0.5, 1);
      const bracket = this.add.graphics().lineStyle(1, group.line, 1);
      bracket.lineBetween(left, REVEAL_GROUP_LINE_Y, right, REVEAL_GROUP_LINE_Y);
      bracket.lineBetween(left, REVEAL_GROUP_LINE_Y, left, REVEAL_GROUP_LINE_Y + REVEAL_GROUP_TICK);
      bracket.lineBetween(right, REVEAL_GROUP_LINE_Y, right, REVEAL_GROUP_LINE_Y + REVEAL_GROUP_TICK);
      this.layer.add([bracket, label]);
    }
  }

  private storeRevealCards(): void {
    this.storingCards = true;
    this.revealCards.forEach((card, i) => {
      const target = this.revealVillains[i] ? VILLAIN_CORNER : PARTY_CORNER;
      card.flyTo(target.x, target.y, i * CARD_STORE_STAGGER_MS);
    });
    const total = Math.max(0, this.revealCards.length - 1) * CARD_STORE_STAGGER_MS + CARD_STORE_MS;
    this.time.delayedCall(total, () => this.showRecompose());
  }

  private skipReveal(): void {
    this.revealCards.forEach((card) => card.revealNow());
    this.showRevealLine();
  }

  private showRevealLine(): void {
    if (this.step !== 'REVELACAO' || this.revealDoneAt === 0) return;
    this.revealDoneAt = 0;
    const won = wonCardsLine(this.revealWonNames, PRESENT_LINES.cartasGanhas);
    const speech = this.say(`${won} ${PRESENT_LINES.revelacao}`.trim(), REVEAL_LINE_Y);
    this.time.delayedCall(speech.durationMs, () => {
      if (!speech.text.active) return;
      this.layer.add(chalkText(this, REVEAL_SIDE_MARGIN, REVEAL_FOOTER_Y, PRESENT_LINES.reacaoRevelacao, { size: 8, color: INK.apagado }));
    });
    const binds = activeBinds();
    const keys = `${keysLabel(binds.moveLeft, '/')} ${keysLabel(binds.moveRight, '/')}`;
    const hint = fillTemplate(PRESENT_LINES.guardarCartas, { teclas: keys });
    this.layer.add(chalkText(this, GAME_WIDTH - REVEAL_SIDE_MARGIN, REVEAL_FOOTER_Y, hint, { size: 8, color: INK.apagado, align: 'right' }).setOrigin(1, 0));
  }

  private moveRevealFocus(direction: -1 | 1): void {
    const count = this.revealCards.length;
    if (this.step !== 'REVELACAO' || this.revealDoneAt > 0 || count === 0) return;
    const start = this.revealFocus < 0 ? (direction > 0 ? -1 : count) : this.revealFocus;
    this.focusRevealCard((start + direction + count) % count);
    bus.emit('ui:navigate');
  }

  private focusRevealCard(index: number): void {
    this.revealFocus = index;
    this.revealCards.forEach((card, i) => card.setFocused(i === index));
  }

  private celebrateStop(): void {
    const w = this.wheel;
    if (!w || !this.wheelGfx) return;
    const calm = save.data.opcoes.reduzirFlashes;
    glowPointerSlices(this, this.wheelGfx, w, WHEEL_RADIUS, calm);
    this.wheelView?.celebrate(calm);
    if (!calm) chalkBurstAtPointers(this, this.layer, w, WHEEL_CENTER.x, WHEEL_CENTER.y, WHEEL_RADIUS);
  }

  private applyRewards(): void {
    const w = this.wheel;
    if (!w) return;
    this.s.buffs.grantMany(w.buffsJogador.filter((b) => b !== null).map((b) => b.id));
    this.s.run.notas += w.notasExtras;
    for (const v of w.vilao) this.s.buffs.grantEnemy(v.buff.id, v.raridade);
    this.s.time.advancePresent();
    this.storeRevealCards();
  }

  private showRecompose(): void {
    if (!this.chosen) return;
    this.setStep('RECOMPOSICAO');
    this.say(this.applyLineup(this.chosen.lineup));
    this.drawTurma();
    this.hint('Enter / clique — voltar para a história');
  }

  private openingKind(): OpeningKind | null {
    if (this.motivo !== 'abertura') return null;
    return this.s.run.capitulo === 1 ? 'runStart' : 'chapterStart';
  }

  private applyLineup(lineup: Lineup): string {
    const { run, party } = this.s;
    if (lineup.kind === 'keep') return this.keepPartyLine(joinNames(run.party));
    if (lineup.kind === 'team') {
      party.replaceParty(lineup.team);
      return fillTemplate(PRESENT_LINES.equipeNova, { nomes: joinNames(lineup.team) });
    }
    if (this.motivo === 'sinal') {
      party.emergencyRecompose(lineup.pair);
      return PRESENT_LINES.salvoPeloSinal;
    }
    const r = party.recompose(lineup.pair);
    const [a, b] = r.entram.map((id) => hero(id).nome);
    const [x, y] = r.saem.map((id) => hero(id).nome);
    return fillTemplate(PRESENT_LINES.dupla, { a, b, x, y });
  }

  private keepPartyLine(names: string): string {
    const line = this.s.run.capitulo === 1 ? PRESENT_LINES.voluntarios : PRESENT_LINES.mesmaTurma;
    return fillTemplate(line, { nomes: names });
  }

  private finish(): void {
    if (!this.s.time.send('presenteConcluido')) return;
    if (this.motivo === 'abertura') {
      this.scene.start(SCENE_KEYS.world);
    } else {
      this.scene.resume(SCENE_KEYS.world);
      this.scene.stop();
    }
  }

  // ---------------------------------------------------------------- input

  private onOption(i: number): void {
    if (this.step === 'ERA') this.chooseEra(i === 0 ? 'PASSADO' : 'FUTURO');
    else if (this.step === 'NARRACAO') this.chooseOption(i);
  }

  private onConfirm(): void {
    if (this.step === 'ROLETA') this.brake();
    else if (this.step === 'REVELACAO' && this.revealDoneAt > 0) this.skipReveal();
    else if (this.step === 'REVELACAO' && !this.storingCards) this.applyRewards();
    else if (this.step === 'RECOMPOSICAO') this.finish();
  }

  // ---------------------------------------------------------------- desenho

  private say(texto: string, y = 30): ChalkWriting {
    const writing = writeInChalk(this, 18, y, `Professor: "${texto}"`, { size: 8, wrap: GAME_WIDTH - 36 });
    this.layer.add(writing.text);
    return writing;
  }

  private hint(texto: string): void {
    this.layer.add(chalkText(this, GAME_WIDTH / 2, 212, texto, { size: 8, color: INK.apagado, align: 'center' }).setOrigin(0.5));
  }

  private optionButton(i: number, y: number, o: BuiltOption, onPick: () => void, onHover?: () => void): void {
    const t = chalkText(this, OPTION_TEXT_X, y, `${i + 1}) ${o.texto}`, { size: 8, wrap: GAME_WIDTH - OPTION_TEXT_X - OPTION_RIGHT_PAD });
    this.pickableLine(t, y, [...this.optionBadge(o, y + t.height / 2), ...this.keywordMarks(t, o)], onPick, onHover);
  }

  private eraButton(y: number, texto: string, cor: number, onPick: () => void): void {
    const t = chalkText(this, ERA_TEXT_X, y, texto, { size: 8, wrap: GAME_WIDTH - 50 });
    this.pickableLine(t, y, [this.add.rectangle(ERA_BAR_X, y, 3, 34, cor).setOrigin(0)], onPick);
  }

  private pickableLine(t: Phaser.GameObjects.Text, y: number, marks: Phaser.GameObjects.GameObject[], onPick: () => void, onHover?: () => void): void {
    const hit = this.add.rectangle(16, y - 2, GAME_WIDTH - 32, 40, 0xffffff, 0).setOrigin(0).setInteractive({ useHandCursor: true });
    hit.on('pointerover', () => {
      t.setColor(INK.dourado);
      bus.emit('ui:navigate');
      onHover?.();
    });
    hit.on('pointerout', () => {
      t.setColor(INK.giz);
      if (onHover) this.drawTurma();
    });
    hit.on('pointerdown', () => {
      if (performance.now() - this.stepAt >= STEP_GUARD_MS) onPick();
    });
    this.layer.add([...marks, t, hit]);
  }

  private optionBadge(o: BuiltOption, centerY: number): Phaser.GameObjects.GameObject[] {
    const half = OPTION_MEDAL_SIZE / 2;
    const medal = `medalha_${o.tag}`;
    const hasMedal = this.textures.exists(CARD_ATLAS) && this.textures.get(CARD_ATLAS).has(medal);
    const badge = hasMedal
      ? this.add.image(OPTION_BADGE_X, centerY, CARD_ATLAS, medal).setScale(OPTION_MEDAL_SCALE)
      : this.add.rectangle(OPTION_BADGE_X, centerY, 3, OPTION_MEDAL_SIZE, TAG_INFO[o.tag].cor);
    const dots = '●'.repeat(o.exagero) + '○'.repeat(2 - o.exagero);
    const exaggeration = chalkText(this, OPTION_BADGE_X, centerY + half, dots, { size: 8, color: INK.giz, align: 'center' }).setOrigin(0.5, 0);
    if (!save.data.diario.morais.includes(o.moral)) return [badge, exaggeration];
    const seen = chalkText(this, OPTION_BADGE_X + half, centerY - half, '✓', { size: 7, color: INK.dourado }).setOrigin(0.5);
    return [badge, exaggeration, seen];
  }

  private keywordMarks(text: Phaser.GameObjects.Text, o: BuiltOption): Phaser.GameObjects.GameObject[] {
    if (!o.pista) return [];
    const lines = text.getWrappedText();
    const spot = locateKeyword(lines, o.pista);
    if (!spot) return [];
    const probe = chalkText(this, 0, 0, spot.before, { size: 8 });
    const left = text.x + probe.width;
    const width = probe.setText(o.pista).width;
    probe.destroy();
    const lineHeight = text.height / lines.length;
    const underlineY = text.y + (spot.line + 1) * lineHeight - KEYWORD_UNDERLINE_LIFT;
    return [this.add.graphics().lineStyle(1, COLORS.giz, KEYWORD_UNDERLINE_ALPHA).lineBetween(left, underlineY, left + width, underlineY)];
  }

  private drawWheel(w: WheelResult, cx: number, cy: number, r: number): void {
    this.wheelAngle = 0;
    this.wheelView = new RouletteWheel(this, this.layer, w, cx, cy, r);
    this.wheelGfx = this.wheelView.rotor;
  }

  /** Faixa inferior: quem está "na lousa" (party) e quem está na carteira. */
  /** GDD 3.1 Q3, camada 2: quem ama a tag da opção reage; Rafa ri com Exagero ≥ 2; a dupla chamada olha. */
  private reacoes(o: BuiltOption): Map<HeroId, string> {
    const r = new Map<HeroId, string>();
    for (const id of this.s.run.turma) if (hero(id).tagFavorita === o.tag) r.set(id, BOLHA[id]);
    if (o.exagero >= 2) r.set('rafa', BOLHA.rafa);
    for (const id of called(o.lineup)) if (!r.has(id)) r.set(id, '?');
    return r;
  }

  private figureEra(): ArtEra {
    return this.s.run.era === 'FUTURO' ? 'futuro' : 'passado';
  }

  private drawTurma(reacoes?: Map<HeroId, string>, change?: LineupChange): void {
    this.turmaLayer.removeAll(true);
    const { run } = this.s;
    const y = 236;
    this.turmaLayer.add(chalkText(this, 10, y - 4, 'Na lousa:', { size: 7, color: INK.apagado }));
    run.party.forEach((id, i) => this.turmaLayer.add(this.aluno(id, 62 + i * 46, y, true, reacoes?.get(id), change)));
    this.turmaLayer.add(chalkText(this, 250, y - 4, 'Na carteira:', { size: 7, color: INK.apagado }));
    carteira(run).forEach((id, i) => this.turmaLayer.add(this.aluno(id, 312 + i * 42, y, false, reacoes?.get(id), change)));
  }

  private aluno(id: HeroId, x: number, y: number, naLousa: boolean, bolha?: string, change?: LineupChange): Phaser.GameObjects.Container {
    const entering = change?.entering.includes(id) ?? false;
    const leaving = change?.leaving.includes(id) ?? false;
    const figure = addStudentFigure(this, id, this.figureEra(), this.s.run.heroes[id].hp > 0, STUDENT_FEET_Y);
    const label = chalkText(this, 0, 10, hero(id).nome.replace('Dona ', '').replace('Seu ', ''), {
      size: 7,
      color: entering ? INK.dourado : naLousa ? INK.giz : INK.apagado,
      align: 'center',
    }).setOrigin(0.5, 0);
    const partes: Phaser.GameObjects.GameObject[] = [figure.view, label];
    const bubbleY = STUDENT_FEET_Y - figure.height - BUBBLE_GAP;
    if (bolha) partes.push(chalkText(this, 0, bubbleY, bolha, { size: 9, align: 'center' }).setOrigin(0.5));
    return this.add.container(x, entering ? y - ENTERING_LIFT : y, partes).setAlpha(leaving ? LEAVING_ALPHA : 1);
  }
}

function called(lineup: Lineup): HeroId[] {
  if (lineup.kind === 'pair') return lineup.pair;
  if (lineup.kind === 'team') return lineup.team;
  return [];
}

function joinNames(ids: readonly HeroId[]): string {
  return joinWithAnd(ids.map((id) => hero(id).nome));
}
