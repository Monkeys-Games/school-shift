import Phaser from 'phaser';
import { BALANCE } from '@/config/balance';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '@/config/constants';
import { Subscriptions } from '@/core/EventBus';
import { bus, session, type Session } from '@/core/services';
import { NODE_INFO, nextChoices, type MapNode, type NodeType } from '@/systems/MapGenerator';
import { relogio } from '@/ui/clock';
import { chalkText, INK } from '@/ui/text';

const COR_TIPO: Record<NodeType, number> = {
  combate: 0xf2efe6,
  elite: COLORS.perigo,
  evento: 0x8fc3ff,
  loja: COLORS.dourado,
  recreio: 0x4fb06d,
  salaDeAula: 0xe07ab8,
  chefe: 0xb57cff,
};

const DESCRICAO: Record<NodeType, string> = {
  combate: '1–3 ondas. XP, Notas e Giz.',
  elite: 'Orçamento maior e 1 elite garantido.',
  evento: 'Uma cena curta com 2 escolhas.',
  loja: 'Gaste Notas em cura e Giz.',
  recreio: 'Descanse (cura) ou estude (melhora um buff).',
  salaDeAula: 'Visita grátis ao Presente: narração e roleta sem gastar Giz.',
  chefe: 'Arena do chefe. Left Shift bloqueado.',
};

interface PanelOption {
  label: string;
  onPick: () => 'fechar' | 'manter';
}

/**
 * Mapa do capítulo (GDD 9.1–9.3). Lançada pela WorldScene ao sair de uma sala (ou no início do
 * capítulo). Combate/Elite/Chefe/Sala de Aula voltam para a WorldScene; Loja, Recreio e Evento
 * são resolvidos aqui mesmo, num painel.
 */
export class MapScene extends Phaser.Scene {
  private s!: Session;
  private subs = new Subscriptions();
  private escolhas: MapNode[] = [];
  private panel?: Phaser.GameObjects.Container;
  private panelOptions: PanelOption[] = [];
  private info!: Phaser.GameObjects.Text;
  private abertoEm = 0;

  constructor() {
    super(SCENE_KEYS.map);
  }

  create(): void {
    this.s = session();
    this.panel = undefined;
    this.panelOptions = [];
    this.abertoEm = performance.now();
    const { run } = this.s;
    const mapa = run.mapa!;
    this.escolhas = nextChoices(mapa, run.noAtual);

    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x2a2420);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH - 16, GAME_HEIGHT - 16, COLORS.lousa).setStrokeStyle(4, COLORS.lousaBorda);
    const era = run.era === 'FUTURO' ? 'Neo-Aurora' : 'Aurora';
    chalkText(this, 16, 12, `Cap. ${run.capitulo} · ${era} · mapa`, { size: 9, color: INK.dourado });
    chalkText(this, GAME_WIDTH - 16, 12, `◷ ${relogio(run.capitulo, run.camada)}   Notas ${run.notas}   Giz ${run.giz}`, { size: 8 }).setOrigin(1, 0);
    this.info = chalkText(this, GAME_WIDTH / 2, GAME_HEIGHT - 34, '', { size: 8, align: 'center', color: INK.apagado }).setOrigin(0.5);
    chalkText(this, GAME_WIDTH / 2, GAME_HEIGHT - 20, '1–3 ou clique: escolher o caminho', { size: 8, align: 'center' }).setOrigin(0.5);

    this.drawGraph();

    const ok = (fn: () => void) => () => {
      if (this.scene.isActive() && performance.now() - this.abertoEm > 200) fn();
    };
    this.subs.add(bus.on('input:option1', ok(() => this.onKey(0))));
    this.subs.add(bus.on('input:option2', ok(() => this.onKey(1))));
    this.subs.add(bus.on('input:option3', ok(() => this.onKey(2))));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.subs.dispose());
  }

  // ---------------------------------------------------------------- grafo

  private pos(n: MapNode): Phaser.Math.Vector2 {
    const { camadas } = this.s.run.mapa!;
    const tamanho = n.tipo === 'chefe' ? 1 : camadas[n.camada - 1].length;
    return new Phaser.Math.Vector2(44 + (n.camada - 1) * 78, 118 + (n.indice - (tamanho - 1) / 2) * 52);
  }

  private drawGraph(): void {
    const { run } = this.s;
    const mapa = run.mapa!;
    const todos = [...mapa.camadas.flat(), mapa.chefe];
    const byId = new Map(todos.map((n) => [n.id, n]));
    const escolhidos = new Set(this.escolhas.map((n) => n.id));
    const visitados = new Set(run.caminho);

    const g = this.add.graphics();
    for (const n of todos) {
      for (const id of n.saidas) {
        const destino = byId.get(id)!;
        const ativa = (n.id === run.noAtual && escolhidos.has(id)) || (visitados.has(n.id) && visitados.has(id));
        g.lineStyle(ativa ? 2 : 1, ativa ? COLORS.dourado : COLORS.giz, ativa ? 0.9 : 0.25);
        const a = this.pos(n);
        const b = this.pos(destino);
        g.lineBetween(a.x, a.y, b.x, b.y);
      }
    }

    for (const n of todos) {
      const p = this.pos(n);
      const escolhivel = escolhidos.has(n.id);
      const atual = n.id === run.noAtual;
      const circ = this.add
        .circle(p.x, p.y, n.tipo === 'chefe' ? 15 : 11, 0x10201a)
        .setStrokeStyle(atual || escolhivel ? 2 : 1, atual ? COLORS.dourado : COR_TIPO[n.tipo], visitados.has(n.id) || escolhivel ? 1 : 0.5);
      const icone = chalkText(this, p.x, p.y, NODE_INFO[n.tipo].icone, { size: n.tipo === 'chefe' ? 13 : 10, align: 'center' }).setOrigin(0.5);
      if (visitados.has(n.id) && !atual) [circ, icone].forEach((o) => o.setAlpha(0.45));

      if (escolhivel) {
        const i = this.escolhas.indexOf(n);
        chalkText(this, p.x, p.y + 15, String(i + 1), { size: 8, color: INK.dourado, align: 'center' }).setOrigin(0.5, 0);
        this.tweens.add({ targets: circ, scale: 1.15, duration: 450, yoyo: true, repeat: -1 });
        circ.setInteractive({ useHandCursor: true });
        circ.on('pointerdown', () => this.choose(n));
        circ.on('pointerover', () => bus.emit('ui:navigate'));
      } else {
        circ.setInteractive();
      }
      circ.on('pointerover', () => this.info.setText(`${NODE_INFO[n.tipo].nome}: ${DESCRICAO[n.tipo]}`));
      circ.on('pointerout', () => this.info.setText(''));
    }

    if (this.escolhas.length === 1) this.info.setText(`${NODE_INFO[this.escolhas[0].tipo].nome}: ${DESCRICAO[this.escolhas[0].tipo]}`);
  }

  // ---------------------------------------------------------------- escolha

  private onKey(i: number): void {
    if (this.panel) {
      this.pickPanel(i);
      return;
    }
    const n = this.escolhas[i];
    if (n) this.choose(n);
  }

  private choose(n: MapNode): void {
    if (this.panel || !this.escolhas.includes(n)) return;
    const { run } = this.s;
    run.noAtual = n.id;
    run.camada = n.camada;
    run.caminho.push(n.id);
    bus.emit('ui:confirm');
    bus.emit('map:nodeChosen', { nodeId: n.id, tipo: n.tipo });

    switch (n.tipo) {
      case 'loja':
        return this.showShop();
      case 'recreio':
        return this.showRest();
      case 'evento':
        return this.showEvent();
      default:
        // combate, elite, chefe, salaDeAula → acontecem na WorldScene
        this.scene.stop();
        this.scene.wake(SCENE_KEYS.world, { nodeId: n.id });
    }
  }

  // ---------------------------------------------------------------- nós resolvidos no mapa

  private showShop(): void {
    const { run, party, giz } = this.s;
    const { marmita, gizNovo } = BALANCE.loja;
    const nome = run.era === 'FUTURO' ? 'Máquina de Venda' : 'Cantina';
    const comprar = (preco: number, efeito: () => void) => () => {
      if (run.notas < preco) {
        this.flashInfo('Notas insuficientes', INK.perigo);
        return 'manter' as const;
      }
      run.notas -= preco;
      efeito();
      this.showShop(); // redesenha com o saldo novo
      return 'manter' as const;
    };
    this.showPanel(nome, `Notas: ${run.notas}\n(Página Arrancada, Apagador e Bilhete de Recuperação: a fazer)`, [
      { label: `Marmita — ${marmita.preco} Notas: cura ${marmita.cura * 100}% da party`, onPick: comprar(marmita.preco, () => party.healParty(marmita.cura)) },
      { label: `Giz Novo — ${gizNovo.preco} Notas: +${gizNovo.giz} Giz`, onPick: comprar(gizNovo.preco, () => giz.add(gizNovo.giz)) },
      { label: 'Sair', onPick: () => 'fechar' },
    ]);
  }

  private showRest(): void {
    const { party, buffs, rng } = this.s;
    this.showPanel('Recreio', 'O sinal do intervalo tocou. O que a turma faz?', [
      {
        label: `Descansar: cura ${BALANCE.recreio.cura * 100}% da party`,
        onPick: () => {
          party.healParty(BALANCE.recreio.cura);
          return 'fechar';
        },
      },
      {
        label: 'Estudar: +1 raridade num buff aleatório',
        onPick: () => {
          const r = buffs.upgradeRandom(rng.stream('recreio'));
          if (!r) {
            party.healParty(BALANCE.recreio.cura);
            this.flashInfo('Nenhum buff para melhorar — a turma descansou.', INK.apagado);
          }
          return 'fechar';
        },
      },
    ]);
  }

  /** Evento provisório — o GDD prevê 6 eventos × 2 variantes de era (texto). */
  private showEvent(): void {
    const { run, giz } = this.s;
    const texto =
      run.era === 'FUTURO'
        ? 'Um vendedor de memórias oferece Giz em troca de um pouco de energia.'
        : 'Uma bruxa na estrada oferece Giz em troca de um pouco de energia.';
    this.showPanel('Evento (provisório)', texto, [
      {
        label: 'Aceitar: −15% HP da party, +30 Giz',
        onPick: () => {
          for (const id of run.party) {
            const h = run.heroes[id];
            if (h.hp > 0) h.hp = Math.max(1, h.hp - Math.round(h.hpMax * 0.15));
          }
          giz.add(30);
          this.recompensaDeEvento();
          return 'fechar';
        },
      },
      {
        label: 'Recusar: +10 Notas pela prudência',
        onPick: () => {
          run.notas += 10;
          this.recompensaDeEvento();
          return 'fechar';
        },
      },
    ]);
  }

  /** M07 "Quem procura acha": 25% de chance de recompensa extra em eventos e baús. */
  private recompensaDeEvento(): void {
    this.s.buffs.trigger('evento:recompensa', { fonte: 'evento' });
  }

  // ---------------------------------------------------------------- painel

  private showPanel(titulo: string, texto: string, opcoes: PanelOption[]): void {
    this.panel?.destroy();
    this.panelOptions = opcoes;
    const w = 360;
    const h = 60 + opcoes.length * 18;
    const x = GAME_WIDTH / 2 - w / 2;
    const y = GAME_HEIGHT / 2 - h / 2;
    const c = this.add.container(0, 0).setDepth(100);
    c.add(this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.55).setOrigin(0).setInteractive());
    c.add(this.add.rectangle(x, y, w, h, 0x16241d).setOrigin(0).setStrokeStyle(2, COLORS.dourado));
    c.add(chalkText(this, x + 10, y + 8, titulo, { size: 10, color: INK.dourado }));
    c.add(chalkText(this, x + 10, y + 24, texto, { size: 8, wrap: w - 20, color: INK.apagado }));
    opcoes.forEach((o, i) => {
      const t = chalkText(this, x + 14, y + 52 + i * 18, `${i + 1}) ${o.label}`, { size: 8 }).setInteractive({ useHandCursor: true });
      t.on('pointerover', () => {
        t.setColor(INK.dourado);
        bus.emit('ui:navigate');
      });
      t.on('pointerout', () => t.setColor(INK.giz));
      t.on('pointerdown', () => this.pickPanel(i));
      c.add(t);
    });
    this.panel = c;
  }

  private pickPanel(i: number): void {
    const o = this.panelOptions[i];
    if (!o) return;
    bus.emit('ui:confirm');
    if (o.onPick() === 'fechar') {
      // Nó resolvido: o mapa avança para as próximas escolhas.
      this.time.delayedCall(250, () => this.scene.restart());
      this.panel?.destroy();
      this.panel = undefined;
      this.panelOptions = [];
    }
  }

  private flashInfo(texto: string, cor: string): void {
    this.info.setText(texto).setColor(cor);
    this.time.delayedCall(1500, () => this.info.setText('').setColor(INK.apagado));
  }
}
