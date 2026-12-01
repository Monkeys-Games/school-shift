export const LOCALES = ['en', 'pt'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';
export const LOCALE_NAMES: Record<Locale, string> = { en: 'English', pt: 'Português' };

export type Dictionary = Readonly<Record<string, string>>;
export type Translate = (text: string) => string;

const UNTRANSLATED_KEYS: ReadonlySet<string> = new Set([
  'id',
  'comportamento',
  'tag',
  'raridade',
  'gatilho',
  'tipo',
  'stat',
  'op',
  'condicao',
  'escopo',
  'alvo',
  'quando',
  'tagFavorita',
  'cor',
  'revelar',
  'icone',
  'nivel',
  'corrente',
  'era',
  'moral',
  'layout',
]);

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

export function translator(locale: Locale, dictionary: Dictionary): Translate {
  if (locale === 'pt') return (text) => text;
  return (text) => dictionary[text] ?? text;
}

export function isTranslatableKey(key: string): boolean {
  return !UNTRANSLATED_KEYS.has(key);
}

export function localizeTree<T>(value: T, translate: Translate, key = ''): T {
  if (typeof value === 'string') return (isTranslatableKey(key) ? translate(value) : value) as T;
  if (Array.isArray(value)) return value.map((item) => localizeTree(item, translate, key)) as T;
  if (value === null || typeof value !== 'object') return value;
  const entries = Object.entries(value).map(([childKey, child]) => [childKey, localizeTree(child, translate, childKey)]);
  return Object.fromEntries(entries) as T;
}

export function translatableTexts(value: unknown, key = ''): string[] {
  if (typeof value === 'string') return isTranslatableKey(key) && /\p{L}/u.test(value) ? [value] : [];
  if (Array.isArray(value)) return value.flatMap((item) => translatableTexts(item, key));
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([childKey, child]) => translatableTexts(child, childKey));
}

export function localeFromSave(raw: string | null): Locale {
  if (!raw) return DEFAULT_LOCALE;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || !('opcoes' in parsed)) return DEFAULT_LOCALE;
    const options: unknown = parsed.opcoes;
    if (typeof options !== 'object' || options === null || !('idioma' in options)) return DEFAULT_LOCALE;
    return isLocale(options.idioma) ? options.idioma : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

export function decimalSeparator(locale: Locale): string {
  return locale === 'pt' ? ',' : '.';
}
