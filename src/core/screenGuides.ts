import type { Binds } from '@/config/binds';
import { MAP_TEXTS, TUTORIAL_TEXTS } from '@/data/content';
import type { GuideId } from '@/data/types';
import { NODE_ICONS, NODE_TYPES } from '@/systems/MapGenerator';
import { CONTEXT_GUIDES, keySourceLabel, type ControlContext } from './controlsPanel';
import { fillTemplate } from './textTemplate';

export interface GuidePage {
  id: GuideId;
  title: string;
  lines: string[];
}

const GUIDES = TUTORIAL_TEXTS.guias;
const SEEN_PREFIX = 'guia:';
const NO_AUTO_GUIDE: readonly ControlContext[] = ['pause', 'options'];

export const GUIDE_RESUME = { fromGuide: true } as const;

export function isGuideResume(data: unknown): boolean {
  return typeof data === 'object' && data !== null && 'fromGuide' in data;
}

export function seenKey(id: GuideId): string {
  return `${SEEN_PREFIX}${id}`;
}

export function guidesFor(context: ControlContext | null): readonly GuideId[] {
  return context ? CONTEXT_GUIDES[context] : [];
}

export function autoGuides(context: ControlContext | null, seen: readonly string[], enabled: boolean): GuideId[] {
  if (!enabled || !context || NO_AUTO_GUIDE.includes(context)) return [];
  return guidesFor(context).filter((id) => !seen.includes(seenKey(id)));
}

export function markSeen(seen: string[], ids: readonly GuideId[]): boolean {
  const fresh = ids.map(seenKey).filter((key) => !seen.includes(key));
  seen.push(...fresh);
  return fresh.length > 0;
}

function keyValues(binds: Binds): Record<string, string> {
  return {
    opcoes: keySourceLabel({ kind: 'range', actions: ['option1', 'option2', 'option3'] }, binds),
    frear: keySourceLabel({ kind: 'shiftFirst', action: 'brake' }, binds),
    lados: keySourceLabel({ kind: 'group', actions: ['moveLeft', 'moveRight'] }, binds),
    confirmar: keySourceLabel({ kind: 'single', action: 'confirm' }, binds),
    aula: keySourceLabel({ kind: 'single', action: 'timeShift' }, binds),
    troca: keySourceLabel({ kind: 'single', action: 'partySwap' }, binds),
  };
}

export function mapLegend(): string[] {
  return NODE_TYPES.map((type) => `${NODE_ICONS[type]} ${MAP_TEXTS.nos[type].nome}: ${MAP_TEXTS.nos[type].descricao}`);
}

export function guidePage(id: GuideId, binds: Binds): GuidePage {
  const text = GUIDES[id];
  const values = keyValues(binds);
  const lines = text.linhas.map((line) => fillTemplate(line, values));
  return { id, title: text.titulo, lines: id === 'mapa' ? [...lines, ...mapLegend()] : lines };
}

export function guideFooter(page: number, total: number, binds: Binds): string {
  const template = page < total - 1 ? GUIDES.rodapeProxima : GUIDES.rodape;
  const footer = fillTemplate(template, { teclas: keySourceLabel({ kind: 'single', action: 'confirm' }, binds) });
  return total > 1 ? `${footer} (${page + 1}/${total})` : footer;
}
