import { describe, expect, it } from 'vitest';
import { calculateChain, CHAIN_DEFAULT_PARAMS } from './calc';

describe('Rodas Dentadas e Corrente de Rolos — Cálculos', () => {
  it('calcula diâmetros, passos pares, C ajustado e potência admissível', () => {
    const res = calculateChain(CHAIN_DEFAULT_PARAMS);
    expect(res.valid).toBe(true);
    expect(res.pitchMm).toBe(12.7);
    expect(res.d1Mm).toBeCloseTo(12.7 / Math.sin(Math.PI / 17), 3);
    expect(res.lAdoptedPitches % 2).toBe(0);
    expect(res.lAdoptedPitches).toBeGreaterThanOrEqual(res.lCalcPitches);
    expect(res.cAdjustedMm).toBeGreaterThan(400);
    expect(res.pdKw).toBeCloseTo(4.5 * 1.2, 4);
    expect(res.hTotalKw).toBeGreaterThan(0);
  });

  it('emite avisos para z1 < 17, z2 > 120 e alta velocidade', () => {
    const res = calculateChain({
      ...CHAIN_DEFAULT_PARAMS,
      z1: 15,
      z2: 125,
      n1Rpm: 3000,
    });
    expect(res.warnings.some((w) => w.id === 'chain-z1-low')).toBe(true);
    expect(res.warnings.some((w) => w.id === 'chain-z2-high')).toBe(true);
    expect(res.warnings.some((w) => w.id === 'chain-high-speed')).toBe(true);
  });
});
