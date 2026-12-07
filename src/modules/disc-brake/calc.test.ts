import { describe, expect, it } from 'vitest';
import { calculateDiscBrake, DISC_BRAKE_DEFAULT_PARAMS } from './calc';

function expectClose(actual: number, expected: number, tolRatio = 0.001) {
  const diff = Math.abs(actual - expected);
  const limit = Math.max(1e-6, Math.abs(expected) * tolRatio);
  expect(diff).toBeLessThanOrEqual(limit);
}

describe('Freio a Disco — Cálculos (B6)', () => {
  it('reproduz os valores de referência no modo espaço ilimitado', () => {
    const res = calculateDiscBrake(DISC_BRAKE_DEFAULT_PARAMS);
    expect(res.valid).toBe(true);
    expectClose(res.diMm, 47.2147, 0.0005);
    expect(res.diAdoptedMm).toBe(48);
    expectClose(res.doMm, 83.1889, 0.0005);
    expect(res.doAdoptedMm).toBe(84);
    expectClose(res.forceKn, 1.4047, 0.0005);
  });

  it('calcula corretamente o modo espaço limitado com correção (ro² - ri²)', () => {
    const res = calculateDiscBrake({
      ...DISC_BRAKE_DEFAULT_PARAMS,
      mode: 'limited',
      doLimMm: 120,
      ratioR: 0.85,
    });
    expect(res.valid).toBe(true);
    expect(res.diAdoptedMm).toBe(102);
    expect(res.facesUsed % 2).toBe(0);
    expect(res.facesUsed).toBeGreaterThanOrEqual(2);
    expect(Number.isFinite(res.pRealKpa)).toBe(true);
    expect(res.pRealKpa).toBeLessThanOrEqual(res.pMaxKpa);
  });

  it('protege divisão por zero quando Do_lim é nulo ou inválido', () => {
    const res = calculateDiscBrake({
      ...DISC_BRAKE_DEFAULT_PARAMS,
      mode: 'limited',
      doLimMm: 0,
      ratioR: 0.85,
    });
    expect(res.valid).toBe(false);
    expect(res.warnings[0]?.title).toContain('Informe o diâmetro externo máximo');
  });
});
