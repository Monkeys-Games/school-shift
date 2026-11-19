import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '@/config/constants';
import { Subscriptions } from '@/core/EventBus';
import { bus, endRun, save, session } from '@/core/services';
import { chalkText, INK } from '@/ui/text';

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

    const titulo = data.vitoria ? 'Fim da aula!' : 'A história acabou… por hoje.';
    chalkText(this, cx, 60, titulo, { size: 14, align: 'center', color: data.vitoria ? INK.dourado : INK.giz }).setOrigin(0.5);

    const buffs = Object.entries(run.buffs).map(([id, n]) => (n > 1 ? `${id}×${n}` : id));
    const linhas = [
      `seed ${run.seed}`,
      `Capítulo ${run.capitulo} · sala ${run.sala}`,
      `Abates ${run.abates} · XP ${run.xp} · Notas ${run.notas}`,
      `Buffs: ${buffs.join(', ') || '—'}`,
      `Morais (ocultas): ${run.morais.length}`,
    ];
    chalkText(this, cx, 130, linhas.join('\n'), { size: 8, align: 'center', color: INK.apagado, wrap: GAME_WIDTH - 60 }).setOrigin(0.5);
    chalkText(this, cx, 210, 'Enter ou clique — voltar ao menu', { size: 9, align: 'center' }).setOrigin(0.5);

    if (data.vitoria) save.data.stats.vitorias++;
    save.save();

    let saiu = false;
    const sair = () => {
      if (saiu) return;
      saiu = true;
      endRun();
      this.scene.start(SCENE_KEYS.title);
    };
    // Pequeno atraso para o clique/tecla que matou a party não pular esta tela.
    this.time.delayedCall(600, () => {
      this.subs.add(bus.on('input:confirm', () => this.scene.isActive() && sair()));
      this.input.once('pointerdown', sair);
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.subs.dispose());
  }
}
