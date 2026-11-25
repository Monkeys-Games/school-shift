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
