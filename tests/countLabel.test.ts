import { describe, expect, it } from 'vitest';
import { countLabel } from '@/core/countLabel';

describe('countLabel', () => {
  it('uses the singular for exactly one', () => {
    expect(countLabel(1, 'moral', 'morais')).toBe('1 moral');
  });

  it('uses the plural for zero', () => {
    expect(countLabel(0, 'abate', 'abates')).toBe('0 abates');
  });

  it('uses the plural for more than one', () => {
    expect(countLabel(64, 'nota', 'notas')).toBe('64 notas');
  });
});
