import { describe, expect, it } from 'vitest';
import { BEARINGS_DEFAULT_PARAMS, calculateBearings } from './calc';

function expectClose(actual: number, expected: number, tolRatio = 0.002) {
  const diff = Math.abs(actual - expected);
  const limit = Math.max(1e-6, Math.abs(expected) * tolRatio);
  expect(diff).toBeLessThanOrEqual(limit);
}

describe('Rolamentos (Vida L10) — Cálculos', () => {
  it('calcula carga equivalente, L10h, fator Weibull e C_req', () => {
    const res = calculateBearings(BEARINGS_DEFAULT_PARAMS);
    expect(res.valid).toBe(true);
    // P = 1.2 * (0.56 * 1 * 4.5 + 1.45 * 1.2) = 1.2 * (2.52 + 1.74) = 5.112 kN
    expectClose(res.pEquivKn, 5.112, 0.0005);
    // L10 = (35.1 / 5.112)^3 = 323.739 Mrev
    expectClose(res.l10RevM, Math.pow(35.1 / 5.112, 3), 0.0005);
    expect(res.a1Reliability).toBeGreaterThan(0.5);
    expect(res.a1Reliability).toBeLessThan(0.75);
  });

  it('usa a1 ≈ 1,00 para R = 90% e alerta vida insuficiente quando C < C_req', () => {
    const res = calculateBearings({
      ...BEARINGS_DEFAULT_PARAMS,
      reliabilityPct: 90,
      cCatalogKn: 12,
    });
    expectClose(res.a1Reliability, 0.994, 0.002);
    expect(res.warnings.some((w) => w.id === 'bearings-life-low')).toBe(true);
  });
});
