import type { StepByStepInfo, ValidationMessage } from '../types';
import { formatLatexNum, formatNumber } from '../../utils/format';

export type ClutchTheory = 'uniform_wear' | 'uniform_pressure';

export interface ClutchParams {
  theory: ClutchTheory;
  torqueReqNm: number;
  mu: number;
  pMaxKpa: number;
  riMm: number;
  roMm: number;
  facesN: number;
  rpm: number;
}

export const CLUTCH_DEFAULT_PARAMS: ClutchParams = {
  theory: 'uniform_wear',
  torqueReqNm: 180,
  mu: 0.28,
  pMaxKpa: 350,
  riMm: 75,
  roMm: 125,
  facesN: 2,
  rpm: 1500,
};

export interface ClutchResult {
  valid: boolean;
  areaMm2: number;
  riOverRo: number;
  rmMm: number;
  forceCapN: number;
  torqueCapNm: number;
  forceReqN: number;
  pRealKpa: number;
  powerKw: number;
  safetyFactor: number;
  warnings: ValidationMessage[];
  steps: Record<string, StepByStepInfo>;
}

export function calculateClutch(params: ClutchParams): ClutchResult {
  const warnings: ValidationMessage[] = [];
  const { theory, torqueReqNm, mu, pMaxKpa, riMm, roMm, facesN, rpm } = params;

  if (
    torqueReqNm <= 0 ||
    mu <= 0 ||
    pMaxKpa <= 0 ||
    riMm <= 0 ||
    roMm <= riMm ||
    facesN < 1 ||
    rpm < 0
  ) {
    warnings.push({
      id: 'clutch-invalid',
      severity: 'error',
      title: 'Parâmetros inválidos para a embreagem',
      description: 'Exige-se r_{o} > r_{i} > 0, T > 0, μ > 0, p_{máx} > 0 e N ≥ 1.',
    });
    return {
      valid: false,
      areaMm2: NaN,
      riOverRo: NaN,
      rmMm: NaN,
      forceCapN: NaN,
      torqueCapNm: NaN,
      forceReqN: NaN,
      pRealKpa: NaN,
      powerKw: NaN,
      safetyFactor: NaN,
      warnings,
      steps: {},
    };
  }

  const riM = riMm / 1000;
  const roM = roMm / 1000;
  const pMaxPa = pMaxKpa * 1000;
  const areaMm2 = Math.PI * (roMm * roMm - riMm * riMm);
  const riOverRo = riMm / roMm;

  let forceCapN: number;
  let torqueCapNm: number;
  let rmM: number;

  if (theory === 'uniform_wear') {
    forceCapN = 2 * Math.PI * pMaxPa * riM * (roM - riM);
    rmM = (roM + riM) / 2;
    torqueCapNm = facesN * mu * forceCapN * rmM;
  } else {
    forceCapN = Math.PI * pMaxPa * (roM * roM - riM * riM);
    rmM = (2 * (Math.pow(roM, 3) - Math.pow(riM, 3))) / (3 * (roM * roM - riM * riM));
    torqueCapNm = facesN * mu * forceCapN * rmM;
  }

  const rmMm = rmM * 1000;
  const forceReqN = torqueReqNm / (facesN * mu * rmM);
  const pRealKpa =
    theory === 'uniform_wear'
      ? forceReqN / (2 * Math.PI * riM * (roM - riM)) / 1000
      : forceReqN / (Math.PI * (roM * roM - riM * riM)) / 1000;

  const omega = (2 * Math.PI * rpm) / 60;
  const powerKw = (torqueReqNm * omega) / 1000;
  const safetyFactor = torqueCapNm / torqueReqNm;

  if (riOverRo < 0.45 || riOverRo > 0.8) {
    warnings.push({
      id: 'clutch-ratio',
      severity: 'warning',
      title: `Razão r_{i}/r_{o} = ${formatNumber(riOverRo, { maxDecimals: 3 })} fora da faixa usual (0,45 a 0,80)`,
      description: 'Para desgaste uniforme, a razão ótima de torque máximo é r_{i}/r_{o} = 1/√3 ≈ 0,577.',
    });
  }
  if (pRealKpa > pMaxKpa) {
    warnings.push({
      id: 'clutch-pressure',
      severity: 'error',
      title: `Pressão necessária (${formatNumber(pRealKpa, { maxDecimals: 1 })} kPa) excede p_{máx} (${formatNumber(pMaxKpa, { maxDecimals: 1 })} kPa)`,
      description: 'Aumente os raios, o número de faces N ou o coeficiente de atrito.',
    });
  }

  const isWear = theory === 'uniform_wear';
  const steps: Record<string, StepByStepInfo> = {
    rm: {
      title: 'Raio médio equivalente de atrito (r_{m})',
      equationLatex: isWear
        ? 'r_m = \\frac{r_o + r_i}{2}'
        : 'r_m = \\frac{2\\,(r_o^3 - r_i^3)}{3\\,(r_o^2 - r_i^2)}',
      substitutionLatex: isWear
        ? `r_m = \\frac{${formatLatexNum(roMm)} + ${formatLatexNum(riMm)}}{2}`
        : `r_m = \\frac{2\\,(${formatLatexNum(roMm)}^3 - ${formatLatexNum(riMm)}^3)}{3\\,(${formatLatexNum(roMm)}^2 - ${formatLatexNum(riMm)}^2)}`,
      resultLatex: `r_m = ${formatLatexNum(rmMm, 2)}\\text{ mm}`,
    },
    forceCap: {
      title: 'Força axial máxima admissível (F_{máx})',
      equationLatex: isWear
        ? 'F_{\\max} = 2\\pi\\,p_{\\max}\\,r_i\\,(r_o - r_i)'
        : 'F_{\\max} = \\pi\\,p_{\\max}\\,(r_o^2 - r_i^2)',
      substitutionLatex: isWear
        ? `F_{\\max} = 2\\pi \\cdot ${formatLatexNum(pMaxPa, 0)} \\cdot ${formatLatexNum(riM, 4)}\\,(${formatLatexNum(roM, 4)} - ${formatLatexNum(riM, 4)})`
        : `F_{\\max} = \\pi \\cdot ${formatLatexNum(pMaxPa, 0)} \\cdot (${formatLatexNum(roM, 4)}^2 - ${formatLatexNum(riM, 4)}^2)`,
      resultLatex: `F_{\\max} = ${formatLatexNum(forceCapN, 1)}\\text{ N}`,
    },
    torqueCap: {
      title: 'Capacidade de torque da embreagem (T_{cap})',
      equationLatex: 'T_{\\text{cap}} = N \\cdot \\mu \\cdot F_{\\max} \\cdot r_m',
      substitutionLatex: `T_{\\text{cap}} = ${facesN} \\cdot ${formatLatexNum(mu, 2)} \\cdot ${formatLatexNum(forceCapN, 1)} \\cdot ${formatLatexNum(rmM, 4)}`,
      resultLatex: `T_{\\text{cap}} = ${formatLatexNum(torqueCapNm, 2)}\\text{ N}\\cdot\\text{m}`,
    },
    forceReq: {
      title: 'Força axial requerida (F_{req})',
      equationLatex: 'F_{\\text{req}} = \\frac{T_{\\text{req}}}{N \\cdot \\mu \\cdot r_m}',
      substitutionLatex: `F_{\\text{req}} = \\frac{${formatLatexNum(torqueReqNm, 2)}}{${facesN} \\cdot ${formatLatexNum(mu, 2)} \\cdot ${formatLatexNum(rmM, 4)}}`,
      resultLatex: `F_{\\text{req}} = ${formatLatexNum(forceReqN, 1)}\\text{ N}`,
    },
    power: {
      title: 'Potência transmitida (P)',
      equationLatex: 'P = T_{\\text{req}} \\cdot \\frac{2\\pi\\,n}{60\\,000}',
      substitutionLatex: `P = ${formatLatexNum(torqueReqNm, 2)} \\cdot \\frac{2\\pi \\cdot ${formatLatexNum(rpm, 0)}}{60\\,000}`,
      resultLatex: `P = ${formatLatexNum(powerKw, 3)}\\text{ kW}`,
    },
  };

  return {
    valid: true,
    areaMm2,
    riOverRo,
    rmMm,
    forceCapN,
    torqueCapNm,
    forceReqN,
    pRealKpa,
    powerKw,
    safetyFactor,
    warnings,
    steps,
  };
}
