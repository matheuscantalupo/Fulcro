import { describe, expect, it } from 'vitest';
import {
  calculateExtensionSpring,
  EXTENSION_SPRING_DEFAULT_PARAMS,
} from './calc';

describe('Molas de Tração — Cálculos', () => {
  it('calcula rigidez, pré-tensão inicial e tensões no corpo e ganchos', () => {
    const res = calculateExtensionSpring(EXTENSION_SPRING_DEFAULT_PARAMS);
    expect(res.valid).toBe(true);
    expect(res.dMeanMm).toBe(16);
    expect(res.fiN).toBeGreaterThan(15);
    expect(res.yMaxMm).toBeGreaterThan(10);
    // Gancho normalmente sofre tensão crítica próxima ou superior ao corpo
    expect(res.sigmaHookAMpa).toBeGreaterThan(res.tauBodyMpa);
  });

  it('alerta quando segurança nos ganchos cai abaixo de 1,2', () => {
    const res = calculateExtensionSpring({
      ...EXTENSION_SPRING_DEFAULT_PARAMS,
      fMaxN: 280,
    });
    expect(res.valid).toBe(true);
    expect(res.warnings.some((w) => w.id === 'ext-spring-n-low')).toBe(true);
  });
});
