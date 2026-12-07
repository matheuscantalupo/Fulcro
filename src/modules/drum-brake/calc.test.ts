import { describe, expect, it } from 'vitest';
import { calculateDrumBrake, DRUM_BRAKE_DEFAULT_PARAMS } from './calc';

function expectClose(actual: number, expected: number, tolRatio = 0.001) {
  const diff = Math.abs(actual - expected);
  const limit = Math.max(1e-6, Math.abs(expected) * tolRatio);
  expect(diff).toBeLessThanOrEqual(limit);
}

describe('Freio a Tambor — Cálculos (B6)', () => {
  it('reproduz exatamente os valores de referência da seção B6', () => {
    const res = calculateDrumBrake(DRUM_BRAKE_DEFAULT_PARAMS);
    expect(res.valid).toBe(true);
    expect(res.selfLockingRisk).toBe(false);
    expectClose(res.aMm, 53.8516, 0.0005);
    expectClose(res.mnNm, 127.325, 0.0005);
    expectClose(res.mfNm, 21.042, 0.0005);
    expectClose(res.faN, 1328.54, 0.0005);
    expectClose(res.t1Nm, 28.2806, 0.0005);
    expectClose(res.pMax2Mpa, 0.931264, 0.0005);
    expectClose(res.t2Nm, 20.259, 0.0005);
    expectClose(res.tTotalNm, 48.5396, 0.0005);
  });

  it('emite aviso quando Mn <= Mf (risco de autotravamento)', () => {
    const res = calculateDrumBrake({
      ...DRUM_BRAKE_DEFAULT_PARAMS,
      mu: 2.5,
    });
    expect(res.valid).toBe(true);
    expect(res.selfLockingRisk).toBe(true);
    expect(res.warnings.some((w) => w.id === 'drum-self-locking')).toBe(true);
  });
});
