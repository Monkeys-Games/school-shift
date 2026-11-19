// GDD 15.3 — PRNG com seed e streams nomeados (mulberry32 + hash FNV-1a).
// Um stream por assunto, para que uma escolha diferente do jogador não "desalinhe" o resto da run.
// Uso: rng.stream('map:cap1'), rng.stream('roleta'), rng.stream('spawn:cap2:c3'), rng.stream('loot')

export type RandomFn = () => number;

export function hash(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function mulberry32(a: number): RandomFn {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rng {
  private streams = new Map<string, RandomFn>();
  constructor(readonly seed: string) {}

  stream(name: string): RandomFn {
    let s = this.streams.get(name);
    if (!s) {
      s = mulberry32(hash(`${this.seed}:${name}`));
      this.streams.set(name, s);
    }
    return s;
  }
}

// --- Helpers puros sobre um RandomFn ---

/** Inteiro em [min, max] (inclusivo). */
export function randInt(rnd: RandomFn, min: number, max: number): number {
  return min + Math.floor(rnd() * (max - min + 1));
}

export function pick<T>(rnd: RandomFn, items: readonly T[]): T {
  if (items.length === 0) throw new Error('pick: lista vazia');
  return items[Math.floor(rnd() * items.length)];
}

/** Fisher–Yates; devolve uma cópia embaralhada. */
export function shuffle<T>(rnd: RandomFn, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Sorteio ponderado sobre um mapa chave → peso. */
export function weighted<K extends string>(rnd: RandomFn, weights: Record<K, number>): K {
  const entries = Object.entries(weights) as [K, number][];
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let roll = rnd() * total;
  for (const [key, w] of entries) {
    roll -= w;
    if (roll < 0) return key;
  }
  return entries[entries.length - 1][0];
}

const SEED_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // sem 0/O/1/I (fácil de ditar)

/** Seed de 6 caracteres exibida no Boletim (ex.: 7F3K29). */
export function randomSeed(): string {
  const bytes = new Uint8Array(6);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => SEED_ALPHABET[b % SEED_ALPHABET.length]).join('');
}
