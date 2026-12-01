import Phaser from 'phaser';
import { BALANCE } from '@/config/balance';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS, type Era } from '@/config/constants';
import { Subscriptions } from '@/core/EventBus';
import type { ShiftDenyReason } from '@/core/events';
import { formatSeconds } from '@/core/numberFormat';
import { keysLabel } from '@/core/keyNames';
import type { OnboardingHint } from '@/core/onboarding';
import { hintContent, stickyKeysTip, type HintAnchor } from '@/core/onboardingHints';
import { activeBinds, bus, save, session, type Session } from '@/core/services';
import { fillTemplate } from '@/core/textTemplate';
import { buff, ENEMY_BUFFS, hero, LINES } from '@/data/content';
import type { HeroId, SynergyLevel } from '@/data/types';
import { discoveryToastText, highestDiscoveryLevel, type SynergyDiscovery } from '@/core/synergyJournal';
import { relogio } from '@/ui/clock';
import { framedSpan, hudRegions, type Rect } from '@/core/hudLayout';
import { hiddenTilesLabel, MAX_BUFF_TILES, PARTY_BUFFS_TITLE, stackedTiles, timedBuffLines, VILLAIN_TITLE } from '@/core/hudLists';
import { BuffGrid, type BuffTileEntry } from '@/ui/buffGrid';
import { ARENA_BOX } from '@/systems/RoomBuilder';
import { setContentSpan } from '@/ui/display';
import { PartyBar, type SlotView } from '@/ui/partyBar';
import { drawKeycapHint } from '@/ui/keycapHint';
import { showMoralBalloon } from '@/ui/moralBalloon';
import { SYNERGY_LEVEL_STYLE } from '@/ui/synergyFeedback';
import { chalkText, INK } from '@/ui/text';
import { tr } from '@/core/i18n';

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
  gizInsuficiente: tr('Giz insuficiente'),
  arenaChefe: tr('Não dá pra sair da arena do chefe!'),
};

const REGIONS = hudRegions(ARENA_BOX);
const GIZ_BAR_WIDTH = 52;
const GIZ_BAR_HEIGHT = 6;
const PANEL_PADDING = 3;
const STRIP_INSET = 1;
const STRIP_KEY_SEPARATOR = '/';
const GIZ_ICON_X = REGIONS.timeBlock.x + PANEL_PADDING;
const GIZ_ICON_SHAKE = 2;
const PANEL_CORNER = 6;
const LIST_GAP = 10;
const LIST_ROW_GAP = 2;
const HUD_ATLAS = 'atlas:hud';
const MORAL_BALLOON_ANCHOR = { x: GAME_WIDTH / 2, y: 92 } as const;
const MORAL_BALLOON_DEPTH = 90;
const ACTION_LINES = LINES.acao;

export class HudScene extends Phaser.Scene {
  private s!: Session;
  private subs = new Subscriptions();
  private gizBar!: Phaser.GameObjects.Rectangle;
  private gizLabel!: Phaser.GameObjects.Text;
  private gizIcon!: Phaser.GameObjects.Text;
  private info!: Phaser.GameObjects.Text;
  private villainTitle!: Phaser.GameObjects.Text;
  private villainGrid!: BuffGrid;
  private villainHidden!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;
  private party!: PartyBar;
  private panels: { panel: Phaser.GameObjects.NineSlice; parts: () => Phaser.GameObjects.Components.GetBounds[] }[] = [];
  private stripPanels: Phaser.GameObjects.NineSlice[] = [];
  private habilidade!: Phaser.GameObjects.Text;
  private partyBuffs!: Phaser.GameObjects.Text;
  private partyTitle!: Phaser.GameObjects.Text;
  private buffGrid!: BuffGrid;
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
    this.panels = [];
    this.stripPanels = [];
    setContentSpan(this, framedSpan(ARENA_BOX));
    this.pendingDiscoveries = [];
    this.onboardingHint = undefined;
    this.moralBalloon = undefined;

    const left = REGIONS.leftColumn;
    const right = REGIONS.rightColumn;
    const time = REGIONS.timeBlock;
    const skill = REGIONS.skillBlock;
    const infoPanel = this.makePanel();
    const villainPanel = this.makePanel();
    const buffsPanel = this.makePanel();
    const timePanel = this.makePanel();
    const skillPanel = this.makePanel();
    this.info = chalkText(this, left.x, left.y, '', { size: 7 }).setWordWrapWidth(left.width);
    this.villainTitle = chalkText(this, left.x, left.y, '', { size: 7, color: INK.perigo });
    this.villainGrid = new BuffGrid(this, COLORS.perigo);
    this.villainHidden = chalkText(this, left.x, left.y, '', { size: 7, color: INK.perigo });
    this.partyTitle = chalkText(this, right.x, right.y, '', { size: 7, color: INK.dourado });
    this.buffGrid = new BuffGrid(this);
    this.partyBuffs = chalkText(this, right.x, right.y, '', { size: 7, color: INK.dourado }).setWordWrapWidth(right.width);

    this.gizIcon = chalkText(this, GIZ_ICON_X, time.y + STRIP_INSET, '◷', { size: 8 });
    this.timeKeysLabel = chalkText(this, time.x + 14, time.y + STRIP_INSET + 1, '', { size: 6, color: INK.apagado });
    const barY = time.y + time.height - GIZ_BAR_HEIGHT - STRIP_INSET;
    this.add.rectangle(time.x + PANEL_PADDING, barY, GIZ_BAR_WIDTH + 2, GIZ_BAR_HEIGHT + 2, 0x000000, 0.6).setOrigin(0, 0.5).setStrokeStyle(1, COLORS.giz);
    this.gizBar = this.add.rectangle(time.x + PANEL_PADDING + 1, barY, 0, GIZ_BAR_HEIGHT, COLORS.giz).setOrigin(0, 0.5);
    this.gizLabel = chalkText(this, time.x + PANEL_PADDING + GIZ_BAR_WIDTH + 5, barY, '', { size: 7 }).setOrigin(0, 0.5);

    this.party = new PartyBar(this, BALANCE.party.tamanho);
    this.habilidade = chalkText(this, skill.x + skill.width - PANEL_PADDING, skill.y + STRIP_INSET, '', { size: 6, color: INK.azul, align: 'right' }).setOrigin(1, 0);
    this.swapKeysLabel = chalkText(this, skill.x + skill.width - PANEL_PADDING, skill.y + skill.height - STRIP_INSET, '', { size: 6, color: INK.apagado }).setOrigin(1, 1);

    this.panels = [
      { panel: infoPanel, parts: () => [this.info] },
      { panel: villainPanel, parts: () => [this.villainTitle, this.villainGrid.area, this.villainHidden] },
      { panel: buffsPanel, parts: () => [this.partyTitle, this.buffGrid.area, this.partyBuffs] },
    ];
    this.stripPanels = [placePanel(timePanel, time), placePanel(skillPanel, skill)];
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
    this.gizBar.width = GIZ_BAR_WIDTH * pct;
    const cheio = giz.cheio;
    this.gizBar.setFillStyle(cheio ? COLORS.dourado : COLORS.giz);
    this.gizLabel.setText(cheio ? tr('PRONTO!') : `${run.giz}`);
    this.gizLabel.setColor(cheio ? INK.dourado : INK.giz);
    this.gizLabel.setAlpha(cheio ? 0.6 + 0.4 * Math.sin(time / 120) : 1);

    const ativoId = run.party[run.ativo];
    const resto = run.heroes[ativoId].habilidadeProntaEm - time;
    const nome = hero(ativoId).habilidade.nome;
    const livres = party.trocasLivres > 0 ? ` · ${fillTemplate(ACTION_LINES.refraoCurto, { trocas: party.trocasLivres })}` : '';
    this.habilidade.setText(`${this.skillKeys} · ${nome}\n${resto > 0 ? formatSeconds(resto) : tr('pronta ✓')}${livres}`);
    this.habilidade.setColor(resto > 0 ? INK.apagado : INK.azul);

    const cd = party.cooldownRestante(time);
    const cooldownRatio = Math.min(1, cd / BALANCE.partySwap.cdGlobalMs);
    const views: SlotView[] = run.party.map((id, i) => {
      const h = run.heroes[id];
      return { id, hp: h.hp, hpMax: h.hpMax, active: i === run.ativo, onCooldown: i !== run.ativo && cd > 0, cooldownRatio, entradaReady: time >= h.entradaProntaEm };
    });
    const era: Era = run.era ?? 'PASSADO';
    this.party.update(views, era, REGIONS.partyStrip);

    const eraName = era === 'FUTURO' ? 'Neo-Aurora' : 'Aurora';
    const camada = run.camada >= 6 ? tr('chefe') : fillTemplate(tr('camada {n}/5'), { n: run.camada });
    this.info.setText([fillTemplate(tr('Cap. {n}'), { n: run.capitulo }), eraName, camada, `◷ ${relogio(run.capitulo, run.camada)}`, fillTemplate(tr('notas {n}'), { n: run.notas })].join('\n'));

    this.updateVillainBuffs();
    this.updatePartyBuffs();
    this.fitPanels(era);
  }

  private updateVillainBuffs(): void {
    const left = REGIONS.leftColumn;
    const tiles = stackedTiles(
      this.s.run.enemyBuffs.flatMap(({ id }) => {
        const def = ENEMY_BUFFS.find((e) => e.id === id);
        return def ? [{ id, tag: def.tag }] : [];
      }),
    );
    const top = this.info.y + this.info.height + LIST_GAP;
    this.villainTitle.setY(top).setText(tiles.length > 0 ? VILLAIN_TITLE : '');
    const gridTop = top + (tiles.length > 0 ? this.villainTitle.height + LIST_ROW_GAP : 0);
    const gridHeight = this.villainGrid.update(tiles.slice(0, MAX_BUFF_TILES), left.x, gridTop, left.width);
    this.villainHidden.setY(gridTop + gridHeight + LIST_ROW_GAP).setText(hiddenTilesLabel(tiles.length));
  }

  private updatePartyBuffs(): void {
    const right = REGIONS.rightColumn;
    const permanent = Object.entries(this.s.run.buffs).flatMap(([id, pilhas]): BuffTileEntry[] => {
      const def = buff(id);
      return def ? [{ id, tag: def.tag, pilhas }] : [];
    });
    const timed = timedBuffLines(this.s.buffs.temporariosAtivos());
    const hasBuffs = permanent.length > 0 || timed.length > 0;
    this.partyTitle.setText(hasBuffs ? PARTY_BUFFS_TITLE : '');
    const gridTop = right.y + (hasBuffs ? this.partyTitle.height + LIST_ROW_GAP : 0);
    const gridHeight = this.buffGrid.update(permanent.slice(0, MAX_BUFF_TILES), right.x, gridTop, right.width);
    const below = [hiddenTilesLabel(permanent.length), ...timed].filter((line) => line !== '');
    this.partyBuffs.setY(gridTop + gridHeight + (gridHeight > 0 ? LIST_ROW_GAP : 0)).setText(below.join('\n'));
  }

  private makePanel(): Phaser.GameObjects.NineSlice {
    return this.add.nineslice(0, 0, HUD_ATLAS, 'hud_panel_passado', 24, 24, PANEL_CORNER, PANEL_CORNER, PANEL_CORNER, PANEL_CORNER).setOrigin(0, 0);
  }

  private fitPanels(era: Era): void {
    const frame = `hud_panel_${era === 'FUTURO' ? 'futuro' : 'passado'}`;
    for (const { panel, parts } of this.panels) wrapPanel(panel, frame, parts());
    for (const panel of this.stripPanels) panel.setFrame(frame);
  }

  private linkPortraits(heroes: readonly HeroId[], level: SynergyLevel): void {
    if (!this.scene.isActive()) return;
    const points = heroes
      .map((id) => this.party.anchor(this.s.run.party.indexOf(id)))
      .filter((point): point is Phaser.Math.Vector2 => point !== undefined);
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
    this.tweens.add({
      targets: this.gizIcon,
      x: { from: GIZ_ICON_X - GIZ_ICON_SHAKE, to: GIZ_ICON_X + GIZ_ICON_SHAKE },
      duration: 40,
      yoyo: true,
      repeat: 3,
      onComplete: () => this.gizIcon.active && this.gizIcon.setX(GIZ_ICON_X),
    });
  }

  private refreshKeyLabels(): void {
    const binds = activeBinds();
    this.timeKeysLabel.setText(`${keysLabel(binds.timeShift, STRIP_KEY_SEPARATOR)} · ${tr('aula')}`.toUpperCase());
    this.swapKeysLabel.setText(`${keysLabel(binds.partySwap, STRIP_KEY_SEPARATOR)} · ${tr('trocar')}`.toUpperCase());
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

function placePanel(panel: Phaser.GameObjects.NineSlice, region: Rect): Phaser.GameObjects.NineSlice {
  return panel.setPosition(region.x, region.y).setSize(region.width, region.height);
}

function wrapPanel(panel: Phaser.GameObjects.NineSlice, frame: string, parts: Phaser.GameObjects.Components.GetBounds[]): void {
  const bounds = parts.filter((part) => !isEmptyText(part)).map((part) => part.getBounds());
  if (bounds.length === 0) {
    panel.setVisible(false);
    return;
  }
  const box: Rect = bounds.reduce((acc, b) => Phaser.Geom.Rectangle.Union(acc, b, acc), Phaser.Geom.Rectangle.Clone(bounds[0]));
  panel.setFrame(frame).setVisible(true).setPosition(Math.floor(box.x - PANEL_PADDING), Math.floor(box.y - PANEL_PADDING));
  panel.setSize(Math.ceil(box.width + PANEL_PADDING * 2), Math.ceil(box.height + PANEL_PADDING * 2));
}

function isEmptyText(part: Phaser.GameObjects.Components.GetBounds): boolean {
  if (part instanceof Phaser.GameObjects.Rectangle) return !part.visible;
  return part instanceof Phaser.GameObjects.Text && part.text === '';
}
