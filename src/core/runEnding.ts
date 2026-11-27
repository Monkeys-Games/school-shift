import type { EndingId } from '@/data/types';

export const FINAL_CHAPTER = 3;

export function isFinalChapter(chapter: number): boolean {
  return chapter >= FINAL_CHAPTER;
}

export function endingFor(victory: boolean): EndingId {
  return victory ? 'fimDaAula' : 'derrota';
}
