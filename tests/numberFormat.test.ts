import { describe, expect, it } from 'vitest';
import { formatDecimal, formatPercent, formatSeconds } from '@/core/numberFormat';

describe('formatDecimal', () => {
  it('uses a comma as the decimal separator', () => {
    expect(formatDecimal(1.5)).toBe('1,5');
  });

  it('keeps whole numbers without a fraction', () => {
    expect(formatDecimal(30)).toBe('30');
  });

  it('rounds long fractions', () => {
    expect(formatDecimal(0.1 + 0.2)).toBe('0,3');
  });
});

describe('formatSeconds', () => {
  it('shows one decimal place with a comma and a spaced unit', () => {
    expect(formatSeconds(1234)).toBe('1,2 s');
  });

  it('keeps the decimal place on whole seconds', () => {
    expect(formatSeconds(3000)).toBe('3,0 s');
  });
});

describe('formatPercent', () => {
  it('turns a balance fraction into a percentage', () => {
    expect(formatPercent(0.35)).toBe('35%');
  });

  it('keeps a decimal percentage readable', () => {
    expect(formatPercent(0.015)).toBe('1,5%');
  });
});
