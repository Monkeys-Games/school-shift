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
import { writeInChalk, type ChalkWriting } from '@/ui/chalkWriter';
import { chalkText, INK } from '@/ui/text';

type Step = 'ERA' | 'NARRACAO' | 'ROLETA' | 'REVELACAO' | 'RECOMPOSICAO';

const STEP_GUARD_MS = 200;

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
  private wheelAngle = 0;
  private spinning = false;
  private braking = false;
  private autoBrakeAt = 0;
  private brakeHint?: Phaser.GameObjects.Container;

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
    this.wheelGfx?.setAngle(angle);
    if (tickSpeed !== null) bus.emit('roulette:tick', { speed: tickSpeed });
  }

  // ---------------------------------------------------------------- etapas

  private setStep(step: Step): void {
    this.step = step;
    this.stepAt = performance.now();
    this.hideBrakeHint();
    this.layer.removeAll(true);
  }

  private showEra(): void {
    this.setStep('ERA');
    this.say(PRESENT_LINES.boasVindas);
    ERAS.forEach((era, i) => {
      this.optionButton(i, 70 + i * 44, `${i + 1}) ${PRESENT_LINES.eras[era]}`, ERA_OPTION_COLOR[era], () => this.chooseEra(era));
    });
  }

  private chooseEra(era: Era): void {
    const { run } = this.s;
    run.era = era;
    run.eraInicial = era;
    bus.emit('ui:confirm');
    bus.emit('era:changed', { era });
    this.showNarration();
  }

  private showNarration(): void {
    this.setStep('NARRACAO');
    const max = this.motivo === 'sinal' ? 2 : 3; // GDD 3.2.5: Salvo pelo Sinal tem só 2 opções
    this.built = this.s.narration.build(this.s.run, this.s.rng.stream('narracao'), max, this.openingKind());
    this.say(this.built.abertura);

    this.built.opcoes.forEach((o, i) => {
      const exagero = '●'.repeat(o.exagero) + '○'.repeat(2 - o.exagero);
      // Camadas 1 e 6: a pista sublinhada a giz; ✓ se a Moral já foi descoberta em alguma run.
      const visto = save.data.diario.morais.includes(o.moral) ? ' ✓' : '';
      const pista = o.pista ? ` · ✎ "${o.pista}"${visto}` : '';
      const linha = `${i + 1}) ${o.texto}\n   ${TAG_INFO[o.tag].nome} · Exagero ${exagero} · ${this.lineupLabel(o.lineup)}${pista}`;
      this.optionButton(i, 66 + i * 46, linha, TAG_INFO[o.tag].cor, () => this.chooseOption(i), () => this.drawTurma(this.reacoes(o)));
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
    this.drawWheel(this.wheel, GAME_WIDTH / 2, 118, 70);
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
        this.s.time.advancePresent();
        this.time.delayedCall(350, () => this.showReveal());
      },
    });
  }

  private showReveal(): void {
    const w = this.wheel;
    if (!w) return;
    this.setStep('REVELACAO');

    const cartas = [
      ...w.buffsJogador.map((b) =>
        b
          ? { titulo: b.nome, sub: `${RARIDADE_INFO[b.raridade].nome} · ${TAG_INFO[b.tag].nome}`, corpo: b.descricao, cor: RARIDADE_INFO[b.raridade].cor, vilao: false }
          : { titulo: `+${BALANCE.roleta.notasSemBuffDisponivel} Notas`, sub: 'nenhum buff disponível', corpo: '', cor: RARIDADE_INFO.comum.cor, vilao: false },
      ),
      ...w.vilao.map((v) => ({
        titulo: `Vilão: ${v.buff.nome}`,
        sub: RARIDADE_INFO[v.raridade].nome,
        corpo: fillTemplate(v.buff.descricao, { v: v.buff.valores[RARIDADES.indexOf(v.raridade)] }),
        cor: COLORS.perigo,
        vilao: true,
      })),
    ];
    const n = cartas.length;
    const cw = Math.min(104, (GAME_WIDTH - 24) / n - 6);
    const x0 = GAME_WIDTH / 2 - (n * (cw + 6) - 6) / 2;
    cartas.forEach((c, i) => {
      const x = x0 + i * (cw + 6);
      const card = this.add.rectangle(x, 40, cw, 120, c.vilao ? 0x3a1414 : 0x16241d).setOrigin(0).setStrokeStyle(2, c.cor);
      this.layer.add([
        card,
        chalkText(this, x + 5, 46, c.titulo, { size: 8, wrap: cw - 10, color: c.vilao ? INK.perigo : INK.giz }),
        chalkText(this, x + 5, 74, c.sub, { size: 7, wrap: cw - 10, color: INK.apagado }),
        chalkText(this, x + 5, 92, c.corpo, { size: 7, wrap: cw - 10 }),
      ]);
    });
    const speech = this.say(PRESENT_LINES.revelacao, 172);
    this.time.delayedCall(speech.durationMs, () => {
      if (!speech.text.active) return;
      this.layer.add(chalkText(this, 18, 186, PRESENT_LINES.reacaoRevelacao, { size: 8, color: INK.apagado }));
    });
    this.hint('Enter / clique — continuar');
  }

  private applyRewards(): void {
    const w = this.wheel;
    if (!w) return;
    this.s.buffs.grantMany(w.buffsJogador.filter((b) => b !== null).map((b) => b.id));
    this.s.run.notas += w.notasExtras;
    for (const v of w.vilao) this.s.buffs.grantEnemy(v.buff.id, v.raridade);
    this.s.time.advancePresent();
    this.showRecompose();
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

  private lineupLabel(lineup: Lineup): string {
    if (lineup.kind === 'pair') return `entram ${joinNames(lineup.pair)}`;
    if (lineup.kind === 'team') return `equipe: ${joinNames(lineup.team)}`;
    const names = joinNames(this.s.run.party);
    return this.s.run.capitulo === 1 ? `voluntários: ${names}` : `mesma turma: ${names}`;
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
    else if (this.step === 'REVELACAO') this.applyRewards();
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

  private optionButton(i: number, y: number, texto: string, cor: number, onPick: () => void, onHover?: () => void): void {
    const bar = this.add.rectangle(18, y, 3, 34, cor).setOrigin(0);
    const t = chalkText(this, 26, y, texto, { size: 8, wrap: GAME_WIDTH - 50 });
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
    this.layer.add([bar, t, hit]);
    void i;
  }

  private drawWheel(w: WheelResult, cx: number, cy: number, r: number): void {
    const n = w.fatias.length;
    const fatia = 360 / n;
    const g = this.add.graphics();
    w.fatias.forEach((tag, i) => {
      const a0 = Phaser.Math.DegToRad(-90 + i * fatia);
      const a1 = Phaser.Math.DegToRad(-90 + (i + 1) * fatia);
      g.fillStyle(TAG_INFO[tag].cor, 1);
      g.slice(0, 0, r, a0, a1, false);
      g.fillPath();
      g.lineStyle(1, COLORS.giz, 0.8);
      g.slice(0, 0, r, a0, a1, false);
      g.strokePath();
    });
    this.wheelAngle = 0;
    this.wheelGfx = this.add.container(cx, cy, [g]);
    this.layer.add(this.wheelGfx);

    // Ponteiros fixos (não giram): dourados = jogador, vermelho = vilão.
    const total = w.ponteiros.length;
    const p = this.add.graphics();
    w.ponteiros.forEach((pt, k) => {
      const ang = Phaser.Math.DegToRad(-90 + (k * 360) / total);
      const tip = new Phaser.Math.Vector2(Math.cos(ang), Math.sin(ang)).scale(r - 4);
      const base = new Phaser.Math.Vector2(Math.cos(ang), Math.sin(ang)).scale(r + 12);
      const side = new Phaser.Math.Vector2(-Math.sin(ang), Math.cos(ang)).scale(6);
      p.fillStyle(pt.dono === 'vilao' ? COLORS.perigo : COLORS.dourado, 1);
      p.fillTriangle(cx + tip.x, cy + tip.y, cx + base.x + side.x, cy + base.y + side.y, cx + base.x - side.x, cy + base.y - side.y);
    });
    this.layer.add(p);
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

  private drawTurma(reacoes?: Map<HeroId, string>): void {
    this.turmaLayer.removeAll(true);
    const { run } = this.s;
    const y = 236;
    this.turmaLayer.add(chalkText(this, 10, y - 4, 'Na lousa:', { size: 7, color: INK.apagado }));
    run.party.forEach((id, i) => this.turmaLayer.add(this.aluno(id, 62 + i * 46, y, true, reacoes?.get(id))));
    this.turmaLayer.add(chalkText(this, 250, y - 4, 'Na carteira:', { size: 7, color: INK.apagado }));
    carteira(run).forEach((id, i) => this.turmaLayer.add(this.aluno(id, 312 + i * 42, y, false, reacoes?.get(id))));
  }

  private aluno(id: HeroId, x: number, y: number, naLousa: boolean, bolha?: string): Phaser.GameObjects.Container {
    const h = this.s.run.heroes[id];
    const img = this.add.image(0, 0, `hero-${id}`).setAlpha(h.hp > 0 ? 1 : 0.4);
    const label = chalkText(this, 0, 10, hero(id).nome.replace('Dona ', '').replace('Seu ', ''), {
      size: 7,
      color: naLousa ? INK.giz : INK.apagado,
      align: 'center',
    }).setOrigin(0.5, 0);
    const partes: Phaser.GameObjects.GameObject[] = [img, label];
    if (bolha) partes.push(chalkText(this, 0, -16, bolha, { size: 9, align: 'center' }).setOrigin(0.5));
    return this.add.container(x, y, partes);
  }
}

function called(lineup: Lineup): HeroId[] {
  if (lineup.kind === 'pair') return lineup.pair;
  if (lineup.kind === 'team') return lineup.team;
  return [];
}

function joinNames(ids: readonly HeroId[]): string {
  const names = ids.map((id) => hero(id).nome);
  if (names.length < 2) return names.join('');
  return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
}
