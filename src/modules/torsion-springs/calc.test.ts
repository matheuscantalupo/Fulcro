import { describe, expect, it } from 'vitest';
import {
  calculateTorsionSpring,
  TORSION_SPRING_DEFAULT_PARAMS,
} from './calc';

describe('Molas de Torção — Cálculos', () => {
  it('calcula espiras equivalentes, rigidez angular, deflexão e tensão de flexão', () => {
    const res = calculateTorsionSpring(TORSION_SPRING_DEFAULT_PARAMS);
    expect(res.valid).toBe(true);
    expect(res.dMeanMm).toBe(16);
    expect(res.naTotal).toBeGreaterThan(8);
    expect(res.thetaMaxDeg).toBeGreaterThan(20);
    expect(res.nSafety).toBeGreaterThan(1.2);
    expect(res.mandrelClearanceMm).toBeGreaterThan(0.5);
  });

  it('alerta interferência quando mandril é maior que o diâmetro interno carregado', () => {
    const res = calculateTorsionSpring({
      ...TORSION_SPRING_DEFAULT_PARAMS,
      mandrelDiamMm: 14,
    });
    expect(res.valid).toBe(true);
    expect(res.warnings.some((w) => w.id === 'torsion-mandrel')).toBe(true);
  });
});
