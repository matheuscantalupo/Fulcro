import { describe, expect, it } from 'vitest';
import { calculateSpring, SPRING_DEFAULT_PARAMS } from './calc';

function expectClose(actual: number, expected: number, tolRatio = 0.001) {
  const diff = Math.abs(actual - expected);
  const limit = Math.max(1e-6, Math.abs(expected) * tolRatio);
  expect(diff).toBeLessThanOrEqual(limit);
}

describe('Molas Helicoidais de Compressão — Cálculos (B6)', () => {
  it('reproduz exatamente os valores de referência da seção B6', () => {
    const res = calculateSpring(SPRING_DEFAULT_PARAMS);
    expect(res.valid).toBe(true);
    expect(res.dMeanMm).toBe(16);
    expectClose(res.kNmm, 122.5, 0.0005);
    expectClose(res.fsN, 826.875, 0.0005);
    expectClose(res.ks, 1.125, 0.0005);
    expectClose(res.kw, 1.40375, 0.0005);
    expectClose(res.tauSolidMpa, 592.206, 0.0005);
    expectClose(res.sutMpa, 1719.14, 0.0005);
    expectClose(res.ssyMpa, 1031.48, 0.0005);
    expectClose(res.nSolid, 1.7418, 0.0005);
    expectClose(res.naCalc, 5.153, 0.0005);
    expect(res.naAdopted).toBe(5.25);
    expect(res.nt).toBe(7.25);
    expectClose(res.lsMm, 29, 0.0005);
    expectClose(res.yIniMm, 1, 0.0005);
    expectClose(res.l0Mm, 35.75, 0.0005);
    expectClose(res.bucklingLimitMm, 84.16, 0.0005);
    expect(res.bucklingSafe).toBe(true);
  });

  it('alerta flambagem e faixas recomendadas de Budynas', () => {
    const res = calculateSpring({
      ...SPRING_DEFAULT_PARAMS,
      cIndex: 3,
      yMm: 100,
      endCondition: 'engastada_livre',
    });
    expect(res.valid).toBe(true);
    expect(res.bucklingSafe).toBe(false);
    expect(res.warnings.some((w) => w.id === 'spring-c-range')).toBe(true);
    expect(res.warnings.some((w) => w.id === 'spring-buckling')).toBe(true);
  });
});
