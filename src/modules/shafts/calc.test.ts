import { describe, expect, it } from 'vitest';
import { calculateShaft, SHAFT_DEFAULT_PARAMS } from './calc';

function expectClose(actual: number, expected: number, tolRatio = 0.002) {
  const diff = Math.abs(actual - expected);
  const limit = Math.max(1e-6, Math.abs(expected) * tolRatio);
  expect(diff).toBeLessThanOrEqual(limit);
}

describe('Eixos (DE-Goodman / DE-Gerber) — Cálculos', () => {
  it('calcula A, B, diâmetro mínimo DE-Goodman e DE-Gerber', () => {
    const res = calculateShaft(SHAFT_DEFAULT_PARAMS);
    expect(res.valid).toBe(true);
    // A = 2 * 1.7 * 140 = 476 N·m; B = sqrt(3) * 1.5 * 110 = 285.788 N·m
    expectClose(res.termA, 476, 0.0005);
    expectClose(res.termB, Math.sqrt(3) * 1.5 * 110, 0.0005);
    expect(res.dGoodmanMm).toBeGreaterThan(res.dGerberMm);
    expectClose(res.nGoodman, 2.0, 0.001);
  });

  it('verifica diâmetro adotado e alerta quando abaixo do alvo', () => {
    const res = calculateShaft({
      ...SHAFT_DEFAULT_PARAMS,
      mode: 'check',
      adoptedDiamMm: 22,
    });
    expect(res.valid).toBe(true);
    expect(res.nGoodman).toBeLessThan(2.0);
    expect(res.warnings.some((w) => w.id === 'shaft-ng-low')).toBe(true);
  });
});
