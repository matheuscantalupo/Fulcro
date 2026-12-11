import type { StepByStepInfo, ValidationMessage } from '../types';
import { SPRING_MATERIALS, type SpringMaterialId } from '../springs/calc';
import { formatLatexNum, formatNumber } from '../../utils/format';

export interface TorsionSpringParams {
  materialId: SpringMaterialId;
  dMm: number;
  cIndex: number;
  nbBodyCoils: number;
  arm1Mm: number;
  arm2Mm: number;
  torqueMaxNmm: number;
  torqueMinNmm: number;
  mandrelDiamMm: number;
}

export const TORSION_SPRING_DEFAULT_PARAMS: TorsionSpringParams = {
  materialId: 'A228',
  dMm: 2.0,
  cIndex: 8,
  nbBodyCoils: 8,
  arm1Mm: 25,
  arm2Mm: 25,
  torqueMaxNmm: 800,
  torqueMinNmm: 150,
  mandrelDiamMm: 12,
};

const TORSION_MODULUS_GPA: Record<SpringMaterialId, number> = {
  A227: 197.2,
  A228: 196.5,
  A229: 196.5,
  A232: 203.4,
  A401: 203.4,
};

const TORSION_SY_FACTOR: Record<SpringMaterialId, number> = {
  A227: 0.78,
  A228: 0.78,
  A229: 0.85,
  A232: 0.87,
  A401: 0.87,
};

export interface TorsionSpringResult {
  valid: boolean;
  dMeanMm: number;
  kiInner: number;
  neArms: number;
  naTotal: number;
  kNmmPerTurn: number;
  thetaMaxRev: number;
  thetaMaxDeg: number;
  thetaMinDeg: number;
  sigmaMaxMpa: number;
  sutMpa: number;
  syBendingMpa: number;
  nSafety: number;
  innerDiamLoadedMm: number;
  mandrelClearanceMm: number;
  warnings: ValidationMessage[];
  steps: Record<string, StepByStepInfo>;
}

export function calculateTorsionSpring(
  params: TorsionSpringParams
): TorsionSpringResult {
  const warnings: ValidationMessage[] = [];
  const mat = SPRING_MATERIALS[params.materialId] ?? SPRING_MATERIALS.A228;
  const eGpa = TORSION_MODULUS_GPA[mat.id] ?? 196.5;
  const syFactor = TORSION_SY_FACTOR[mat.id] ?? 0.78;

  const {
    dMm,
    cIndex: C,
    nbBodyCoils,
    arm1Mm,
    arm2Mm,
    torqueMaxNmm,
    torqueMinNmm,
    mandrelDiamMm,
  } = params;

  if (
    dMm <= 0 ||
    C <= 2 ||
    nbBodyCoils < 1 ||
    arm1Mm < 0 ||
    arm2Mm < 0 ||
    torqueMaxNmm <= torqueMinNmm ||
    torqueMinNmm < 0 ||
    mandrelDiamMm < 0
  ) {
    warnings.push({
      id: 'torsion-invalid',
      severity: 'error',
      title: 'Parâmetros inválidos para a mola de torção',
      description: 'Exige-se C > 2, N_{b} ≥ 1 e M_{máx} > M_{mín} ≥ 0.',
    });
    return {
      valid: false,
      dMeanMm: NaN,
      kiInner: NaN,
      neArms: NaN,
      naTotal: NaN,
      kNmmPerTurn: NaN,
      thetaMaxRev: NaN,
      thetaMaxDeg: NaN,
      thetaMinDeg: NaN,
      sigmaMaxMpa: NaN,
      sutMpa: NaN,
      syBendingMpa: NaN,
      nSafety: NaN,
      innerDiamLoadedMm: NaN,
      mandrelClearanceMm: NaN,
      warnings,
      steps: {},
    };
  }

  const dMeanMm = C * dMm;
  const kiInner = (4 * C * C - C - 1) / (4 * C * (C - 1));
  const neArms = (arm1Mm + arm2Mm) / (3 * Math.PI * dMeanMm);
  const naTotal = nbBodyCoils + neArms;

  // Shigley Eq. 10-46: theta_rev = 10,8 * M * D * Na / (d^4 * E)
  const kNmmPerTurn =
    (Math.pow(dMm, 4) * eGpa * 1000) / (10.8 * dMeanMm * naTotal);
  const thetaMaxRev = torqueMaxNmm / kNmmPerTurn;
  const thetaMinRev = torqueMinNmm / kNmmPerTurn;
  const thetaMaxDeg = thetaMaxRev * 360;
  const thetaMinDeg = thetaMinRev * 360;

  const sigmaMaxMpa = (kiInner * 32 * torqueMaxNmm) / (Math.PI * Math.pow(dMm, 3));
  const sutMpa = mat.A / Math.pow(dMm, mat.mExp);
  const syBendingMpa = syFactor * sutMpa;
  const nSafety = syBendingMpa / sigmaMaxMpa;

  const dMeanLoadedMm = (nbBodyCoils * dMeanMm) / (nbBodyCoils + thetaMaxRev);
  const innerDiamLoadedMm = dMeanLoadedMm - dMm;
  const mandrelClearanceMm = innerDiamLoadedMm - mandrelDiamMm;

  if (nSafety < 1.2) {
    warnings.push({
      id: 'torsion-n-low',
      severity: nSafety < 1 ? 'error' : 'warning',
      title: `Coeficiente de segurança à flexão n = ${formatNumber(nSafety, { maxDecimals: 2 })} (< 1,2)`,
      description: 'Aumente o diâmetro do fio d ou reduza o torque máximo aplicado.',
    });
  }
  if (mandrelDiamMm > 0 && mandrelClearanceMm <= 0.2) {
    warnings.push({
      id: 'torsion-mandrel',
      severity: mandrelClearanceMm <= 0 ? 'error' : 'warning',
      title:
        mandrelClearanceMm <= 0
          ? 'Interferência com o mandril ao enrolar!'
          : 'Folga muito justa no mandril sob carga máxima',
      description: `Diâmetro interno carregado (${formatNumber(innerDiamLoadedMm, { maxDecimals: 2 })} mm) vs. mandril (${formatNumber(mandrelDiamMm, { maxDecimals: 2 })} mm).`,
    });
  }

  const steps: Record<string, StepByStepInfo> = {
    na: {
      title: 'Espiras equivalentes dos braços (N_{e}) e totais (N_{a})',
      equationLatex: 'N_e = \\frac{l_1 + l_2}{3\\pi D},\\quad N_a = N_b + N_e',
      substitutionLatex: `N_e = \\frac{${formatLatexNum(arm1Mm, 1)} + ${formatLatexNum(arm2Mm, 1)}}{3\\pi\\cdot${formatLatexNum(dMeanMm)}} = ${formatLatexNum(neArms, 3)}`,
      resultLatex: `N_a = ${formatLatexNum(naTotal, 3)}\\text{ espiras}`,
    },
    kAndTheta: {
      title: 'Rigidez angular (k\') e deflexão máxima (θ)',
      equationLatex: "k' = \\frac{d^4\\,E}{10{,}8\\,D\\,N_a},\\quad \\theta = \\frac{M}{k'}",
      substitutionLatex: `k' = ${formatLatexNum(kNmmPerTurn, 1)}\\text{ N}\\cdot\\text{mm/volta},\\quad \\theta = \\frac{${formatLatexNum(torqueMaxNmm, 1)}}{${formatLatexNum(kNmmPerTurn, 1)}}`,
      resultLatex: `\\theta = ${formatLatexNum(thetaMaxRev, 3)}\\text{ voltas } (${formatLatexNum(thetaMaxDeg, 1)}^\\circ)`,
    },
    stress: {
      title: 'Tensão normal de flexão na fibra interna (σ)',
      equationLatex:
        'K_i = \\frac{4C^2 - C - 1}{4C(C-1)},\\quad \\sigma = K_i \\frac{32\\,M}{\\pi\\,d^3}',
      substitutionLatex: `K_i = ${formatLatexNum(kiInner, 3)},\\quad \\sigma = ${formatLatexNum(kiInner, 3)}\\frac{32\\cdot${formatLatexNum(torqueMaxNmm, 1)}}{\\pi\\cdot${formatLatexNum(dMm)}^3}`,
      resultLatex: `\\sigma = ${formatLatexNum(sigmaMaxMpa, 2)}\\text{ MPa}\\; (n = ${formatLatexNum(nSafety, 2)})`,
    },
    mandrel: {
      title: "Diâmetro interno carregado (D_{i}')",
      equationLatex: "D_i' = \\frac{N_b\\,D}{N_b + \\theta_{\\text{voltas}}} - d",
      substitutionLatex: `D_i' = \\frac{${formatLatexNum(nbBodyCoils, 1)}\\cdot${formatLatexNum(dMeanMm)}}{${formatLatexNum(nbBodyCoils, 1)} + ${formatLatexNum(thetaMaxRev, 3)}} - ${formatLatexNum(dMm)}`,
      resultLatex: `D_i' = ${formatLatexNum(innerDiamLoadedMm, 2)}\\text{ mm}`,
    },
  };

  return {
    valid: true,
    dMeanMm,
    kiInner,
    neArms,
    naTotal,
    kNmmPerTurn,
    thetaMaxRev,
    thetaMaxDeg,
    thetaMinDeg,
    sigmaMaxMpa,
    sutMpa,
    syBendingMpa,
    nSafety,
    innerDiamLoadedMm,
    mandrelClearanceMm,
    warnings,
    steps,
  };
}
