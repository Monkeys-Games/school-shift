export interface KeywordSpot {
  line: number;
  before: string;
}

export function locateKeyword(lines: readonly string[], keyword: string): KeywordSpot | null {
  if (keyword === '') return null;
  for (let line = 0; line < lines.length; line++) {
    const at = lines[line].indexOf(keyword);
    if (at >= 0) return { line, before: lines[line].slice(0, at) };
  }
  return null;
}
