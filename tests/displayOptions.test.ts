import { describe, expect, it } from 'vitest';
import { computeLayout, MAX_BACK_W } from '@/core/displayLayout';
import { OPTIONS, optionValueLabel, optionsOf, stepOption, OPTION_TABS } from '@/config/options';
import { defaultSave, migrate } from '@/core/SaveManager';

describe('computeLayout', () => {
  it('preencher + alta: canvas na resolução nativa, 16:9, zoom fracionário', () => {
    const l = computeLayout({ w: 1366, h: 768 }, 1, 'preencher', 'alta');
    expect(l.backW % 16).toBe(0);
    expect(l.cssW).toBe(l.backW); // 1:1, sem re-escala do navegador
    expect(l.cssW).toBeLessThanOrEqual(1366);
    expect(l.backH).toBe((l.backW * 270) / 480);
    expect(l.zoom).toBeCloseTo(l.backW / 480);
  });

  it('considera o devicePixelRatio e limita telas enormes', () => {
    const l = computeLayout({ w: 3840, h: 2160 }, 2, 'preencher', 'alta');
    expect(l.backW).toBeLessThanOrEqual(MAX_BACK_W);
    expect(l.cssW).toBe(3840);
  });

  it('inteira: escala inteira em pixels do aparelho', () => {
    const l = computeLayout({ w: 1366, h: 768 }, 1, 'inteira', 'alta');
    expect(l.zoom).toBe(2);
    expect(l.cssW).toBe(960);
    const hi = computeLayout({ w: 1280, h: 720 }, 1.5, 'inteira', 'alta');
    expect(hi.cssW * 1.5).toBe(480 * 4); // 1920 pixels reais = ×4 exato
  });

  it('retro mantém 480×270', () => {
    const l = computeLayout({ w: 1920, h: 1080 }, 1, 'preencher', 'retro');
    expect([l.backW, l.backH, l.zoom]).toEqual([480, 270, 1]);
  });

  it('janela minúscula nunca fica abaixo de 480 desenhados', () => {
    const l = computeLayout({ w: 200, h: 100 }, 1, 'preencher', 'alta');
    expect(l.backW).toBe(480);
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
