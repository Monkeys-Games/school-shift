import Phaser from 'phaser';
import { GAME_HEIGHT, SCENE_KEYS } from '@/config/constants';
import { Subscriptions } from '@/core/EventBus';
import { controlRows, controlsPlacement, hiddenPanelLabel, isControlsSource, panelTitle, topContext, type ControlContext } from '@/core/controlsPanel';
import { loadKeyboardLayout } from '@/core/keyNames';
import { autoGuides, GUIDE_RESUME, guideFooter, guidePage, guidesFor, markSeen } from '@/core/screenGuides';
import { activeBinds, bus, save } from '@/core/services';
import type { GuideId } from '@/data/types';
import { ARENA_BOX } from '@/systems/RoomBuilder';
import { drawControlsPanel, drawHiddenTab } from '@/ui/controlsWindow';
import { setContentSpan } from '@/ui/display';
import { drawGuideCard, type GuideCardView } from '@/ui/guideCard';

const AUTO_GUIDE_DELAY_MS = 500;

interface OpenGuide {
  pages: readonly GuideId[];
  page: number;
  view: GuideCardView;
  paused: Phaser.Scene[];
}

export class ControlsScene extends Phaser.Scene {
  private subs = new Subscriptions();
  private view?: Phaser.GameObjects.Container;
  private context: ControlContext | null = null;
  private contextSince = 0;
  private shownVisible: boolean | null = null;
  private dirty = true;
  private guide?: OpenGuide;
  private resuming = false;

  constructor() {
    super(SCENE_KEYS.controls);
  }

  create(): void {
    this.subs.add(bus.on('input:help', () => this.toggleWindow()));
    this.subs.add(bus.on('input:guide', () => this.onGuideKey()));
    this.subs.add(bus.on('input:confirm', () => this.turnGuidePage()));
    this.subs.add(bus.on('input:pause', () => this.closeGuide()));
    this.subs.add(bus.on('settings:bindsChanged', () => (this.dirty = true)));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.subs.dispose());
    void loadKeyboardLayout().then(() => (this.dirty = true));
  }

  update(time: number): void {
    this.keepOnTop();
    if (this.guide || this.resuming) return;
    const context = this.readContext();
    if (context !== this.context) {
      this.context = context;
      this.contextSince = time;
      this.dirty = true;
    }
    if (this.dirty || this.shownVisible !== save.data.opcoes.janelaControles) this.redraw();
    if (time - this.contextSince >= AUTO_GUIDE_DELAY_MS) this.openAutoGuides();
  }

  private keepOnTop(): void {
    const scenes = this.scene.manager.scenes;
    if (scenes[scenes.length - 1] !== this) this.scene.bringToTop();
  }

  private readContext(): ControlContext | null {
    const below = this.scene.manager.getScenes(true, true).filter((scene) => scene !== this);
    return topContext(below.map((scene) => (isControlsSource(scene) ? scene.controlsContext() : null)));
  }

  private redraw(): void {
    this.dirty = false;
    this.shownVisible = save.data.opcoes.janelaControles;
    this.view?.destroy();
    this.view = undefined;
    if (!this.context) return;
    const place = controlsPlacement(this.context, ARENA_BOX, GAME_HEIGHT);
    setContentSpan(this, place.span);
    const binds = activeBinds();
    this.view = this.shownVisible
      ? drawControlsPanel(this, place, panelTitle(), controlRows(this.context, binds))
      : drawHiddenTab(this, place, hiddenPanelLabel(binds));
  }

  private toggleWindow(): void {
    if (!this.context) return;
    save.data.opcoes.janelaControles = !save.data.opcoes.janelaControles;
    save.save();
  }

  private openAutoGuides(): void {
    const pages = autoGuides(this.context, save.data.tutorial, save.data.opcoes.dicasTutorial);
    if (pages.length > 0) this.openGuide(pages);
  }

  private onGuideKey(): void {
    if (this.guide) return this.closeGuide();
    const pages = guidesFor(this.context);
    if (pages.length > 0) this.openGuide(pages);
  }

  private openGuide(pages: readonly GuideId[]): void {
    if (markSeen(save.data.tutorial, pages)) save.save();
    const paused = this.scene.manager.getScenes(true).filter((scene) => scene !== this);
    for (const scene of paused) scene.scene.pause();
    this.guide = { pages, page: 0, view: this.drawPage(pages, 0), paused };
  }

  private drawPage(pages: readonly GuideId[], page: number): GuideCardView {
    const binds = activeBinds();
    const camera = this.cameras.main;
    const center = { x: camera.scrollX + camera.width / 2, y: camera.scrollY + camera.height / 2 };
    const view = drawGuideCard(this, center, guidePage(pages[page], binds), guideFooter(page, pages.length, binds), save.data.opcoes.reduzirFlashes);
    let pressedOnCard = false;
    view.dim.on('pointerdown', () => (pressedOnCard = true));
    view.dim.on('pointerup', () => pressedOnCard && this.turnGuidePage());
    return view;
  }

  private turnGuidePage(): void {
    const guide = this.guide;
    if (!guide) return;
    if (guide.page >= guide.pages.length - 1) return this.closeGuide();
    guide.view.container.destroy();
    guide.page += 1;
    guide.view = this.drawPage(guide.pages, guide.page);
  }

  private closeGuide(): void {
    const guide = this.guide;
    if (!guide) return;
    this.guide = undefined;
    guide.view.container.destroy();
    this.resuming = true;
    this.time.delayedCall(0, () => {
      this.resuming = false;
      for (const scene of guide.paused) if (scene.scene.isPaused()) this.scene.resume(scene.scene.key, GUIDE_RESUME);
    });
  }
}
