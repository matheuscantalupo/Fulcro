import { describe, expect, it } from 'vitest';
import { BOLTED_JOINT_DEFAULT_PARAMS, calculateBoltedJoint } from './calc';

describe('Juntas Parafusadas — Cálculos', () => {
  it('calcula pré-carga, constante de rigidez C e fatores de segurança', () => {
    const res = calculateBoltedJoint(BOLTED_JOINT_DEFAULT_PARAMS);
    expect(res.valid).toBe(true);
    // M12 (At = 84.3 mm2), Classe 8.8 (Sp = 600 MPa) -> Fp = 50.58 kN, Fi = 37.935 kN
    expect(res.fpKn).toBeCloseTo(50.58, 2);
    expect(res.fiKn).toBeCloseTo(37.935, 2);
    expect(res.stiffnessC).toBeGreaterThan(0.1);
    expect(res.stiffnessC).toBeLessThan(0.45);
    expect(res.separated).toBe(false);
    expect(res.n0Separation).toBeGreaterThan(2);
  });

  it('detecta separação da junta sob carga externa excessiva', () => {
    const res = calculateBoltedJoint({
      ...BOLTED_JOINT_DEFAULT_PARAMS,
      externalLoadKn: 65,
    });
    expect(res.valid).toBe(true);
    expect(res.separated).toBe(true);
    expect(res.warnings.some((w) => w.id === 'bolt-separation')).toBe(true);
  });
});
