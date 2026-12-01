import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '@/config/constants';
import { Subscriptions } from '@/core/EventBus';
import { bus, endRun, save, session } from '@/core/services';
import { countLabel } from '@/core/countLabel';
import { endingFor } from '@/core/runEnding';
import { ending } from '@/data/content';
import { returnToTitle } from '@/ui/boardTransition';
import { drawChalkBell, drawChalkStick, drawGlowingCrack } from '@/ui/chalkDoodles';
import { chalkText, INK } from '@/ui/text';
import { tr } from '@/core/i18n';

const TITLE_Y = 50;
const BELL_OFFSET_X = 82;
const CRACK_Y = 102;
const STORY_Y = 160;
const STORY_Y_WITHOUT_DOODLES = 110;
const SUMMARY_Y = 196;
const SUMMARY_Y_WITHOUT_DOODLES = 140;
const PROMPT_Y = 236;
const CHALK_STICK_MARGIN_X = 52;

/** Resultado da run (GDD 4.2). A FAZER: Estrelas Douradas e Sala dos Professores (meta, GDD 8.2). */
export class RunEndScene extends Phaser.Scene {
  private subs = new Subscriptions();

  constructor() {
    super(SCENE_KEYS.runEnd);
  }

  create(data: { vitoria?: boolean }): void {
    const { run } = session();
    const cx = GAME_WIDTH / 2;
    this.add.rectangle(cx, GAME_HEIGHT / 2, GAME_WIDTH - 24, GAME_HEIGHT - 24, COLORS.lousa).setStrokeStyle(4, COLORS.lousaBorda);

    const vitoria = !!data.vitoria;
    bus.emit('run:end', { victory: vitoria, chapter: run.capitulo, layer: run.camada, rooms: run.sala });
    const final = ending(endingFor(vitoria));
    chalkText(this, cx, TITLE_Y, final?.titulo ?? '', { size: 16, align: 'center', color: vitoria ? INK.dourado : INK.giz }).setOrigin(0.5);
    if (vitoria) this.drawVictoryDoodles(cx);
    const storyY = vitoria ? STORY_Y : STORY_Y_WITHOUT_DOODLES;
    chalkText(this, cx, storyY, (final?.linhas ?? []).join('\n'), { size: 10, align: 'center', wrap: GAME_WIDTH - 80 }).setOrigin(0.5);
    const resumo = [countLabel(run.abates, tr('abate'), tr('abates')), countLabel(run.notas, tr('nota'), tr('notas')), countLabel(run.morais.length, tr('moral'), tr('morais'))].join(' · ');
    chalkText(this, cx, vitoria ? SUMMARY_Y : SUMMARY_Y_WITHOUT_DOODLES, resumo, { size: 8, align: 'center', color: INK.apagado }).setOrigin(0.5);
    drawChalkStick(this, GAME_WIDTH - CHALK_STICK_MARGIN_X, PROMPT_Y);
    chalkText(this, cx, PROMPT_Y, tr('Enter / clique — menu'), { size: 9, align: 'center' }).setOrigin(0.5);

    if (data.vitoria) save.data.stats.vitorias++;
    save.save();

    let saiu = false;
    const sair = () => {
      if (saiu) return;
      saiu = true;
      endRun();
      returnToTitle(this);
    };
    // Pequeno atraso para o clique/tecla que matou a party não pular esta tela.
    this.time.delayedCall(600, () => {
      this.subs.add(bus.on('input:confirm', () => this.scene.isActive() && sair()));
      this.input.once('pointerdown', sair);
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.subs.dispose());
  }

  private drawVictoryDoodles(cx: number): void {
    drawChalkBell(this, cx - BELL_OFFSET_X, TITLE_Y);
    drawChalkBell(this, cx + BELL_OFFSET_X, TITLE_Y);
    drawGlowingCrack(this, cx, CRACK_Y, save.data.opcoes.reduzirFlashes);
  }
}
