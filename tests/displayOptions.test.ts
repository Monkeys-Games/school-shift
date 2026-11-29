import { describe, expect, it } from 'vitest';
import { computeLayout, MAX_BACK_W } from '@/core/displayLayout';
import { OPTIONS, bindHint, bindSlots, bindValueLabel, optionValueLabel, optionsOf, sliderFraction, stepOption, OPTION_TABS, type BindOption, type SliderOption } from '@/config/options';
import { defaultSave, migrate } from '@/core/SaveManager';

describe('computeLayout', () => {
  it('fills the whole window with an integer zoom so pixel art stays sharp', () => {
    const l = computeLayout({ w: 1366, h: 768 }, 1, 'preencher', 'alta');
    expect([l.backW, l.backH]).toEqual([1366, 768]);
    expect([l.cssW, l.cssH]).toEqual([1366, 768]);
    expect(l.zoom).toBe(2);
  });

  it('keeps the zoom integer on wide screens and shows more of the room surroundings', () => {
    const l = computeLayout({ w: 2560, h: 1080 }, 1, 'preencher', 'alta');
    expect(l.zoom).toBe(3);
    expect(l.backW / l.zoom).toBeGreaterThan(640);
  });

  it('limits huge screens with a whole-number downscale', () => {
    const l = computeLayout({ w: 3840, h: 2160 }, 2, 'preencher', 'alta');
    expect(l.backW).toBeLessThanOrEqual(MAX_BACK_W);
    expect(l.cssW).toBe(3840);
    expect(Number.isInteger((l.cssW * 2) / l.backW)).toBe(true);
    expect(Number.isInteger(l.zoom)).toBe(true);
  });

  it('inteira: escala inteira em pixels do aparelho', () => {
    const l = computeLayout({ w: 1366, h: 768 }, 1, 'inteira', 'alta');
    expect(l.zoom).toBe(2);
    expect(l.cssW).toBe(1280);
    const hi = computeLayout({ w: 1280, h: 720 }, 1.5, 'inteira', 'alta');
    expect(hi.cssW * 1.5).toBe(640 * 3);
  });

  it('keeps the retro view at 640x360 so the whole arena and the HUD fit', () => {
    const l = computeLayout({ w: 1920, h: 1080 }, 1, 'preencher', 'retro');
    expect([l.backW, l.backH, l.zoom]).toEqual([640, 360, 1]);
  });

  it('shrinks the zoom below 1 only when the window is smaller than the room, so the room stays whole', () => {
    const l = computeLayout({ w: 375, h: 812 }, 1, 'preencher', 'alta');
    expect([l.backW, l.backH]).toEqual([375, 812]);
    expect(l.zoom).toBeCloseTo(375 / 640);
    expect(l.backW / l.zoom).toBeCloseTo(640);
  });
});

describe('opções', () => {
  it('toda aba tem pelo menos uma opção e ids são únicos', () => {
    for (const t of OPTION_TABS) expect(optionsOf(t.id).length).toBeGreaterThan(0);
    expect(new Set(OPTIONS.map((o) => o.id)).size).toBe(OPTIONS.length);
  });

  it('choice dá a volta, toggle inverte, slider respeita limites', () => {
    const o = defaultSave().opcoes;
    const escala = OPTIONS.find((d) => d.id === 'video.escala')!;
    stepOption(escala, o, 1);
    expect(o.video.escala).toBe('inteira');
    stepOption(escala, o, 1);
    expect(o.video.escala).toBe('preencher');

    const fps = OPTIONS.find((d) => d.id === 'video.fps')!;
    stepOption(fps, o, 1);
    expect(o.video.mostrarFps).toBe(true);

    const geral = OPTIONS.find((d) => d.id === 'audio.geral')!;
    expect(stepOption(geral, o, 1)).toBe(false); // já em 100%
    stepOption(geral, o, -1);
    expect(o.volume.geral).toBe(0.9);
    expect(optionValueLabel(geral, o)).toContain('90%');
  });

  it('save antigo sem vídeo/tremor ganha os padrões', () => {
    const antigo = { version: 1, opcoes: { reduzirFlashes: true, volume: { musica: 0.5, sfx: 1 } } };
    const m = migrate(antigo as never);
    expect(m.opcoes.video.escala).toBe('preencher');
    expect(m.opcoes.tremorTela).toBe(true);
    expect(m.opcoes.volume).toEqual({ geral: 1, musica: 0.5, sfx: 1 });
    expect(m.opcoes.reduzirFlashes).toBe(true);
  });
});

describe('accessibility and controls options (A-14)', () => {
  const find = (id: string) => OPTIONS.find((option) => option.id === id)!;

  it('every rebindable action has a row in the Controls tab, plus the pause and restore', () => {
    const ids = optionsOf('controles').map((option) => option.id);
    expect(ids).toContain('bind.timeShift');
    expect(ids).toContain('bind.partySwap');
    expect(ids.some((id) => id.startsWith('bind.hero'))).toBe(false);
    expect(ids).toContain('bind.pause');
    expect(ids.at(-1)).toBe('bind.restaurar');
  });

  it('shows both keys and marks the slot being edited', () => {
    const o = defaultSave().opcoes;
    const row = find('bind.dash') as BindOption;
    expect(optionValueLabel(row, o)).toBe('Espaço / L');
    expect(bindValueLabel(row, o, 1, false)).toBe('Espaço / [L]');
    expect(bindValueLabel(row, o, 0, true)).toBe('[...] / L');
    expect(bindValueLabel(find('bind.attack') as BindOption, o, 1, false)).toBe('J / [-]');
  });

  it('describes each key slot so the menu can draw it as a keycap', () => {
    const o = defaultSave().opcoes;
    expect(bindSlots(find('bind.dash') as BindOption, o, 1, false)).toEqual([
      { label: 'Espaço', selected: false, empty: false },
      { label: 'L', selected: true, empty: false },
    ]);
    expect(bindSlots(find('bind.attack') as BindOption, o, null, false)[1]).toEqual({ label: '-', selected: false, empty: true });
    expect(bindSlots(find('bind.attack') as BindOption, o, 1, true)[1]).toEqual({ label: '...', selected: true, empty: false });
  });

  it('turns a volume into the filled share of the chalk bar', () => {
    const o = defaultSave().opcoes;
    const geral = find('audio.geral') as SliderOption;
    geral.set(o, 0.9);
    expect(sliderFraction(geral, o)).toBeCloseTo(0.9);
    geral.set(o, 0);
    expect(sliderFraction(geral, o)).toBe(0);
  });

  it('shows the one-hand keys and explains why they are locked', () => {
    const o = defaultSave().opcoes;
    o.umaMao = true;
    const row = find('bind.timeShift') as BindOption;
    expect(optionValueLabel(row, o)).toBe('Q / -');
    expect(bindHint(row, o)).toContain('modo uma mão');
    expect(bindHint(find('bind.moveUp') as BindOption, o)).not.toContain('modo uma mão');
  });

  it('cycles the color filter through the three types and back to off', () => {
    const o = defaultSave().opcoes;
    const filter = find('acess.daltonismo');
    const seen = [1, 2, 3, 4].map(() => (stepOption(filter, o, 1), o.daltonismo));
    expect(seen).toEqual(['protanopia', 'deuteranopia', 'tritanopia', 'nenhum']);
  });

  it('toggles the one-hand mode and the tutorial hints', () => {
    const o = defaultSave().opcoes;
    stepOption(find('acess.umaMao'), o, 1);
    stepOption(find('acess.dicas'), o, 1);
    expect([o.umaMao, o.dicasTutorial]).toEqual([true, false]);
    expect(find('acess.umaMao').efeito).toBe('binds');
  });
});
