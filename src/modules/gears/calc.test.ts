import { describe, expect, it } from 'vitest';
import {
  calculateGears,
  GEAR_DEFAULT_PARAMS,
  interpolateLewisY,
} from './calc';

describe('Engrenagens Cilíndricas de Dentes Retos — Cálculos', () => {
  it('interpola o fator de forma de Lewis Y (20°) corretamente', () => {
    expect(interpolateLewisY(20, 20)).toBeCloseTo(0.322, 4);
    expect(interpolateLewisY(23, 20)).toBeCloseTo(0.334, 4); // meio entre 22 (0,331) e 24 (0,337)
    expect(interpolateLewisY(1200, 20)).toBeCloseTo(0.485, 4);
  });

  it('calcula geometria, esforços e tensão de Lewis corretamente', () => {
    const res = calculateGears(GEAR_DEFAULT_PARAMS);
    expect(res.valid).toBe(true);
    expect(res.d1Mm).toBe(60);
    expect(res.d2Mm).toBe(120);
    expect(res.da1Mm).toBe(66);
    expect(res.df1Mm).toBe(52.5);
    expect(res.centerDistMm).toBe(90);
    expect(res.ratioI).toBe(2);
    expect(res.n2Rpm).toBe(600);
    expect(res.contactRatio).toBeGreaterThan(1.5);
    expect(res.torqueNm).toBeCloseTo((5 * 9549) / 1200, 4);
    expect(res.nSafety).toBeGreaterThan(1);
  });

  it('emite aviso de interferência quando z1 < 17 para 20°', () => {
    const res = calculateGears({ ...GEAR_DEFAULT_PARAMS, z1: 14 });
    expect(
      res.warnings.some((w) => w.id === 'gear-interference-20')
    ).toBe(true);
  });
});
