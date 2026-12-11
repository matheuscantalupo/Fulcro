import type { StepByStepInfo, ValidationMessage } from '../types';
import { formatLatexNum, formatNumber } from '../../utils/format';

export type AnsiChainNumber =
  | '25'
  | '35'
  | '40'
  | '50'
  | '60'
  | '80'
  | '100'
  | '120';

export interface AnsiChainPitchSpec {
  ansi: AnsiChainNumber;
  label: string;
  pitchMm: number;
}

export const ANSI_CHAIN_PITCHES: AnsiChainPitchSpec[] = [
  { ansi: '25', label: 'ANSI 25 (6,35 mm)', pitchMm: 6.35 },
  { ansi: '35', label: 'ANSI 35 (9,525 mm)', pitchMm: 9.525 },
  { ansi: '40', label: 'ANSI 40 (12,70 mm)', pitchMm: 12.7 },
  { ansi: '50', label: 'ANSI 50 (15,875 mm)', pitchMm: 15.875 },
  { ansi: '60', label: 'ANSI 60 (19,05 mm)', pitchMm: 19.05 },
  { ansi: '80', label: 'ANSI 80 (25,40 mm)', pitchMm: 25.4 },
  { ansi: '100', label: 'ANSI 100 (31,75 mm)', pitchMm: 31.75 },
  { ansi: '120', label: 'ANSI 120 (38,10 mm)', pitchMm: 38.1 },
];

export const STRAND_MULTIPLIERS: Record<1 | 2 | 3 | 4, number> = {
  1: 1.0,
  2: 1.7,
  3: 2.5,
  4: 3.3,
};

export interface ChainParams {
  ansi: AnsiChainNumber;
  z1: number;
  z2: number;
  centerDistMm: number;
  strands: 1 | 2 | 3 | 4;
  powerKw: number;
  n1Rpm: number;
  serviceFactorKs: number;
}

export const CHAIN_DEFAULT_PARAMS: ChainParams = {
  ansi: '40',
  z1: 17,
  z2: 51,
  centerDistMm: 450,
  strands: 1,
  powerKw: 4.5,
  n1Rpm: 900,
  serviceFactorKs: 1.2,
};

export interface ChainResult {
  valid: boolean;
  pitchMm: number;
  pitchIn: number;
  d1Mm: number;
  d2Mm: number;
  ratioI: number;
  n2Rpm: number;
  lCalcPitches: number;
  lAdoptedPitches: number;
  cAdjustedMm: number;
  vMs: number;
  pdKw: number;
  h1Hp: number;
  h1Kw: number;
  strandMult: number;
  hTotalKw: number;
  approved: boolean;
  warnings: ValidationMessage[];
  steps: Record<string, StepByStepInfo>;
}

export function calculateChain(params: ChainParams): ChainResult {
  const warnings: ValidationMessage[] = [];
  const pitchSpec =
    ANSI_CHAIN_PITCHES.find((item) => item.ansi === params.ansi) ??
    ANSI_CHAIN_PITCHES[2];
  const p = pitchSpec.pitchMm;
  const pIn = p / 25.4;
  const { z1, z2, centerDistMm: C, strands, powerKw: P, n1Rpm: n1, serviceFactorKs: Ks } =
    params;

  if (z1 < 6 || z2 < 6 || C <= 0 || P <= 0 || n1 <= 0 || Ks <= 0) {
    warnings.push({
      id: 'chain-invalid',
      severity: 'error',
      title: 'Parâmetros inválidos para corrente de rolos',
      description:
        'Exige-se z_{1} e z_{2} ≥ 6, distância entre centros C > 0, potência P > 0, rotação n_{1} > 0 e K_{s} > 0.',
    });
    return {
      valid: false,
      pitchMm: p,
      pitchIn: pIn,
      d1Mm: NaN,
      d2Mm: NaN,
      ratioI: NaN,
      n2Rpm: NaN,
      lCalcPitches: NaN,
      lAdoptedPitches: NaN,
      cAdjustedMm: NaN,
      vMs: NaN,
      pdKw: NaN,
      h1Hp: NaN,
      h1Kw: NaN,
      strandMult: STRAND_MULTIPLIERS[strands],
      hTotalKw: NaN,
      approved: false,
      warnings,
      steps: {},
    };
  }

  const d1Mm = p / Math.sin(Math.PI / z1);
  const d2Mm = p / Math.sin(Math.PI / z2);
  const ratioI = z2 / z1;
  const n2Rpm = n1 / ratioI;

  const minC = (d1Mm + d2Mm) / 2;
  if (C <= minC) {
    warnings.push({
      id: 'chain-center-overlap',
      severity: 'error',
      title: 'Distância entre centros menor que a soma dos raios',
      description: `A distância entre centros deve ser maior que ${(minC).toFixed(1)} mm para evitar interferência entre as rodas.`,
    });
  }

  const termDiff = Math.pow((z2 - z1) / (2 * Math.PI), 2);
  const lCalcPitches = (2 * C) / p + (z1 + z2) / 2 + termDiff * (p / C);
  const lAdoptedPitches = Math.max(2, Math.ceil(lCalcPitches / 2) * 2);

  const A = lAdoptedPitches - (z1 + z2) / 2;
  const disc = A * A - 8 * termDiff;
  const cAdjustedMm =
    disc >= 0 ? (p / 4) * (A + Math.sqrt(disc)) : C;

  const vMs = (z1 * p * n1) / 60000;
  const pdKw = P * Ks;
  const h1Hp =
    0.004 *
    Math.pow(z1, 1.08) *
    Math.pow(n1, 0.9) *
    Math.pow(pIn, 3 - 0.07 * pIn);
  const h1Kw = h1Hp * 0.745699872;
  const strandMult = STRAND_MULTIPLIERS[strands] ?? 1.0;
  const hTotalKw = h1Kw * strandMult;
  const approved = hTotalKw >= pdKw;

  if (z1 < 17) {
    warnings.push({
      id: 'chain-z1-low',
      severity: 'warning',
      title: `Pinhão com poucos dentes (z_{1} = ${z1} < 17)`,
      description:
        'Rodas motoras com menos de 17 dentes aumentam o efeito poligonal e a vibração na corrente.',
    });
  }
  if (z2 > 120) {
    warnings.push({
      id: 'chain-z2-high',
      severity: 'warning',
      title: `Coroa com muitos dentes (z_{2} = ${z2} > 120)`,
      description:
        'Com z_{2} > 120, pequenos alongamentos da corrente por desgaste provocam subida excessiva nos dentes.',
    });
  }
  if (vMs > 7) {
    warnings.push({
      id: 'chain-high-speed',
      severity: 'warning',
      title: `Velocidade linear elevada (${formatNumber(vMs, { maxDecimals: 2 })} m/s > 7 m/s)`,
      description:
        'Acima de ~7 m/s a lubrificação manual ou por gotejamento não é suficiente; utilize banho de óleo ou jato forçado.',
    });
  }
  if (!approved) {
    warnings.push({
      id: 'chain-power-fail',
      severity: 'warning',
      title: 'Capacidade da corrente inferior à potência de projeto (H < P_{d})',
      description:
        'Aumente o número de carreiras, escolha um passo ANSI maior ou aumente z_{1}.',
    });
  }

  const steps: Record<string, StepByStepInfo> = {
    diameters: {
      title: 'Diâmetros primitivos (D_{1} e D_{2})',
      equationLatex: 'D = \\frac{p}{\\operatorname{sen}(180^\\circ / z)}',
      substitutionLatex: `D_1 = \\frac{${formatLatexNum(p, 3)}}{\\operatorname{sen}(180^\\circ / ${z1})}, \\quad D_2 = \\frac{${formatLatexNum(p, 3)}}{\\operatorname{sen}(180^\\circ / ${z2})}`,
      resultLatex: `D_1 = ${formatLatexNum(d1Mm, 2)}\\text{ mm}, \\quad D_2 = ${formatLatexNum(d2Mm, 2)}\\text{ mm}`,
    },
    length: {
      title: 'Comprimento da corrente em passos (L)',
      equationLatex:
        'L = \\frac{2C}{p} + \\frac{z_1 + z_2}{2} + \\left(\\frac{z_2 - z_1}{2\\pi}\\right)^2 \\frac{p}{C}',
      substitutionLatex: `L_{\\text{calc}} = \\frac{2 \\cdot ${formatLatexNum(C)}}{${formatLatexNum(p, 3)}} + \\frac{${z1} + ${z2}}{2} + \\left(\\frac{${z2} - ${z1}}{2\\pi}\\right)^2 \\frac{${formatLatexNum(p, 3)}}{${formatLatexNum(C)}} = ${formatLatexNum(lCalcPitches, 3)}`,
      resultLatex: `L_{\\text{adotado}} = ${lAdoptedPitches}\\text{ passos (par superior)}`,
    },
    cAdj: {
      title: 'Distância entre centros ajustada (C_{ajustado})',
      equationLatex:
        'C_{\\text{aj}} = \\frac{p}{4} \\left[ A + \\sqrt{A^2 - 8\\left(\\frac{z_2 - z_1}{2\\pi}\\right)^2} \\right], \\quad A = L - \\frac{z_1 + z_2}{2}',
      substitutionLatex: `A = ${lAdoptedPitches} - \\frac{${z1} + ${z2}}{2} = ${formatLatexNum(A, 2)}`,
      resultLatex: `C_{\\text{aj}} = ${formatLatexNum(cAdjustedMm, 2)}\\text{ mm}`,
    },
    velocity: {
      title: 'Velocidade da corrente (v)',
      equationLatex: 'v = \\frac{z_1 \\cdot p \\cdot n_1}{60\\,000}',
      substitutionLatex: `v = \\frac{${z1} \\cdot ${formatLatexNum(p, 3)} \\cdot ${formatLatexNum(n1, 0)}}{60\\,000}`,
      resultLatex: `v = ${formatLatexNum(vMs, 3)}\\text{ m/s}`,
    },
    power: {
      title: 'Potência nominal vs. Potência de projeto',
      equationLatex:
        'P_d = P \\cdot K_s, \\qquad H_1 = 0{,}004\\,z_1^{1{,}08}\\,n_1^{0{,}9}\\,p_{\\text{pol}}^{3 - 0{,}07\\,p_{\\text{pol}}}\\text{ (hp)}',
      substitutionLatex: `P_d = ${formatLatexNum(P)} \\cdot ${formatLatexNum(Ks)} = ${formatLatexNum(pdKw, 3)}\\text{ kW}, \\quad H = ${formatLatexNum(h1Kw, 3)} \\cdot ${formatLatexNum(strandMult, 1)}`,
      resultLatex: `H = ${formatLatexNum(hTotalKw, 3)}\\text{ kW} \\; ${approved ? '\\ge' : '<'} \\; P_d = ${formatLatexNum(pdKw, 3)}\\text{ kW}`,
    },
  };

  return {
    valid: true,
    pitchMm: p,
    pitchIn: pIn,
    d1Mm,
    d2Mm,
    ratioI,
    n2Rpm,
    lCalcPitches,
    lAdoptedPitches,
    cAdjustedMm,
    vMs,
    pdKw,
    h1Hp,
    h1Kw,
    strandMult,
    hTotalKw,
    approved,
    warnings,
    steps,
  };
}
