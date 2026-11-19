import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '@/config/constants';
import { Subscriptions } from '@/core/EventBus';
import { advanceChapter } from '@/core/RunState';
import { bus, session } from '@/core/services';
import { moral } from '@/data/content';
import { relogio } from '@/ui/clock';
import { chalkText, INK } from '@/ui/text';

/**
 * Presente: Boletim do capítulo (GDD 3.2.1, 3.1 Q3). Só resumo, sem roleta (F03). Revela as Morais
 * que ainda não dispararam e emenda na Aula de Abertura do capítulo seguinte (ou na vitória).
 */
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
    chalkText(this, cx, 26, `Boletim — Capítulo ${run.capitulo}`, { size: 14, align: 'center', color: INK.dourado }).setOrigin(0.5);
    chalkText(this, cx, 44, `◷ ${relogio(run.capitulo, 6)}`, { size: 8, align: 'center', color: INK.apagado }).setOrigin(0.5);

    // GDD 3.1 Q3, camada 5: Morais que não dispararam são reveladas no Boletim (e entram no Diário).
    const novas = run.morais.filter((id) => !run.moraisReveladas.includes(id));
    s.buffs.detach();
    for (const id of novas) s.buffs.revelar(id);
    const linhas = [
      `Salas: ${run.caminho.length}   Abates: ${run.abates}   XP: ${run.xp}   Notas: ${run.notas}`,
      `Buffs: ${Object.values(run.buffs).reduce((a, b) => a + b, 0)}   Visitas à aula: ${run.visitasNoCapitulo}`,
      '',
      novas.length ? 'MORAL DA HISTÓRIA:' : '',
      ...novas.map((id) => `  "${moral(id)?.nome ?? id}" — ${moral(id)?.descricao ?? ''}`),
      '',
      'Os inimigos esqueceram o que ouviram: a Ficha do Vilão foi apagada.',
    ];
    chalkText(this, 24, 64, linhas.join('\n'), { size: 8, wrap: GAME_WIDTH - 48 });

    const ultimo = run.capitulo >= 3;
    chalkText(this, cx, GAME_HEIGHT - 26, ultimo ? 'Enter / clique — fim da aula' : 'Enter / clique — próximo capítulo', {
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
}
