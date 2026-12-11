import type { StepByStepInfo, ValidationMessage } from '../types';
import { formatLatexNum, formatNumber } from '../../utils/format';

export type ScrewThreadType = 'square' | 'acme' | 'trapezoidal';

export interface PowerScrewParams {
  threadType: ScrewThreadType;
  dNominalMm: number;
  pitchMm: number;
  starts: number;
  loadKn: number;
  threadFriction: number;
  collarDiamMm: number;
  collarFriction: number;
  engagedThreads: number;
  rpm: number;
}

export const POWER_SCREW_DEFAULT_PARAMS: PowerScrewParams = {
  threadType: 'square',
  dNominalMm: 32,
  pitchMm: 4,
  starts: 2,
  loadKn: 6.4,
  threadFriction: 0.08,
  collarDiamMm: 40,
  collarFriction: 0.08,
  engagedThreads: 6,
  rpm: 60,
};

export interface PowerScrewResult {
  valid: boolean;
  dmMm: number;
  drMm: number;
  leadMm: number;
  helixAngleDeg: number;
  secAlpha: number;
  trNm: number;
  tlNm: number;
  collarTorqueNm: number;
  efficiencyPct: number;
  selfLocking: boolean;
  powerW: number;
  sigmaAxialMpa: number;
  tauTorsionMpa: number;
  bearingStressMpa: number;
  vonMisesMpa: number;
  warnings: ValidationMessage[];
  steps: Record<string, StepByStepInfo>;
}

export function calculatePowerScrew(
  params: PowerScrewParams
): PowerScrewResult {
  const warnings: ValidationMessage[] = [];
  const {
    threadType,
    dNominalMm,
    pitchMm,
    starts,
    loadKn,
    threadFriction,
    collarDiamMm,
    collarFriction,
    engagedThreads,
    rpm,
  } = params;

  if (
    dNominalMm <= pitchMm ||
    pitchMm <= 0 ||
    starts < 1 ||
    loadKn <= 0 ||
    threadFriction < 0 ||
    collarDiamMm < 0 ||
    collarFriction < 0 ||
    engagedThreads < 1 ||
    rpm < 0
  ) {
    warnings.push({
      id: 'screw-invalid',
      severity: 'error',
      title: 'Parâmetros inválidos para o parafuso de potência',
      description: 'Exige-se d > p > 0, F > 0, entradas ≥ 1 e fios engajados ≥ 1.',
    });
    return {
      valid: false,
      dmMm: NaN,
      drMm: NaN,
      leadMm: NaN,
      helixAngleDeg: NaN,
      secAlpha: NaN,
      trNm: NaN,
      tlNm: NaN,
      collarTorqueNm: NaN,
      efficiencyPct: NaN,
      selfLocking: false,
      powerW: NaN,
      sigmaAxialMpa: NaN,
      tauTorsionMpa: NaN,
      bearingStressMpa: NaN,
      vonMisesMpa: NaN,
      warnings,
      steps: {},
    };
  }

  const dmMm = dNominalMm - pitchMm / 2;
  const drMm = dNominalMm - pitchMm;
  const leadMm = starts * pitchMm;
  const helixAngleDeg = (Math.atan(leadMm / (Math.PI * dmMm)) * 180) / Math.PI;
  const halfAngleDeg =
    threadType === 'square' ? 0 : threadType === 'acme' ? 14.5 : 15;
  const secAlpha = 1 / Math.cos((halfAngleDeg * Math.PI) / 180);

  const loadN = loadKn * 1000;
  const dmM = dmMm / 1000;
  const leadM = leadMm / 1000;
  const dcM = collarDiamMm / 1000;

  const denomRaise = Math.PI * dmM - threadFriction * leadM * secAlpha;
  if (denomRaise <= 0) {
    warnings.push({
      id: 'screw-jam',
      severity: 'error',
      title: 'Atrito excessivo para levantamento',
      description: 'O denominador (π·d_{m} - f·l·sec α) anulou-se ou ficou negativo.',
    });
    return {
      valid: false,
      dmMm,
      drMm,
      leadMm,
      helixAngleDeg,
      secAlpha,
      trNm: NaN,
      tlNm: NaN,
      collarTorqueNm: NaN,
      efficiencyPct: NaN,
      selfLocking: true,
      powerW: NaN,
      sigmaAxialMpa: NaN,
      tauTorsionMpa: NaN,
      bearingStressMpa: NaN,
      vonMisesMpa: NaN,
      warnings,
      steps: {},
    };
  }

  const threadRaiseTorque =
    ((loadN * dmM) / 2) *
    ((leadM + Math.PI * threadFriction * dmM * secAlpha) / denomRaise);
  const threadLowerTorque =
    ((loadN * dmM) / 2) *
    ((Math.PI * threadFriction * dmM * secAlpha - leadM) /
      (Math.PI * dmM + threadFriction * leadM * secAlpha));
  const collarTorqueNm = (loadN * collarFriction * dcM) / 2;

  const trNm = threadRaiseTorque + collarTorqueNm;
  const tlNm = threadLowerTorque + collarTorqueNm;
  const selfLocking = Math.PI * threadFriction * dmM * secAlpha > leadM;
  const efficiencyPct = ((loadN * leadM) / (2 * Math.PI * trNm)) * 100;
  const powerW = trNm * ((2 * Math.PI * rpm) / 60);

  const areaRootMm2 = (Math.PI * drMm * drMm) / 4;
  const sigmaAxialMpa = loadN / areaRootMm2;
  const tauTorsionMpa = (16 * trNm * 1000) / (Math.PI * Math.pow(drMm, 3));
  const bearingStressMpa =
    loadN / (Math.PI * dmMm * engagedThreads * (pitchMm / 2));
  const vonMisesMpa = Math.sqrt(
    sigmaAxialMpa * sigmaAxialMpa + 3 * tauTorsionMpa * tauTorsionMpa
  );

  if (!selfLocking) {
    warnings.push({
      id: 'screw-overhauling',
      severity: 'warning',
      title: 'Parafuso não autotravante (retrocedente)',
      description: `π·f·d_{m}·sec α ≤ avanço (${formatNumber(leadMm, { maxDecimals: 1 })} mm). A carga pode descer sem torque de frenagem.`,
    });
  }

  const steps: Record<string, StepByStepInfo> = {
    geom: {
      title: 'Diâmetro médio (d_{m}) e avanço (l)',
      equationLatex: 'd_m = d - \\frac{p}{2},\\quad l = n_e \\cdot p',
      substitutionLatex: `d_m = ${formatLatexNum(dNominalMm)} - \\frac{${formatLatexNum(pitchMm)}}{2},\\quad l = ${starts} \\cdot ${formatLatexNum(pitchMm)}`,
      resultLatex: `d_m = ${formatLatexNum(dmMm, 2)}\\text{ mm},\\quad l = ${formatLatexNum(leadMm, 2)}\\text{ mm}`,
    },
    tr: {
      title: 'Torque de levantamento (T_{R})',
      equationLatex:
        'T_R = \\frac{F\\,d_m}{2}\\left(\\frac{l + \\pi f d_m \\sec\\alpha}{\\pi d_m - f l \\sec\\alpha}\\right) + \\frac{F f_c d_c}{2}',
      substitutionLatex: `T_R = ${formatLatexNum(threadRaiseTorque, 2)} + ${formatLatexNum(collarTorqueNm, 2)}`,
      resultLatex: `T_R = ${formatLatexNum(trNm, 2)}\\text{ N}\\cdot\\text{m}`,
    },
    tl: {
      title: 'Torque de abaixamento (T_{L})',
      equationLatex:
        'T_L = \\frac{F\\,d_m}{2}\\left(\\frac{\\pi f d_m \\sec\\alpha - l}{\\pi d_m + f l \\sec\\alpha}\\right) + \\frac{F f_c d_c}{2}',
      substitutionLatex: `T_L = ${formatLatexNum(threadLowerTorque, 2)} + ${formatLatexNum(collarTorqueNm, 2)}`,
      resultLatex: `T_L = ${formatLatexNum(tlNm, 2)}\\text{ N}\\cdot\\text{m}`,
    },
    eff: {
      title: 'Eficiência mecânica (e)',
      equationLatex: 'e = \\frac{F \\cdot l}{2\\pi \\cdot T_R}',
      substitutionLatex: `e = \\frac{${formatLatexNum(loadN, 0)} \\cdot ${formatLatexNum(leadM, 4)}}{2\\pi \\cdot ${formatLatexNum(trNm, 2)}}`,
      resultLatex: `e = ${formatLatexNum(efficiencyPct, 1)}\\%`,
    },
    vm: {
      title: 'Tensão equivalente de von Mises no núcleo (σ\')',
      equationLatex:
        "\\sigma' = \\sqrt{\\sigma^2 + 3\\tau^2},\\quad \\sigma = \\frac{4F}{\\pi d_r^2},\\; \\tau = \\frac{16 T_R}{\\pi d_r^3}",
      substitutionLatex: `\\sigma' = \\sqrt{${formatLatexNum(sigmaAxialMpa, 2)}^2 + 3\\cdot ${formatLatexNum(tauTorsionMpa, 2)}^2}`,
      resultLatex: `\\sigma' = ${formatLatexNum(vonMisesMpa, 2)}\\text{ MPa}`,
    },
  };

  return {
    valid: true,
    dmMm,
    drMm,
    leadMm,
    helixAngleDeg,
    secAlpha,
    trNm,
    tlNm,
    collarTorqueNm,
    efficiencyPct,
    selfLocking,
    powerW,
    sigmaAxialMpa,
    tauTorsionMpa,
    bearingStressMpa,
    vonMisesMpa,
    warnings,
    steps,
  };
}
