import { describe, expect, it } from 'vitest';
import { calculateClutch, CLUTCH_DEFAULT_PARAMS } from './calc';

function expectClose(actual: number, expected: number, tolRatio = 0.001) {
  const diff = Math.abs(actual - expected);
  const limit = Math.max(1e-6, Math.abs(expected) * tolRatio);
  expect(diff).toBeLessThanOrEqual(limit);
}

describe('Embreagem de Disco — Cálculos', () => {
  it('calcula desgaste uniforme exatamente conforme Shigley', () => {
    const res = calculateClutch(CLUTCH_DEFAULT_PARAMS);
    expect(res.valid).toBe(true);
    // rm = (125 + 75)/2 = 100 mm
    expectClose(res.rmMm, 100, 0.0001);
    // Fmax = 2 * pi * 350000 * 0.075 * 0.05 = 8246.68 N
    expectClose(res.forceCapN, 2 * Math.PI * 350000 * 0.075 * 0.05, 0.0005);
    // Tcap = 2 * 0.28 * Fmax * 0.1 = 461.814 N·m
    expectClose(res.torqueCapNm, 461.814, 0.001);
  });

  it('calcula pressão uniforme e detecta excesso de pressão', () => {
    const res = calculateClutch({
      ...CLUTCH_DEFAULT_PARAMS,
      theory: 'uniform_pressure',
      torqueReqNm: 900,
    });
    expect(res.valid).toBe(true);
    expect(res.rmMm).toBeGreaterThan(100);
    expect(res.warnings.some((w) => w.id === 'clutch-pressure')).toBe(true);
  });
});
