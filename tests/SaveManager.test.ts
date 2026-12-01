import { describe, expect, it } from 'vitest';
import { SAVE_KEY } from '@/config/constants';
import { SAVE_VERSION, SaveManager, defaultSave, migrate } from '@/core/SaveManager';

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const items = new Map(Object.entries(initial));
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, value),
  };
}

describe('SaveManager synergy journal migration', () => {
  it('moves the discovered pairs of a version 1 save into diario.sinergias', () => {
    const migrated = migrate({ version: 1, estrelas: 12, diario: { morais: ['M01'], duplas: ['S01', 'S02'] } });
    expect(migrated.version).toBe(SAVE_VERSION);
    expect(migrated.estrelas).toBe(12);
    expect(migrated.diario.sinergias).toEqual(['S01', 'S02']);
    expect(migrated.diario.morais).toEqual(['M01']);
    expect('duplas' in migrated.diario).toBe(false);
  });

  it('keeps the synergies of a current save and drops entries that are not ids', () => {
    const migrated = migrate({ version: SAVE_VERSION, diario: { sinergias: ['S14', 7, null] as unknown as string[] } });
    expect(migrated.diario.sinergias).toEqual(['S14']);
  });

  it('starts the card collection empty for an older save and keeps the cards already seen', () => {
    expect(migrate({ version: 1, diario: { morais: [] } }).diario.vilao).toEqual([]);
    const migrated = migrate({ version: SAVE_VERSION, diario: { buffs: ['B01', 3] as unknown as string[], vilao: ['X02'] } });
    expect(migrated.diario.buffs).toEqual(['B01']);
    expect(migrated.diario.vilao).toEqual(['X02']);
  });

  it('starts over when the save version is unknown', () => {
    expect(migrate({ version: 99, estrelas: 500 })).toEqual(defaultSave());
  });

  it('reads an old save from storage and writes it back with the new name', () => {
    const storage = memoryStorage({ [SAVE_KEY]: JSON.stringify({ version: 1, diario: { duplas: ['S03'] } }) });
    const manager = new SaveManager(storage);
    expect(manager.data.diario.sinergias).toEqual(['S03']);
    manager.save();
    const written = JSON.parse(storage.getItem(SAVE_KEY) ?? '{}');
    expect(written.version).toBe(SAVE_VERSION);
    expect(written.diario.sinergias).toEqual(['S03']);
    expect(written.diario.duplas).toBeUndefined();
  });
});

describe('SaveManager accessibility options', () => {
  it('starts with the filters off, two hands and the tutorial hints on', () => {
    const { opcoes, tutorial } = defaultSave();
    expect(opcoes.daltonismo).toBe('nenhum');
    expect(opcoes.umaMao).toBe(false);
    expect(opcoes.dicasTutorial).toBe(true);
    expect(opcoes.hitStop).toBe(true);
    expect(tutorial).toEqual([]);
  });

  it('turns hit-stop on for an older save and keeps a saved choice', () => {
    expect(migrate({ version: 1, opcoes: {} as never }).opcoes.hitStop).toBe(true);
    expect(migrate({ version: SAVE_VERSION, opcoes: { hitStop: false } as never }).opcoes.hitStop).toBe(false);
  });

  it('shows the controls window by default and keeps the choice to hide it', () => {
    expect(migrate({ version: 1, opcoes: {} as never }).opcoes.janelaControles).toBe(true);
    expect(migrate({ version: SAVE_VERSION, opcoes: { janelaControles: false } as never }).opcoes.janelaControles).toBe(false);
    expect(migrate({ version: SAVE_VERSION, opcoes: { janelaControles: 'no' } as never }).opcoes.janelaControles).toBe(true);
  });

  it('drops a hit-stop value that is not true or false', () => {
    expect(migrate({ version: SAVE_VERSION, opcoes: { hitStop: 'no' } as never }).opcoes.hitStop).toBe(true);
  });

  it('fills the new options in an older save and keeps its key changes', () => {
    const migrated = migrate({ version: 1, opcoes: { binds: { attack: ['KeyU'] } } as never });
    expect(migrated.opcoes.daltonismo).toBe('nenhum');
    expect(migrated.opcoes.dicasTutorial).toBe(true);
    expect(migrated.opcoes.binds.attack).toEqual(['KeyU']);
    expect(migrated.opcoes.binds.skill).toEqual(defaultSave().opcoes.binds.skill);
  });

  it('drops an unknown color filter, broken binds and learned hints that are not names', () => {
    const migrated = migrate({
      version: SAVE_VERSION,
      opcoes: { daltonismo: 'sepia', binds: { dash: [] } } as never,
      tutorial: ['move', 4] as never,
    });
    expect(migrated.opcoes.daltonismo).toBe('nenhum');
    expect(migrated.opcoes.binds.dash).toEqual(defaultSave().opcoes.binds.dash);
    expect(migrated.tutorial).toEqual(['move']);
  });
});
