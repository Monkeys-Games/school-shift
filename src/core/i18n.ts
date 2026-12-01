import { SAVE_KEY } from '@/config/constants';
import { localeFromSave, localizeTree, translator, type Dictionary, type Locale, type Translate } from '@/core/locale';
import english from '@/data/i18n/en.json';

const ENGLISH: Dictionary = english;

function storedLocale(): Locale {
  try {
    return localeFromSave(globalThis.localStorage?.getItem(SAVE_KEY) ?? null);
  } catch {
    return localeFromSave(null);
  }
}

let current: Locale = storedLocale();
let translate: Translate = translator(current, ENGLISH);

export function currentLocale(): Locale {
  return current;
}

export function setLocale(locale: Locale): void {
  current = locale;
  translate = translator(locale, ENGLISH);
}

export function tr(text: string): string {
  return translate(text);
}

export function localized<T>(content: T): T {
  return localizeTree(content, translate);
}
