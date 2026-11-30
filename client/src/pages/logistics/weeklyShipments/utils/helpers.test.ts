import { describe, expect, it } from 'vitest';
import { etaPlanDiffers, etaShiftLabel } from './helpers';

describe('etaPlanDiffers', () => {
  it('flags a new ETA plan that differs from the ETA', () => {
    expect(etaPlanDiffers('2026-12-10', '2026-12-13')).toBe(true);
    expect(etaPlanDiffers(null, '2026-12-13')).toBe(true);
  });

  it('ignores a matching or missing new ETA plan', () => {
    expect(etaPlanDiffers('2026-12-10', '2026-12-10')).toBe(false);
    expect(etaPlanDiffers('2026-12-10', null)).toBe(false);
  });
});

describe('etaShiftLabel', () => {
  it('describes how far the ETA moved', () => {
    expect(etaShiftLabel('2026-12-10', '2026-12-13')).toBe('+3 days');
    expect(etaShiftLabel('2026-12-10', '2026-12-09')).toBe('-1 day');
    expect(etaShiftLabel('2026-12-10', '2026-12-10')).toBe('');
  });
});
