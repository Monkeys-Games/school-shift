export const CHASE_SPACING = 3;

export function isBulbLit(index: number, step: number, spacing = CHASE_SPACING): boolean {
  return (((index - step) % spacing) + spacing) % spacing === 0;
}
