import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '@/config/constants';
import { Subscriptions } from '@/core/EventBus';
import { advanceChapter } from '@/core/RunState';
import { bus, session } from '@/core/services';
import { bossFor, moral } from '@/data/content';
import { reportCardStats, type ReportCardStat } from '@/core/reportCard';
import { isFinalChapter } from '@/core/runEnding';
import { drawChalkCheck, drawChalkStar, drawChalkUnderline } from '@/ui/chalkDoodles';
import { relogio } from '@/ui/clock';
import { chalkText, INK } from '@/ui/text';
import { tr } from '@/core/i18n';
import { fillTemplate } from '@/core/textTemplate';

const TITLE_Y = 30;
const CLOCK_Y = 53;
const BOSS_Y = 74;
const STATS_Y = 112;
const STATS_SPACING = 110;
const MORALS_TOP_Y = 160;
const MORALS_LINE_HEIGHT = 14;
const FOOTER_NOTE_Y = 222;
const PROMPT_Y = 244;

export class BoletimScene extends Phaser.Scene {
  private subs = new Subscriptions();

  constructor() {
    super(SCENE_KEYS.boletim);
  }

  create(): void {
    const s = session();
    const { run } = s;
    const cx = GAME_WIDTH / 2;
    this.add.rectangle(cx, GAME_HEIGHT / 2, GAME_WIDTH - 16, GAME_HEIGHT - 16, COLORS.lousa).setStrokeStyle(4, COLORS.lousaBorda);
    chalkText(this, cx, TITLE_Y, fillTemplate(tr('Boletim — Capítulo {n}'), { n: run.capitulo }), { size: 14, align: 'center', color: INK.dourado }).setOrigin(0.5);
    drawChalkUnderline(this, cx, TITLE_Y + 10, 150);
    chalkText(this, cx, CLOCK_Y, `◷ ${relogio(run.capitulo, 6)}`, { size: 8, align: 'center', color: INK.apagado }).setOrigin(0.5);

    const boss = bossFor(run.capitulo, run.era ?? 'PASSADO');
    const bossLabel = chalkText(this, cx + 6, BOSS_Y, boss.arquetipo, { size: 10, align: 'center' }).setOrigin(0.5);
    drawChalkCheck(this, bossLabel.x - bossLabel.width / 2 - 10, BOSS_Y);

    this.drawStats(reportCardStats(run));

    const novas = run.morais.filter((id) => !run.moraisReveladas.includes(id));
    s.buffs.detach();
    for (const id of novas) s.buffs.revelar(id);
    this.drawMorals(novas);

    chalkText(this, cx, FOOTER_NOTE_Y, tr('Ficha do Vilão apagada.'), { size: 8, align: 'center', color: INK.apagado }).setOrigin(0.5);

    const ultimo = isFinalChapter(run.capitulo);
    chalkText(this, cx, PROMPT_Y, ultimo ? tr('Enter / clique — fim da aula') : tr('Enter / clique — próximo capítulo'), {
      size: 9,
      align: 'center',
    }).setOrigin(0.5);

    let saiu = false;
    const seguir = () => {
      if (saiu) return;
      saiu = true;
      if (ultimo) {
        s.time.send('ultimoCapitulo');
        this.scene.start(SCENE_KEYS.runEnd, { vitoria: true });
      } else {
        s.time.send('proximoCapitulo');
        advanceChapter(run);
        bus.emit('era:changed', { era: run.era! });
        this.scene.start(SCENE_KEYS.classroom, { motivo: 'abertura' });
      }
    };
    this.time.delayedCall(500, () => {
      this.subs.add(bus.on('input:confirm', () => this.scene.isActive() && seguir()));
      this.input.once('pointerdown', seguir);
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.subs.dispose());
  }

  private drawStats(stats: ReportCardStat[]): void {
    const firstX = GAME_WIDTH / 2 - ((stats.length - 1) * STATS_SPACING) / 2;
    stats.forEach((stat, i) => {
      const x = firstX + i * STATS_SPACING;
      chalkText(this, x, STATS_Y, String(stat.value), { size: 16, align: 'center' }).setOrigin(0.5);
      chalkText(this, x, STATS_Y + 15, stat.label, { size: 8, align: 'center', color: INK.apagado }).setOrigin(0.5);
    });
  }

  private drawMorals(ids: string[]): void {
    ids.forEach((id, i) => {
      const y = MORALS_TOP_Y + i * MORALS_LINE_HEIGHT;
      const label = chalkText(this, GAME_WIDTH / 2 + 6, y, `"${moral(id)?.nome ?? id}"`, { size: 9, align: 'center', color: INK.dourado }).setOrigin(0.5);
      drawChalkStar(this, label.x - label.width / 2 - 9, y);
    });
  }
}
