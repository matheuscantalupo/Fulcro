import type { StepByStepInfo, ValidationMessage } from '../types';
import { formatLatexNum } from '../../utils/format';

export interface DrumBrakeParams {
  cMm: number; // ax = c
  bxMm: number;
  byMm: number;
  rMm: number;
  wMm: number;
  theta1Deg: number;
  theta2Deg: number;
  pMaxMpa: number;
  mu: number;
}

export const DRUM_BRAKE_DEFAULT_PARAMS: DrumBrakeParams = {
  cMm: 80,
  bxMm: 50,
  byMm: 20,
  rMm: 35,
  wMm: 40,
  theta1Deg: 25,
  theta2Deg: 125,
  pMaxMpa: 1.3,
  mu: 0.3,
};

export interface DrumBrakeResult {
  valid: boolean;
  aMm: number;
  thetaADeg: number;
  sinThetaA: number;
  mnNm: number;
  mfNm: number;
  faN: number;
  t1Nm: number;
  pMax2Mpa: number;
  t2Nm: number;
  tTotalNm: number;
  selfLockingRisk: boolean;
  warnings: ValidationMessage[];
  steps: Record<string, StepByStepInfo>;
}

const DEG2RAD = Math.PI / 180;

export function calculateDrumBrake(params: DrumBrakeParams): DrumBrakeResult {
  const warnings: ValidationMessage[] = [];
  const {
    cMm,
    bxMm,
    byMm,
    rMm,
    wMm,
    theta1Deg,
    theta2Deg,
    pMaxMpa,
    mu,
  } = params;

  if (cMm <= 0 || rMm <= 0 || wMm <= 0 || pMaxMpa <= 0 || mu <= 0) {
    warnings.push({
      id: 'drum-positive',
      severity: 'error',
      title: 'Dimensões, pressão e atrito devem ser positivos',
      description: 'Verifique c, r, w, p_{máx} e μ antes de prosseguir.',
    });
    return {
      valid: false,
      aMm: NaN,
      thetaADeg: NaN,
      sinThetaA: NaN,
      mnNm: NaN,
      mfNm: NaN,
      faN: NaN,
      t1Nm: NaN,
      pMax2Mpa: NaN,
      t2Nm: NaN,
      tTotalNm: NaN,
      selfLockingRisk: false,
      warnings,
      steps: {},
    };
  }

  if (theta2Deg <= theta1Deg || theta1Deg < 0 || theta2Deg > 180) {
    warnings.push({
      id: 'drum-angles',
      severity: 'error',
      title: 'Ângulos da sapata inválidos',
      description: 'Deve valer 0° ≤ θ_{1} < θ_{2} ≤ 180°.',
    });
    return {
      valid: false,
      aMm: NaN,
      thetaADeg: NaN,
      sinThetaA: NaN,
      mnNm: NaN,
      mfNm: NaN,
      faN: NaN,
      t1Nm: NaN,
      pMax2Mpa: NaN,
      t2Nm: NaN,
      tTotalNm: NaN,
      selfLockingRisk: false,
      warnings,
      steps: {},
    };
  }

  const aMm = Math.hypot(bxMm, byMm);
  if (aMm <= 0) {
    warnings.push({
      id: 'drum-pivot',
      severity: 'error',
      title: 'Posição do pivô inválida',
      description: 'b_{x} e b_{y} não podem ser ambos nulos (a = 0).',
    });
    return {
      valid: false,
      aMm: 0,
      thetaADeg: NaN,
      sinThetaA: NaN,
      mnNm: NaN,
      mfNm: NaN,
      faN: NaN,
      t1Nm: NaN,
      pMax2Mpa: NaN,
      t2Nm: NaN,
      tTotalNm: NaN,
      selfLockingRisk: false,
      warnings,
      steps: {},
    };
  }

  const thetaADeg = theta2Deg >= 90 ? 90 : theta2Deg;
  const sinThetaA = Math.sin(thetaADeg * DEG2RAD);
  const t1Rad = theta1Deg * DEG2RAD;
  const t2Rad = theta2Deg * DEG2RAD;

  // pMaxMpa in N/mm², lengths in mm -> divide by 1000 for N·m
  const mnBracket =
    0.5 * (t2Rad - t1Rad) - 0.25 * (Math.sin(2 * t2Rad) - Math.sin(2 * t1Rad));
  const mnNm =
    ((pMaxMpa * wMm * rMm * aMm) / sinThetaA) * mnBracket / 1000;

  const mfBracket =
    -rMm * (Math.cos(t2Rad) - Math.cos(t1Rad)) -
    (aMm / 2) * (Math.pow(Math.sin(t2Rad), 2) - Math.pow(Math.sin(t1Rad), 2));
  const mfNm =
    ((mu * pMaxMpa * wMm * rMm) / sinThetaA) * mfBracket / 1000;

  const selfLockingRisk = mnNm <= mfNm;
  if (selfLockingRisk) {
    warnings.push({
      id: 'drum-self-locking',
      severity: 'warning',
      title: 'Sem autoenergização / risco de autotravamento (M_{n} ≤ M_{f})',
      description:
        'Quando M_{n} ≤ M_{f}, a sapata trava por atrito ou perde autoenergização. Reduza μ ou reposicione o pivô (a).',
    });
  }

  const cM = cMm / 1000;
  const faN = (mnNm - mfNm) / cM;
  const t1Nm =
    ((mu * pMaxMpa * wMm * rMm * rMm * (Math.cos(t1Rad) - Math.cos(t2Rad))) /
      sinThetaA) /
    1000;

  const pMax2Mpa = pMaxMpa * ((mnNm - mfNm) / (mnNm + mfNm));
  const t2Nm =
    ((mu * pMax2Mpa * wMm * rMm * rMm * (Math.cos(t1Rad) - Math.cos(t2Rad))) /
      sinThetaA) /
    1000;
  const tTotalNm = t1Nm + t2Nm;

  const steps: Record<string, StepByStepInfo> = {
    a: {
      title: 'Distância do centro ao pivô (a)',
      equationLatex: 'a = \\sqrt{b_x^2 + b_y^2}',
      substitutionLatex: `a = \\sqrt{${formatLatexNum(bxMm)}^2 + ${formatLatexNum(byMm)}^2}`,
      resultLatex: `a = ${formatLatexNum(aMm, 4)}\\text{ mm}`,
    },
    mn: {
      title: 'Momento das forças normais (M_{n})',
      equationLatex:
        'M_n = \\frac{p_{\\max} \\cdot w \\cdot r \\cdot a}{\\operatorname{sen}\\theta_a} \\left[ \\frac{1}{2}(\\theta_2 - \\theta_1) - \\frac{1}{4}(\\operatorname{sen}2\\theta_2 - \\operatorname{sen}2\\theta_1) \\right]',
      substitutionLatex: `M_n = \\frac{${formatLatexNum(pMaxMpa)} \\cdot ${formatLatexNum(wMm)} \\cdot ${formatLatexNum(rMm)} \\cdot ${formatLatexNum(aMm, 4)}}{${formatLatexNum(sinThetaA, 4)} \\cdot 1000} \\cdot ${formatLatexNum(mnBracket, 4)}`,
      resultLatex: `M_n = ${formatLatexNum(mnNm, 3)}\\text{ N}\\cdot\\text{m}`,
    },
    mf: {
      title: 'Momento das forças de atrito (M_{f})',
      equationLatex:
        'M_f = \\frac{\\mu \\cdot p_{\\max} \\cdot w \\cdot r}{\\operatorname{sen}\\theta_a} \\left[ -r(\\cos\\theta_2 - \\cos\\theta_1) - \\frac{a}{2}(\\operatorname{sen}^2\\theta_2 - \\operatorname{sen}^2\\theta_1) \\right]',
      substitutionLatex: `M_f = \\frac{${formatLatexNum(mu)} \\cdot ${formatLatexNum(pMaxMpa)} \\cdot ${formatLatexNum(wMm)} \\cdot ${formatLatexNum(rMm)}}{${formatLatexNum(sinThetaA, 4)} \\cdot 1000} \\cdot ${formatLatexNum(mfBracket, 4)}`,
      resultLatex: `M_f = ${formatLatexNum(mfNm, 3)}\\text{ N}\\cdot\\text{m}`,
    },
    fa: {
      title: 'Força de acionamento (F_{a})',
      equationLatex: 'F_a = \\frac{M_n - M_f}{c}',
      substitutionLatex: `F_a = \\frac{${formatLatexNum(mnNm, 3)} - ${formatLatexNum(mfNm, 3)}}{${formatLatexNum(cM, 4)}}`,
      resultLatex: `F_a = ${formatLatexNum(faN, 2)}\\text{ N}`,
    },
    t1: {
      title: 'Torque na sapata autoenergizante (T_{1})',
      equationLatex:
        'T_1 = \\frac{\\mu \\cdot p_{\\max} \\cdot w \\cdot r^2 (\\cos\\theta_1 - \\cos\\theta_2)}{\\operatorname{sen}\\theta_a}',
      substitutionLatex: `T_1 = \\frac{${formatLatexNum(mu)} \\cdot ${formatLatexNum(pMaxMpa)} \\cdot ${formatLatexNum(wMm)} \\cdot ${formatLatexNum(rMm)}^2 (\\cos ${formatLatexNum(theta1Deg)}^\\circ - \\cos ${formatLatexNum(theta2Deg)}^\\circ)}{${formatLatexNum(sinThetaA, 4)} \\cdot 1000}`,
      resultLatex: `T_1 = ${formatLatexNum(t1Nm, 4)}\\text{ N}\\cdot\\text{m}`,
    },
    pMax2: {
      title: 'Pressão máxima na sapata autodesenergizante (p_{máx,2})',
      equationLatex: 'p_{\\max,2} = p_{\\max} \\cdot \\frac{M_n - M_f}{M_n + M_f}',
      substitutionLatex: `p_{\\max,2} = ${formatLatexNum(pMaxMpa)} \\cdot \\frac{${formatLatexNum(mnNm, 3)} - ${formatLatexNum(mfNm, 3)}}{${formatLatexNum(mnNm, 3)} + ${formatLatexNum(mfNm, 3)}}`,
      resultLatex: `p_{\\max,2} = ${formatLatexNum(pMax2Mpa, 6)}\\text{ MPa}`,
    },
    t2: {
      title: 'Torque na sapata autodesenergizante (T_{2})',
      equationLatex:
        'T_2 = \\frac{\\mu \\cdot p_{\\max,2} \\cdot w \\cdot r^2 (\\cos\\theta_1 - \\cos\\theta_2)}{\\operatorname{sen}\\theta_a}',
      substitutionLatex: `T_2 = \\frac{${formatLatexNum(mu)} \\cdot ${formatLatexNum(pMax2Mpa, 6)} \\cdot ${formatLatexNum(wMm)} \\cdot ${formatLatexNum(rMm)}^2 (\\cos ${formatLatexNum(theta1Deg)}^\\circ - \\cos ${formatLatexNum(theta2Deg)}^\\circ)}{${formatLatexNum(sinThetaA, 4)} \\cdot 1000}`,
      resultLatex: `T_2 = ${formatLatexNum(t2Nm, 4)}\\text{ N}\\cdot\\text{m}`,
    },
    tTotal: {
      title: 'Torque total de frenagem (T_{total})',
      equationLatex: 'T_{\\text{total}} = T_1 + T_2',
      substitutionLatex: `T_{\\text{total}} = ${formatLatexNum(t1Nm, 4)} + ${formatLatexNum(t2Nm, 4)}`,
      resultLatex: `T_{\\text{total}} = ${formatLatexNum(tTotalNm, 4)}\\text{ N}\\cdot\\text{m}`,
    },
  };

  return {
    valid: true,
    aMm,
    thetaADeg,
    sinThetaA,
    mnNm,
    mfNm,
    faN,
    t1Nm,
    pMax2Mpa,
    t2Nm,
    tTotalNm,
    selfLockingRisk,
    warnings,
    steps,
  };
}
