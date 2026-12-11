import { describe, expect, it } from 'vitest';
import { calculatePowerScrew, POWER_SCREW_DEFAULT_PARAMS } from './calc';

function expectClose(actual: number, expected: number, tolRatio = 0.002) {
  const diff = Math.abs(actual - expected);
  const limit = Math.max(1e-6, Math.abs(expected) * tolRatio);
  expect(diff).toBeLessThanOrEqual(limit);
}

describe('Parafusos de Potência — Cálculos', () => {
  it('reproduz exemplo clássico de rosca quadrada (Shigley Cap. 8)', () => {
    const res = calculatePowerScrew(POWER_SCREW_DEFAULT_PARAMS);
    expect(res.valid).toBe(true);
    // dm = 32 - 2 = 30 mm, dr = 28 mm, l = 2*4 = 8 mm
    expect(res.dmMm).toBe(30);
    expect(res.drMm).toBe(28);
    expect(res.leadMm).toBe(8);
    // Shigley Ex 8-1: TR = 15.85 (thread) + 10.24 (collar) = 26.09 N·m; e ≈ 31.2%
    expectClose(res.collarTorqueNm, 10.24, 0.002);
    expectClose(res.trNm, 26.09, 0.005);
    expect(res.selfLocking).toBe(false);
    expect(res.warnings.some((w) => w.id === 'screw-overhauling')).toBe(true);
  });

  it('reconhece parafuso autotravante com rosca de 1 entrada', () => {
    const res = calculatePowerScrew({
      ...POWER_SCREW_DEFAULT_PARAMS,
      starts: 1,
      threadFriction: 0.12,
    });
    expect(res.valid).toBe(true);
    expect(res.selfLocking).toBe(true);
    expect(res.tlNm).toBeGreaterThan(0);
  });
});
