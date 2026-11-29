const COL_OFFSET = 1013;
const ROW_OFFSET = 2027;
const COL_PRIME = 73856093;
const ROW_PRIME = 19349663;
const SALT_PRIME = 83492791;

export function cellHash(col: number, row: number, salt = 0): number {
  const mixed = Math.imul(col + COL_OFFSET, COL_PRIME) ^ Math.imul(row + ROW_OFFSET, ROW_PRIME) ^ Math.imul(salt, SALT_PRIME);
  return mixed >>> 0;
}

export function cellPick(col: number, row: number, count: number, salt = 0): number {
  return cellHash(col, row, salt) % count;
}

export function textSalt(text: string): number {
  let salt = 0;
  for (const char of text) salt = (Math.imul(salt, 31) + char.charCodeAt(0)) >>> 0;
  return salt;
}
