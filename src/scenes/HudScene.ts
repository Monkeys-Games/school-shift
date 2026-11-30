import Phaser from 'phaser';
import { BALANCE } from '@/config/balance';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '@/config/constants';
import { countLabel } from '@/core/countLabel';
import { Subscriptions } from '@/core/EventBus';
import type { ShiftDenyReason } from '@/core/events';
import { formatSeconds } from '@/core/numberFormat';
import { keysLabel } from '@/core/keyNames';
import type { OnboardingHint } from '@/core/onboarding';
import { hintContent, stickyKeysTip, type HintAnchor } from '@/core/onboardingHints';
import { activeBinds, bus, save, session, type Session } from '@/core/services';
import { fillTemplate } from '@/core/textTemplate';
import { ENEMY_BUFFS, hero, LINES } from '@/data/content';
import type { HeroId, SynergyLevel } from '@/data/types';
import { discoveryToastText, highestDiscoveryLevel, type SynergyDiscovery } from '@/core/synergyJournal';
import { relogio } from '@/ui/clock';
import { drawKeycapHint } from '@/ui/keycapHint';
import { showMoralBalloon } from '@/ui/moralBalloon';
import { SYNERGY_LEVEL_STYLE } from '@/ui/synergyFeedback';
import { chalkText, hexToNumber, INK } from '@/ui/text';

const SYNERGY_LINK_LIFT_Y = 18;
const SYNERGY_LINK_HOLD_MS = 500;
const SYNERGY_LINK_FADE_MS = 400;
const SYNERGY_LINK_WIDTH: Record<SynergyLevel, number> = { par: 1, trio: 2, quarteto: 2 };

const HINT_VISIBLE_MS = 7000;
const HINT_POSITION: Record<HintAnchor, { x: number; y: number }> = {
  left: { x: 8, y: GAME_HEIGHT - 58 },
  center: { x: GAME_WIDTH / 2, y: 84 },
  right: { x: GAME_WIDTH - 8, y: GAME_HEIGHT - 78 },
};

const DENY_TEXT: Partial<Record<ShiftDenyReason, string>> = {
  gizInsuficiente: 'Giz insuficiente',
  arenaChefe: 'Não dá pra sair da arena do chefe!',
};

/**
 * HUD de ação (GDD 14.2) — espelha o teclado: TEMPO à esquerda (Left Shift), PARTY à direita
 * (Right Shift). Roda em paralelo à WorldScene e é redesenhada a cada quadro a partir do RunState.
 */
const INFO_ANCHOR = { x: GAME_WIDTH / 2, y: GAME_HEIGHT - 4 } as const;
const VILLAIN_ANCHOR = { x: GAME_WIDTH - 8, y: GAME_HEIGHT - 60 } as const;
const MORAL_BALLOON_ANCHOR = { x: GAME_WIDTH / 2, y: 92 } as const;
const MORAL_BALLOON_DEPTH = 90;
const ACTION_LINES = LINES.acao;

function freeSwapsLabel(count: number): string {
  return fillTemplate(ACTION_LINES.refrao, { trocas: countLabel(count, ACTION_LINES.trocaLivre, ACTION_LINES.trocasLivres) });
}

export class HudScene extends Phaser.Scene {
  private s!: Session;
  private subs = new Subscriptions();
  private gizBar!: Phaser.GameObjects.Rectangle;
  private gizLabel!: Phaser.GameObjects.Text;
  private gizIcon!: Phaser.GameObjects.Text;
  private info!: Phaser.GameObjects.Text;
  private vilao!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;
  private portraits: {
    box: Phaser.GameObjects.Rectangle;
    img: Phaser.GameObjects.Image;
    hp: Phaser.GameObjects.Rectangle;
    key: Phaser.GameObjects.Text;
    /** Ponto dourado = Habilidade de Entrada pronta. */
    entrada: Phaser.GameObjects.Rectangle;
  }[] = [];
  private habilidade!: Phaser.GameObjects.Text;
  /** Buffs temporários ativos (Grito de Guerra, Canção…; Morais ocultas como "???"). */
  private temporarios!: Phaser.GameObjects.Text;
  private lastDenyAt = -Infinity;
  private pendingDiscoveries: SynergyDiscovery[] = [];
  private timeKeysLabel!: Phaser.GameObjects.Text;
  private swapKeysLabel!: Phaser.GameObjects.Text;
  private skillKeys = '';
  private moralBalloon?: Phaser.GameObjects.Container;
  private onboardingHint?: { hint: OnboardingHint; view: Phaser.GameObjects.Container; timer: Phaser.Time.TimerEvent };

  constructor() {
    super(SCENE_KEYS.hud);
  }

  create(): void {
    this.s = session();
    this.portraits = [];
    this.pendingDiscoveries = [];
    this.onboardingHint = undefined;
    this.moralBalloon = undefined;

    this.timeKeysLabel = chalkText(this, 8, GAME_HEIGHT - 26, '', { size: 7, color: INK.apagado });
    this.add.rectangle(8, GAME_HEIGHT - 14, 92, 8, 0x000000, 0.6).setOrigin(0, 0.5).setStrokeStyle(1, COLORS.giz);
    this.gizBar = this.add.rectangle(9, GAME_HEIGHT - 14, 0, 6, COLORS.giz).setOrigin(0, 0.5);
    this.gizLabel = chalkText(this, 104, GAME_HEIGHT - 19, '', { size: 8 });
    this.gizIcon = chalkText(this, 8, GAME_HEIGHT - 40, '◷', { size: 10 });

    this.swapKeysLabel = chalkText(this, GAME_WIDTH - 8, GAME_HEIGHT - 44, '', { size: 7, color: INK.apagado }).setOrigin(1, 0);
    for (let i = 0; i < BALANCE.party.tamanho; i++) {
      const x = GAME_WIDTH - 8 - (BALANCE.party.tamanho - i) * 24 + 12;
      const y = GAME_HEIGHT - 20;
      const box = this.add.rectangle(x, y, 20, 22, 0x000000, 0.6).setStrokeStyle(1, COLORS.giz);
      const img = this.add.image(x, y - 1, 'pixel');
      const hp = this.add.rectangle(x - 9, y + 13, 18, 2, 0x4fb06d).setOrigin(0, 0.5);
      const key = chalkText(this, x - 9, y - 12, String(i + 1), { size: 6, color: INK.apagado });
      const entrada = this.add.rectangle(x + 8, y - 10, 3, 3, COLORS.dourado);
      this.portraits.push({ box, img, hp, key, entrada });
    }
    this.habilidade = chalkText(this, GAME_WIDTH - 8, GAME_HEIGHT - 56, '', { size: 7, color: INK.azul }).setOrigin(1, 0);
    this.temporarios = chalkText(this, 24, GAME_HEIGHT - 40, '', { size: 7, color: INK.dourado });

    this.info = chalkText(this, INFO_ANCHOR.x, INFO_ANCHOR.y, '', { size: 7, align: 'center' }).setOrigin(0.5, 1);
    this.vilao = chalkText(this, VILLAIN_ANCHOR.x, VILLAIN_ANCHOR.y, '', { size: 7, color: INK.perigo, align: 'right' }).setOrigin(1, 1);
    this.toast = chalkText(this, GAME_WIDTH / 2, 58, '', { size: 9, color: INK.dourado, align: 'center' }).setOrigin(0.5).setAlpha(0);

    this.subs.add(bus.on('time:shiftDenied', ({ reason }) => this.onDenied(reason)));
    this.refreshKeyLabels();
    this.subs.add(bus.on('ui:hintStickyKeys', () => this.showToast(this.stickyKeysText())));
    this.subs.add(bus.on('settings:bindsChanged', () => this.scene.isActive() && this.refreshKeyLabels()));
    this.subs.add(bus.on('onboarding:hint', ({ hint }) => this.showOnboardingHint(hint)));
    this.subs.add(bus.on('onboarding:learned', ({ hint }) => this.onboardingHint?.hint === hint && this.hideOnboardingHint()));
    this.subs.add(bus.on('party:synergy', ({ heroes, level }) => this.linkPortraits(heroes, level)));
    this.subs.add(bus.on('synergy:discovered', ({ id, stars }) => this.onSynergyDiscovered(id, stars)));
    this.subs.add(bus.on('moral:revealed', ({ nome }) => this.revealMoral(nome)));
    this.subs.add(bus.on('giz:changed', ({ desperdicio }) => desperdicio > 0 && this.showToast(fillTemplate(ACTION_LINES.gizEsfarelou, { giz: desperdicio }), INK.apagado)));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.subs.dispose());
  }

  private revealMoral(nome: string): void {
    this.moralBalloon?.destroy();
    this.moralBalloon = showMoralBalloon(this, MORAL_BALLOON_ANCHOR.x, MORAL_BALLOON_ANCHOR.y, nome, MORAL_BALLOON_DEPTH);
  }

  update(time: number): void {
    const { run, party, giz } = this.s;

    const pct = run.giz / BALANCE.giz.max;
    this.gizBar.width = 90 * pct;
    const cheio = giz.cheio;
    this.gizBar.setFillStyle(cheio ? COLORS.dourado : COLORS.giz);
    this.gizLabel.setText(cheio ? 'PRONTO!' : `${run.giz}`);
    this.gizLabel.setColor(cheio ? INK.dourado : INK.giz);
    this.gizLabel.setAlpha(cheio ? 0.6 + 0.4 * Math.sin(time / 120) : 1);

    run.party.forEach((id, i) => {
      const p = this.portraits[i];
      const h = run.heroes[id];
      const ativo = i === run.ativo;
      p.img.setTexture(`hero-${id}`).setAlpha(h.hp > 0 ? 1 : 0.3);
      p.box.setScale(ativo ? 1.2 : 1).setStrokeStyle(ativo ? 2 : 1, ativo ? COLORS.dourado : hexToNumber(hero(id).cor));
      p.hp.width = 18 * Math.max(0, h.hp / h.hpMax);
      p.hp.setFillStyle(h.hp / h.hpMax < 0.3 ? COLORS.perigo : 0x4fb06d);
      p.key.setVisible(!ativo);
      p.entrada.setVisible(!ativo && h.hp > 0 && time >= h.entradaProntaEm);
    });

    const ativoId = run.party[run.ativo];
    const resto = run.heroes[ativoId].habilidadeProntaEm - time;
    const nome = hero(ativoId).habilidade.nome;
    const livres = party.trocasLivres > 0 ? `   ${freeSwapsLabel(party.trocasLivres)}` : '';
    this.habilidade.setText(`${this.skillKeys} · ${nome} ${resto > 0 ? formatSeconds(resto) : '✓'}${livres}`);
    this.habilidade.setColor(resto > 0 ? INK.apagado : INK.azul);

    const temp = this.s.buffs.temporariosAtivos();
    this.temporarios.setText(temp.map((t) => `${t.nome}${t.pilhas > 1 ? ` ×${t.pilhas}` : ''} ${formatSeconds(t.restaMs)}`).join(' · '));

    const cd = party.cooldownRestante(time);
    this.portraits.forEach((p, i) => p.box.setAlpha(i !== run.ativo && cd > 0 ? 0.5 : 1));

    const era = run.era === 'FUTURO' ? 'Neo-Aurora' : 'Aurora';
    const buffs = Object.values(run.buffs).reduce((s, n) => s + n, 0);
    const camada = run.camada >= 6 ? 'chefe' : `camada ${run.camada}/5`;
    this.info.setText(`Cap. ${run.capitulo} · ${era} · ${camada}
◷ ${relogio(run.capitulo, run.camada)} · buffs ${buffs} · notas ${run.notas}`);

    // Ficha do Vilão: 4 mais recentes + contador (F13)
    const recentes = run.enemyBuffs.slice(-4).map((b) => ENEMY_BUFFS.find((e) => e.id === b.id)?.nome ?? b.id);
    const extra = run.enemyBuffs.length > 4 ? `\n+${run.enemyBuffs.length - 4}` : '';
    this.vilao.setText(recentes.length ? `Ficha do Vilão\n${recentes.join('\n')}${extra}` : '');
  }

  private linkPortraits(heroes: readonly HeroId[], level: SynergyLevel): void {
    if (!this.scene.isActive()) return;
    const points = heroes
      .map((id) => this.portraits[this.s.run.party.indexOf(id)]?.box)
      .filter((box): box is Phaser.GameObjects.Rectangle => box !== undefined)
      .map((box) => new Phaser.Math.Vector2(box.x, box.y - box.height / 2));
    if (points.length < 2) return;
    const style = SYNERGY_LEVEL_STYLE[level];
    const link = this.add.graphics().lineStyle(SYNERGY_LINK_WIDTH[level], style.color, 1);
    for (let i = 1; i < points.length; i++) {
      const from = points[i - 1];
      const to = points[i];
      const control = new Phaser.Math.Vector2((from.x + to.x) / 2, Math.min(from.y, to.y) - SYNERGY_LINK_LIFT_Y);
      new Phaser.Curves.QuadraticBezier(from, control, to).draw(link);
    }
    this.tweens.add({ targets: link, alpha: 0, delay: SYNERGY_LINK_HOLD_MS, duration: SYNERGY_LINK_FADE_MS, onComplete: () => link.destroy() });
  }

  private onSynergyDiscovered(id: string, stars: number): void {
    const synergy = this.s.synergies.definition(id);
    if (!synergy || !this.scene.isActive()) return;
    if (this.pendingDiscoveries.length === 0) this.time.delayedCall(0, () => this.flushDiscoveries());
    this.pendingDiscoveries.push({ name: synergy.nome, level: synergy.nivel, stars });
  }

  private flushDiscoveries(): void {
    const discoveries = this.pendingDiscoveries;
    this.pendingDiscoveries = [];
    if (!this.scene.isActive() || discoveries.length === 0) return;
    this.showToast(discoveryToastText(discoveries), SYNERGY_LEVEL_STYLE[highestDiscoveryLevel(discoveries)].ink);
  }

  private onDenied(reason: ShiftDenyReason): void {
    const texto = DENY_TEXT[reason];
    if (!texto) return;
    const now = this.time.now;
    if (now - this.lastDenyAt < BALANCE.timeShift.feedbackBloqueioIntervaloMs) return;
    this.lastDenyAt = now;
    this.showToast(texto, INK.perigo);
    this.tweens.add({ targets: this.gizIcon, x: { from: 6, to: 10 }, duration: 40, yoyo: true, repeat: 3, onComplete: () => this.gizIcon.setX(8) });
  }

  private refreshKeyLabels(): void {
    const binds = activeBinds();
    this.timeKeysLabel.setText(`${keysLabel(binds.timeShift)} · aula`.toUpperCase());
    this.swapKeysLabel.setText(`${keysLabel(binds.partySwap)} · trocar`.toUpperCase());
    this.skillKeys = keysLabel(binds.skill);
  }

  private stickyKeysText(): string {
    return stickyKeysTip(activeBinds());
  }

  private showOnboardingHint(hint: OnboardingHint): void {
    if (!this.scene.isActive()) return;
    this.hideOnboardingHint();
    const content = hintContent(hint, activeBinds());
    const at = HINT_POSITION[content.anchor];
    const view = drawKeycapHint(this, at.x, at.y, content, save.data.opcoes.reduzirFlashes);
    const timer = this.time.delayedCall(HINT_VISIBLE_MS, () => this.hideOnboardingHint());
    this.onboardingHint = { hint, view, timer };
  }

  private hideOnboardingHint(): void {
    if (!this.onboardingHint) return;
    this.onboardingHint.timer.remove();
    this.tweens.killTweensOf(this.onboardingHint.view.list);
    this.onboardingHint.view.destroy();
    this.onboardingHint = undefined;
  }

  private showToast(texto: string, color: string = INK.dourado): void {
    this.tweens.killTweensOf(this.toast);
    this.toast.setText(texto).setColor(color).setAlpha(1);
    this.tweens.add({ targets: this.toast, alpha: 0, delay: 1400, duration: 400 });
  }
}
