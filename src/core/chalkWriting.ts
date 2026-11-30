export interface ChalkCursor {
  line: number;
  column: number;
}

export const CHALK_CHARS_PER_SECOND = 60;
export const CHALK_DUST_EVERY_CHARS = 3;

export function revealedLength(totalChars: number, elapsedMs: number, charsPerSecond: number = CHALK_CHARS_PER_SECOND): number {
  if (elapsedMs <= 0) return 0;
  return Math.min(totalChars, Math.floor((elapsedMs * charsPerSecond) / 1000));
}

export function writingDurationMs(totalChars: number, charsPerSecond: number = CHALK_CHARS_PER_SECOND): number {
  return Math.ceil((totalChars * 1000) / charsPerSecond);
}

export function totalChars(lines: readonly string[]): number {
  return lines.reduce((sum, line) => sum + line.length, 0);
}

export function revealedText(lines: readonly string[], count: number): string {
  let left = Math.max(0, count);
  return lines
    .map((line) => {
      const shown = line.slice(0, Math.max(0, left));
      left -= line.length;
      return shown.padEnd(line.length, ' ');
    })
    .join('\n');
}

export function cursorAt(lines: readonly string[], count: number): ChalkCursor {
  let left = Math.max(0, count);
  for (let line = 0; line < lines.length; line++) {
    if (left <= lines[line].length) return { line, column: left };
    left -= lines[line].length;
  }
  const last = Math.max(0, lines.length - 1);
  return { line: last, column: lines[last]?.length ?? 0 };
}

export function dustCursors(lines: readonly string[], from: number, to: number, everyChars: number = CHALK_DUST_EVERY_CHARS): ChalkCursor[] {
  const flat = lines.join('');
  const cursors: ChalkCursor[] = [];
  for (let i = Math.max(0, from); i < Math.min(to, flat.length); i++) {
    if (i % everyChars !== 0 || flat[i].trim() === '') continue;
    cursors.push(cursorAt(lines, i + 1));
  }
  return cursors;
}
