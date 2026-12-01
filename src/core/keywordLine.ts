export interface KeywordSpot {
  line: number;
  before: string;
  text: string;
}

const LINE_BREAK = '\n';

function keywordPattern(keyword: string): RegExp {
  const words = keyword.trim().split(/\s+/).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp(words.join('\\s+'));
}

export function locateKeyword(lines: readonly string[], keyword: string): KeywordSpot[] {
  if (keyword.trim() === '') return [];
  const match = keywordPattern(keyword).exec(lines.join(LINE_BREAK));
  if (!match) return [];
  const start = match.index;
  const end = start + match[0].length;
  const spots: KeywordSpot[] = [];
  let lineStart = 0;
  lines.forEach((content, line) => {
    const lineEnd = lineStart + content.length;
    const from = Math.max(start, lineStart) - lineStart;
    const to = Math.min(end, lineEnd) - lineStart;
    const piece = to > from ? content.slice(from, to) : '';
    const leading = piece.length - piece.trimStart().length;
    const text = piece.trim();
    if (text !== '') spots.push({ line, before: content.slice(0, from + leading), text });
    lineStart = lineEnd + LINE_BREAK.length;
  });
  return spots;
}
