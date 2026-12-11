import { describe, expect, it } from 'vitest';
import { calculateVBelts, VBELT_DEFAULT_PARAMS } from './calc';

function expectClose(actual: number, expected: number, tolRatio = 0.002) {
  const diff = Math.abs(actual - expected);
  const limit = Math.max(1e-6, Math.abs(expected) * tolRatio);
  expect(diff).toBeLessThanOrEqual(limit);
}

describe('Correias em V — Cálculos', () => {
  it('calcula velocidade, comprimento primitivo e trações F1/F2', () => {
    const res = calculateVBelts(VBELT_DEFAULT_PARAMS);
    expect(res.valid).toBe(true);
    // v = pi * 150 * 1750 / 60000 = 13.744 m/s
    expectClose(res.vMs, (Math.PI * 150 * 1750) / 60000, 0.0005);
    expect(res.pdKw).toBeCloseTo(13.2, 4);
    expect(res.f1N).toBeGreaterThan(res.f2N);
    expectClose(res.f1N - res.f2N, res.deltaFN, 0.001);
  });

  it('alerta polia pequena e velocidade alta', () => {
    const res = calculateVBelts({
      ...VBELT_DEFAULT_PARAMS,
      section: 'C',
      d1Mm: 140,
      rpm1: 3800,
    });
    expect(res.valid).toBe(true);
    expect(res.warnings.some((w) => w.id === 'vbelt-d1-small')).toBe(true);
    expect(res.warnings.some((w) => w.id === 'vbelt-speed-high')).toBe(true);
  });
});
