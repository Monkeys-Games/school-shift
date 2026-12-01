import Phaser from 'phaser';
import type { ControlContext, ControlsSource } from '@/core/controlsPanel';
import { BALANCE } from '@/config/balance';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS, type Era } from '@/config/constants';
import { Subscriptions } from '@/core/EventBus';
import { formatPercent } from '@/core/numberFormat';
import { bus, save, session, type Session } from '@/core/services';
import { fillTemplate } from '@/core/textTemplate';
import { MAP_TEXTS } from '@/data/content';
import { NODE_ICONS, nextChoices, type MapNode, type NodeType } from '@/systems/MapGenerator';
import { relogio } from '@/ui/clock';
import { chalkText, INK } from '@/ui/text';
import { showWarningPlate } from '@/ui/warningPlate';
import { tr } from '@/core/i18n';
import { checkShopPurchase } from '@/core/shopPurchase';

const COR_TIPO: Record<NodeType, number> = {
  combate: 0xf2efe6,
  elite: COLORS.perigo,
  evento: 0x8fc3ff,
  loja: COLORS.dourado,
  recreio: 0x4fb06d,
  salaDeAula: 0xe07ab8,
  chefe: 0xb57cff,
};

function nodeLabel(tipo: NodeType): string {
  const { nome, descricao } = MAP_TEXTS.nos[tipo];
  return `${nome}: ${descricao}`;
}

function eraOf(era: Era | null): Era {
  return era ?? 'PASSADO';
}

const PANEL_DEPTH = 100;
const WARNING_DEPTH = PANEL_DEPTH + 1;
const WARNING_GAP_BELOW_PANEL = 16;

type ShopItemId = keyof typeof BALANCE.loja;

interface PanelOption {
  label: string;
  sold?: boolean;
  onPick: () => 'fechar' | 'manter';
}

/**
 * Mapa do capítulo (GDD 9.1–9.3). Lançada pela WorldScene ao sair de uma sala (ou no início do
 * capítulo). Combate/Elite/Chefe/Sala de Aula voltam para a WorldScene; Loja, Recreio e Evento
 * são resolvidos aqui mesmo, num painel.
 */
export class MapScene extends Phaser.Scene implements ControlsSource {
  private s!: Session;
  private subs = new Subscriptions();
  private escolhas: MapNode[] = [];
  private panel?: Phaser.GameObjects.Container;
  private panelOptions: PanelOption[] = [];
  private info!: Phaser.GameObjects.Text;
  private abertoEm = 0;
  private soldItems = new Set<ShopItemId>();
  private panelBottom = 0;
  private warning?: Phaser.GameObjects.Container;

  constructor() {
    super(SCENE_KEYS.map);
  }

  controlsContext(): ControlContext {
    return this.panel ? 'mapPanel' : 'map';
  }

  create(): void {
    this.s = session();
    this.panel = undefined;
    this.panelOptions = [];
    this.soldItems = new Set();
    this.abertoEm = performance.now();
    const { run } = this.s;
    const mapa = run.mapa!;
    this.escolhas = nextChoices(mapa, run.noAtual);

    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x2a2420);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH - 16, GAME_HEIGHT - 16, COLORS.lousa).setStrokeStyle(4, COLORS.lousaBorda);
    const era = run.era === 'FUTURO' ? 'Neo-Aurora' : 'Aurora';
    chalkText(this, 16, 12, fillTemplate(tr('Cap. {n} · {era} · mapa'), { n: run.capitulo, era }), { size: 9, color: INK.dourado });
    chalkText(this, GAME_WIDTH - 16, 12, fillTemplate(tr('◷ {hora}   Notas {notas}   Giz {giz}'), { hora: relogio(run.capitulo, run.camada), notas: run.notas, giz: run.giz }), { size: 8 }).setOrigin(1, 0);
    this.info = chalkText(this, GAME_WIDTH / 2, GAME_HEIGHT - 34, '', { size: 8, align: 'center', color: INK.apagado }).setOrigin(0.5);
    chalkText(this, GAME_WIDTH / 2, GAME_HEIGHT - 20, MAP_TEXTS.instrucao, { size: 8, align: 'center' }).setOrigin(0.5);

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
      const icone = chalkText(this, p.x, p.y, NODE_ICONS[n.tipo], { size: n.tipo === 'chefe' ? 13 : 10, align: 'center' }).setOrigin(0.5);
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
      circ.on('pointerover', () => this.info.setText(nodeLabel(n.tipo)));
      circ.on('pointerout', () => this.info.setText(''));
    }

    if (this.escolhas.length === 1) this.info.setText(nodeLabel(this.escolhas[0].tipo));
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
    const texts = MAP_TEXTS.loja;
    this.showPanel(texts.nome[eraOf(run.era)], fillTemplate(texts.saldo, { notas: run.notas }), [
      this.shopOption('marmita', fillTemplate(texts.marmita, { preco: marmita.preco, cura: formatPercent(marmita.cura) }), () => party.healParty(marmita.cura)),
      this.shopOption('gizNovo', fillTemplate(texts.gizNovo, { preco: gizNovo.preco, giz: gizNovo.giz }), () => giz.add(gizNovo.giz)),
      { label: texts.sair, onPick: () => 'fechar' },
    ]);
  }

  private shopOption(itemId: ShopItemId, label: string, effect: () => void): PanelOption {
    const texts = MAP_TEXTS.loja;
    const sold = this.soldItems.has(itemId);
    return {
      label: sold ? fillTemplate(texts.vendido, { item: label }) : label,
      sold,
      onPick: () => {
        this.buyShopItem(itemId, effect);
        return 'manter';
      },
    };
  }

  private buyShopItem(itemId: ShopItemId, effect: () => void): void {
    const { run } = this.s;
    const price = BALANCE.loja[itemId].preco;
    const outcome = checkShopPurchase({ itemId, price, grades: run.notas, soldItems: this.soldItems });
    if (outcome === 'soldOut') {
      this.showWarning(MAP_TEXTS.loja.esgotado);
      return;
    }
    if (outcome === 'notEnoughGrades') {
      this.showWarning(MAP_TEXTS.loja.semNotas);
      return;
    }
    run.notas -= price;
    this.soldItems.add(itemId);
    effect();
    this.showShop();
  }

  private showRest(): void {
    const { party, buffs, rng } = this.s;
    const texts = MAP_TEXTS.recreio;
    this.showPanel(texts.titulo, texts.texto, [
      {
        label: fillTemplate(texts.descansar, { cura: formatPercent(BALANCE.recreio.cura) }),
        onPick: () => {
          party.healParty(BALANCE.recreio.cura);
          return 'fechar';
        },
      },
      {
        label: texts.estudar,
        onPick: () => {
          const r = buffs.upgradeRandom(rng.stream('recreio'));
          if (!r) {
            party.healParty(BALANCE.recreio.cura);
            this.flashInfo(texts.nadaParaEstudar, INK.apagado);
          }
          return 'fechar';
        },
      },
    ]);
  }

  private showEvent(): void {
    const { run, giz } = this.s;
    const texts = MAP_TEXTS.evento;
    const era = eraOf(run.era);
    const { custoHp, giz: gizGanho, notasRecusa } = BALANCE.evento;
    this.showPanel(texts.titulo[era], texts.texto[era], [
      {
        label: fillTemplate(texts.aceitar, { hp: formatPercent(custoHp), giz: gizGanho }),
        onPick: () => {
          for (const id of run.party) {
            const h = run.heroes[id];
            if (h.hp > 0) h.hp = Math.max(1, h.hp - Math.round(h.hpMax * custoHp));
          }
          giz.add(gizGanho);
          this.recompensaDeEvento();
          return 'fechar';
        },
      },
      {
        label: fillTemplate(texts.recusar, { notas: notasRecusa }),
        onPick: () => {
          run.notas += notasRecusa;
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
    const c = this.add.container(0, 0).setDepth(PANEL_DEPTH);
    c.add(this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.55).setOrigin(0).setInteractive());
    c.add(this.add.rectangle(x, y, w, h, 0x16241d).setOrigin(0).setStrokeStyle(2, COLORS.dourado));
    c.add(chalkText(this, x + 10, y + 8, titulo, { size: 10, color: INK.dourado }));
    c.add(chalkText(this, x + 10, y + 24, texto, { size: 8, wrap: w - 20, color: INK.apagado }));
    opcoes.forEach((o, i) => {
      const restingInk = o.sold ? INK.apagado : INK.giz;
      const hoverInk = o.sold ? INK.apagado : INK.dourado;
      const t = chalkText(this, x + 14, y + 52 + i * 18, `${i + 1}) ${o.label}`, { size: 8, color: restingInk }).setInteractive({ useHandCursor: !o.sold });
      t.on('pointerover', () => {
        t.setColor(hoverInk);
        bus.emit('ui:navigate');
      });
      t.on('pointerout', () => t.setColor(restingInk));
      t.on('pointerdown', () => this.pickPanel(i));
      c.add(t);
    });
    this.panel = c;
    this.panelBottom = y + h;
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

  private showWarning(texto: string): void {
    this.warning?.destroy();
    const { reduzirFlashes, tremorTela } = save.data.opcoes;
    this.warning = showWarningPlate(this, texto, {
      x: GAME_WIDTH / 2,
      y: this.panelBottom + WARNING_GAP_BELOW_PANEL,
      depth: WARNING_DEPTH,
      pop: !reduzirFlashes,
      nudge: tremorTela,
    });
  }

  private flashInfo(texto: string, cor: string): void {
    this.info.setText(texto).setColor(cor);
    this.time.delayedCall(1500, () => this.info.setText('').setColor(INK.apagado));
  }
}
