import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { RARIDADE_INFO, TAG_INFO } from '@/config/constants';
import { decimalSeparator, DEFAULT_LOCALE, localeFromSave, localizeTree, translatableTexts, translator } from '@/core/locale';
import { defaultSave, migrate } from '@/core/SaveManager';
import english from '@/data/i18n/en.json';
import { OPTIONS } from '@/config/options';

const DICTIONARY: Record<string, string> = english;
const DATA_DIR = path.resolve('src/data');
const SOURCE_DIR = path.resolve('src');
const PLACEHOLDER = /\{[a-z]+\}/gi;
const KEYWORD_MARK = /__/g;
const TR_LITERAL = /\btr\('((?:[^'\\]|\\.)*)'\)/g;

function dataFiles(): string[] {
  const top = fs.readdirSync(DATA_DIR).filter((name) => name.endsWith('.json'));
  const scenes = fs.readdirSync(path.join(DATA_DIR, 'scenes')).map((name) => path.join('scenes', name));
  return [...top, ...scenes].map((name) => path.join(DATA_DIR, name));
}

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return entry.name.endsWith('.ts') ? [full] : [];
  });
}

function sortedMatches(text: string, pattern: RegExp): string[] {
  return [...text.matchAll(pattern)].map((match) => match[0]).sort();
}

describe('English dictionary', () => {
  it('translates every player-facing text in the data files', () => {
    const missing = dataFiles().flatMap((file) => translatableTexts(JSON.parse(fs.readFileSync(file, 'utf8')))).filter((text) => !(text in DICTIONARY));
    expect([...new Set(missing)]).toEqual([]);
  });

  it('translates every literal passed to tr() in the code', () => {
    const missing = sourceFiles(SOURCE_DIR).flatMap((file) =>
      [...fs.readFileSync(file, 'utf8').matchAll(TR_LITERAL)].map((match) => match[1].replace(/\\'/g, "'")).filter((text) => !(text in DICTIONARY)),
    );
    expect(missing).toEqual([]);
  });

  it('translates the tag and rarity names', () => {
    const names = [...Object.values(TAG_INFO).flatMap((info) => [info.nome, info.materia]), ...Object.values(RARIDADE_INFO).map((info) => info.nome)];
    expect(names.filter((name) => !(name in DICTIONARY))).toEqual([]);
  });

  it('keeps the same placeholders and keyword marks in every translation', () => {
    const broken = Object.entries(DICTIONARY).filter(
      ([pt, en]) => sortedMatches(pt, PLACEHOLDER).join() !== sortedMatches(en, PLACEHOLDER).join() || sortedMatches(pt, KEYWORD_MARK).length !== sortedMatches(en, KEYWORD_MARK).length,
    );
    expect(broken).toEqual([]);
  });
});

describe('translator', () => {
  const dictionary = { Turma: 'Class' };

  it('keeps Portuguese as it is', () => {
    expect(translator('pt', dictionary)('Turma')).toBe('Turma');
  });

  it('uses the English text and falls back to the original when it is missing', () => {
    const translate = translator('en', dictionary);
    expect(translate('Turma')).toBe('Class');
    expect(translate('Sem tradução')).toBe('Sem tradução');
  });

  it('translates content but leaves ids and vocabulary keys untouched', () => {
    const content = { id: 'Turma', tag: 'Turma', nome: 'Turma', lista: [{ descricao: 'Turma', raridade: 'Turma' }] };
    expect(localizeTree(content, translator('en', dictionary))).toEqual({ id: 'Turma', tag: 'Turma', nome: 'Class', lista: [{ descricao: 'Class', raridade: 'Turma' }] });
  });
});

describe('saved language', () => {
  it('starts in English', () => {
    expect(DEFAULT_LOCALE).toBe('en');
    expect(defaultSave().opcoes.idioma).toBe('en');
    expect(localeFromSave(null)).toBe('en');
  });

  it('reads the language chosen in the options', () => {
    const saved = JSON.stringify({ opcoes: { idioma: 'pt' } });
    expect(localeFromSave(saved)).toBe('pt');
  });

  it('falls back to English for a broken or unknown save', () => {
    expect(localeFromSave('{not json')).toBe('en');
    expect(localeFromSave(JSON.stringify({ opcoes: { idioma: 'fr' } }))).toBe('en');
  });

  it('drops an unknown language from an old save', () => {
    const save = migrate({ version: 2, opcoes: { ...defaultSave().opcoes, idioma: 'xx' as 'en' } });
    expect(save.opcoes.idioma).toBe('en');
  });

  it('uses a decimal point in English and a comma in Portuguese', () => {
    expect(decimalSeparator('en')).toBe('.');
    expect(decimalSeparator('pt')).toBe(',');
  });
});

describe('language option', () => {
  it('names the language option in the language the game is in', () => {
    const label = OPTIONS.find((option) => option.id === 'geral.idioma')?.label ?? '';
    expect(label).toBe('Idioma');
    expect(translator('en', DICTIONARY)(label)).toBe('Language');
  });
});
