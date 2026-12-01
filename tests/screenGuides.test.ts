import { describe, expect, it } from 'vitest';
import { defaultBinds } from '@/core/keyBindings';
import { autoGuides, GUIDE_RESUME, guideFooter, guidePage, guidesFor, isGuideResume, markSeen, seenKey } from '@/core/screenGuides';
import { defaultSave, migrate } from '@/core/SaveManager';
import { GUIDE_IDS } from '@/data/types';

describe('autoGuides', () => {
  it('opens the guides of a screen the first time the player reaches it', () => {
    expect(autoGuides('combat', [], true)).toEqual(['salas', 'buffs']);
    expect(autoGuides('combat', [seenKey('salas')], true)).toEqual(['buffs']);
  });

  it('stays quiet when tutorial tips are off', () => {
    expect(autoGuides('roulette', [], false)).toEqual([]);
  });

  it('does not open again in a later run once the player has seen it', () => {
    const save = defaultSave();
    markSeen(save.tutorial, autoGuides('combat', save.tutorial, true));
    const reloaded = migrate(JSON.parse(JSON.stringify(save)));
    expect(autoGuides('combat', reloaded.tutorial, true)).toEqual([]);
    expect(autoGuides('boss', reloaded.tutorial, true)).toEqual(['chefe']);
  });

  it('never opens by itself on the pause menu or the options', () => {
    expect(autoGuides('pause', [], true)).toEqual([]);
    expect(autoGuides('options', [], true)).toEqual([]);
  });

  it('keeps every guide reachable from some screen', () => {
    const reachable = new Set((['era', 'roulette', 'cards', 'map', 'combat', 'boss'] as const).flatMap((context) => guidesFor(context)));
    expect([...reachable].sort()).toEqual([...GUIDE_IDS].sort());
  });
});

describe('markSeen', () => {
  it('records each guide once and reports when something changed', () => {
    const seen = ['move'];
    expect(markSeen(seen, ['roleta'])).toBe(true);
    expect(markSeen(seen, ['roleta'])).toBe(false);
    expect(seen).toEqual(['move', 'guia:roleta']);
  });
});

describe('guidePage', () => {
  it('fills the current keys into the text', () => {
    const page = guidePage('salas', defaultBinds());
    expect(page.lines.join(' ')).toContain('L-Shift, T volta para a aula');
    expect(page.lines.join(' ')).toContain('R-Shift, E troca de aluno');
    expect(page.lines.join(' ')).not.toMatch(/\{\w+\}/);
  });

  it('adds the legend of every map circle to the map guide', () => {
    const page = guidePage('mapa', defaultBinds());
    expect(page.lines.some((line) => line.includes('Elite'))).toBe(true);
    expect(page.lines.some((line) => line.includes('Chefe'))).toBe(true);
  });

  it('leaves no placeholder behind in any guide', () => {
    for (const id of GUIDE_IDS) expect(guidePage(id, defaultBinds()).lines.join(' ')).not.toMatch(/\{\w+\}/);
  });
});

describe('guideFooter', () => {
  it('says how to turn the page and counts the pages', () => {
    expect(guideFooter(0, 2, defaultBinds())).toBe('Enter, Espaço ou clique: próxima (1/2)');
    expect(guideFooter(1, 2, defaultBinds())).toBe('Enter, Espaço ou clique: entendi (2/2)');
    expect(guideFooter(0, 1, defaultBinds())).toBe('Enter, Espaço ou clique: entendi');
  });
});

describe('isGuideResume', () => {
  it('tells a resume after closing a guide apart from the return from class', () => {
    expect(isGuideResume(GUIDE_RESUME)).toBe(true);
    expect(isGuideResume(undefined)).toBe(false);
    expect(isGuideResume({ motivo: 'voluntario' })).toBe(false);
  });
});
