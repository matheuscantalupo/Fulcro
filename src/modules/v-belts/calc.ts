import type { StepByStepInfo, ValidationMessage } from '../types';
import { formatLatexNum, formatNumber } from '../../utils/format';

export type VBeltSection = 'A' | 'B' | 'C' | 'D' | 'E';

export interface VBeltSectionSpec {
  id: VBeltSection;
  label: string;
  massKgPerM: number;
  minD1Mm: number;
  maxWidthMm: number;
}

export const VBELT_SECTIONS: Record<VBeltSection, VBeltSectionSpec> = {
  A: { id: 'A', label: 'Seção A (13 × 8 mm)', massKgPerM: 0.107, minD1Mm: 75, maxWidthMm: 13 },
  B: { id: 'B', label: 'Seção B (17 × 11 mm)', massKgPerM: 0.184, minD1Mm: 125, maxWidthMm: 17 },
  C: { id: 'C', label: 'Seção C (22 × 14 mm)', massKgPerM: 0.305, minD1Mm: 200, maxWidthMm: 22 },
  D: { id: 'D', label: 'Seção D (32 × 19 mm)', massKgPerM: 0.625, minD1Mm: 330, maxWidthMm: 32 },
  E: { id: 'E', label: 'Seção E (38 × 23 mm)', massKgPerM: 0.905, minD1Mm: 500, maxWidthMm: 38 },
};

export interface VBeltParams {
  section: VBeltSection;
  powerNomKw: number;
  serviceFactorKs: number;
  rpm1: number;
  d1Mm: number;
  d2Mm: number;
  centerDistMm: number;
  numBelts: number;
  fEffective: number;
}

export const VBELT_DEFAULT_PARAMS: VBeltParams = {
  section: 'B',
  powerNomKw: 11,
  serviceFactorKs: 1.2,
  rpm1: 1750,
  d1Mm: 150,
  d2Mm: 350,
  centerDistMm: 600,
  numBelts: 2,
  fEffective: 0.5123,
};

export interface VBeltResult {
  valid: boolean;
  ratio: number;
  rpm2: number;
  vMs: number;
  pdKw: number;
  theta1Rad: number;
  theta1Deg: number;
  theta2Deg: number;
  beltLengthMm: number;
  fcN: number;
  deltaFN: number;
  f1N: number;
  f2N: number;
  fiN: number;
  shaftForceN: number;
  warnings: ValidationMessage[];
  steps: Record<string, StepByStepInfo>;
}

export function calculateVBelts(params: VBeltParams): VBeltResult {
  const warnings: ValidationMessage[] = [];
  const spec = VBELT_SECTIONS[params.section] ?? VBELT_SECTIONS.B;
  const {
    powerNomKw,
    serviceFactorKs,
    rpm1,
    d1Mm,
    d2Mm,
    centerDistMm,
    numBelts,
    fEffective,
  } = params;

  const minCRequired = Math.abs(d2Mm - d1Mm) / 2 + 1;
  if (
    powerNomKw <= 0 ||
    serviceFactorKs <= 0 ||
    rpm1 <= 0 ||
    d1Mm <= 0 ||
    d2Mm <= 0 ||
    centerDistMm <= minCRequired ||
    numBelts < 1 ||
    fEffective <= 0
  ) {
    warnings.push({
      id: 'vbelt-invalid',
      severity: 'error',
      title: 'Parâmetros inválidos para a transmissão por correias em V',
      description: 'Garanta C > |d_{2} - d_{1}|/2, potências e diâmetros positivos.',
    });
    return {
      valid: false,
      ratio: NaN,
      rpm2: NaN,
      vMs: NaN,
      pdKw: NaN,
      theta1Rad: NaN,
      theta1Deg: NaN,
      theta2Deg: NaN,
      beltLengthMm: NaN,
      fcN: NaN,
      deltaFN: NaN,
      f1N: NaN,
      f2N: NaN,
      fiN: NaN,
      shaftForceN: NaN,
      warnings,
      steps: {},
    };
  }

  const ratio = d2Mm / d1Mm;
  const rpm2 = rpm1 / ratio;
  const vMs = (Math.PI * d1Mm * rpm1) / 60000;
  const pdKw = powerNomKw * serviceFactorKs;

  const sinArg = Math.min(0.999, Math.max(-0.999, (d2Mm - d1Mm) / (2 * centerDistMm)));
  const theta1Rad = Math.PI - 2 * Math.asin(sinArg);
  const theta2Rad = Math.PI + 2 * Math.asin(sinArg);
  const theta1Deg = (theta1Rad * 180) / Math.PI;
  const theta2Deg = (theta2Rad * 180) / Math.PI;

  const beltLengthMm =
    2 * centerDistMm +
    (Math.PI * (d1Mm + d2Mm)) / 2 +
    Math.pow(d2Mm - d1Mm, 2) / (4 * centerDistMm);

  const fcN = spec.massKgPerM * vMs * vMs;
  const deltaFN = (pdKw * 1000) / (numBelts * vMs);
  const expTerm = Math.exp(fEffective * theta1Rad);
  const f2N = fcN + deltaFN / (expTerm - 1);
  const f1N = f2N + deltaFN;
  const fiN = (f1N + f2N) / 2 - fcN;
  const shaftForceN =
    numBelts *
    Math.sqrt(f1N * f1N + f2N * f2N + 2 * f1N * f2N * Math.cos(Math.PI - theta1Rad));

  if (d1Mm < spec.minD1Mm) {
    warnings.push({
      id: 'vbelt-d1-small',
      severity: 'warning',
      title: `Polia menor (${formatNumber(d1Mm, { maxDecimals: 0 })} mm) abaixo do mínimo recomendado (${spec.minD1Mm} mm)`,
      description: `Para a seção ${spec.id}, recomenda-se d_{1} ≥ ${spec.minD1Mm} mm para evitar fadiga severa por dobramento.`,
    });
  }
  if (vMs > 25) {
    warnings.push({
      id: 'vbelt-speed-high',
      severity: 'warning',
      title: `Velocidade linear v = ${formatNumber(vMs, { maxDecimals: 1 })} m/s elevada (> 25 m/s)`,
      description: 'Acima de 25 m/s as perdas centrífugas F_{c} crescem rapidamente e exigem polias balanceadas.',
    });
  }
  if (centerDistMm <= d2Mm || centerDistMm >= 3 * (d1Mm + d2Mm)) {
    warnings.push({
      id: 'vbelt-c-range',
      severity: 'warning',
      title: 'Distância entre centros fora da faixa recomendada',
      description: `Recomenda-se d_{2} < C < 3·(d_{1} + d_{2}), ou seja, entre ${formatNumber(d2Mm, { maxDecimals: 0 })} e ${formatNumber(3 * (d1Mm + d2Mm), { maxDecimals: 0 })} mm.`,
    });
  }

  const steps: Record<string, StepByStepInfo> = {
    v: {
      title: 'Velocidade linear da correia (v)',
      equationLatex: 'v = \\frac{\\pi \\cdot d_1 \\cdot n_1}{60\\,000}',
      substitutionLatex: `v = \\frac{\\pi \\cdot ${formatLatexNum(d1Mm)} \\cdot ${formatLatexNum(rpm1, 0)}}{60\\,000}`,
      resultLatex: `v = ${formatLatexNum(vMs, 2)}\\text{ m/s}`,
    },
    length: {
      title: 'Comprimento primitivo da correia (L_{p})',
      equationLatex: 'L_p = 2C + \\frac{\\pi(d_1 + d_2)}{2} + \\frac{(d_2 - d_1)^2}{4C}',
      substitutionLatex: `L_p = 2\\cdot${formatLatexNum(centerDistMm)} + \\frac{\\pi(${formatLatexNum(d1Mm)} + ${formatLatexNum(d2Mm)})}{2} + \\frac{(${formatLatexNum(d2Mm)} - ${formatLatexNum(d1Mm)})^2}{4\\cdot${formatLatexNum(centerDistMm)}}`,
      resultLatex: `L_p = ${formatLatexNum(beltLengthMm, 1)}\\text{ mm}`,
    },
    fc: {
      title: 'Tensão centrífuga por correia (F_{c})',
      equationLatex: "F_c = m' \\cdot v^2",
      substitutionLatex: `F_c = ${formatLatexNum(spec.massKgPerM, 3)} \\cdot ${formatLatexNum(vMs, 2)}^2`,
      resultLatex: `F_c = ${formatLatexNum(fcN, 1)}\\text{ N}`,
    },
    tensions: {
      title: 'Trações no ramo tenso (F_{1}) e frouxo (F_{2})',
      equationLatex:
        '\\Delta F = \\frac{P_d\\cdot 1000}{N_b\\,v},\\quad \\frac{F_1 - F_c}{F_2 - F_c} = e^{f_{\\text{ef}}\\theta_1}',
      substitutionLatex: `\\Delta F = ${formatLatexNum(deltaFN, 1)}\\text{ N},\\; e^{${formatLatexNum(fEffective, 4)}\\cdot${formatLatexNum(theta1Rad, 3)}} = ${formatLatexNum(expTerm, 2)}`,
      resultLatex: `F_1 = ${formatLatexNum(f1N, 1)}\\text{ N},\\quad F_2 = ${formatLatexNum(f2N, 1)}\\text{ N}`,
    },
  };

  return {
    valid: true,
    ratio,
    rpm2,
    vMs,
    pdKw,
    theta1Rad,
    theta1Deg,
    theta2Deg,
    beltLengthMm,
    fcN,
    deltaFN,
    f1N,
    f2N,
    fiN,
    shaftForceN,
    warnings,
    steps,
  };
}
