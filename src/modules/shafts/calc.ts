import type { StepByStepInfo, ValidationMessage } from '../types';
import { formatLatexNum, formatNumber } from '../../utils/format';

export type ShaftMode = 'diameter' | 'check';

export interface ShaftParams {
  mode: ShaftMode;
  maNm: number;
  mmNm: number;
  taNm: number;
  tmNm: number;
  sutMpa: number;
  syMpa: number;
  seMpa: number;
  kf: number;
  kfs: number;
  safetyFactorTarget: number;
  adoptedDiamMm: number;
}

export const SHAFT_DEFAULT_PARAMS: ShaftParams = {
  mode: 'diameter',
  maNm: 140,
  mmNm: 0,
  taNm: 0,
  tmNm: 110,
  sutMpa: 580,
  syMpa: 430,
  seMpa: 210,
  kf: 1.7,
  kfs: 1.5,
  safetyFactorTarget: 2.0,
  adoptedDiamMm: 35,
};

export interface ShaftResult {
  valid: boolean;
  termA: number;
  termB: number;
  dGoodmanMm: number;
  dGerberMm: number;
  dEvaluatedMm: number;
  nGoodman: number;
  nGerber: number;
  sigmaMaxVonMisesMpa: number;
  nYield: number;
  warnings: ValidationMessage[];
  steps: Record<string, StepByStepInfo>;
}

export function calculateShaft(params: ShaftParams): ShaftResult {
  const warnings: ValidationMessage[] = [];
  const {
    mode,
    maNm,
    mmNm,
    taNm,
    tmNm,
    sutMpa,
    syMpa,
    seMpa,
    kf,
    kfs,
    safetyFactorTarget,
    adoptedDiamMm,
  } = params;

  if (
    maNm < 0 ||
    mmNm < 0 ||
    taNm < 0 ||
    tmNm < 0 ||
    (maNm === 0 && mmNm === 0 && taNm === 0 && tmNm === 0) ||
    sutMpa <= 0 ||
    syMpa <= 0 ||
    seMpa <= 0 ||
    kf < 1 ||
    kfs < 1 ||
    safetyFactorTarget <= 0 ||
    adoptedDiamMm <= 0
  ) {
    warnings.push({
      id: 'shaft-invalid',
      severity: 'error',
      title: 'Parâmetros inválidos para o eixo',
      description: 'Garanta carregamentos não nulos, resistências positivas, K_{f} ≥ 1 e diâmetro > 0.',
    });
    return {
      valid: false,
      termA: NaN,
      termB: NaN,
      dGoodmanMm: NaN,
      dGerberMm: NaN,
      dEvaluatedMm: NaN,
      nGoodman: NaN,
      nGerber: NaN,
      sigmaMaxVonMisesMpa: NaN,
      nYield: NaN,
      warnings,
      steps: {},
    };
  }

  const sePa = seMpa * 1e6;
  const sutPa = sutMpa * 1e6;

  const termA = Math.sqrt(4 * Math.pow(kf * maNm, 2) + 3 * Math.pow(kfs * taNm, 2));
  const termB = Math.sqrt(4 * Math.pow(kf * mmNm, 2) + 3 * Math.pow(kfs * tmNm, 2));

  const dGoodmanM = Math.cbrt(
    ((16 * safetyFactorTarget) / Math.PI) * (termA / sePa + termB / sutPa)
  );
  const dGoodmanMm = dGoodmanM * 1000;

  let dGerberM: number;
  if (termA <= 1e-9) {
    dGerberM = Math.cbrt(((16 * safetyFactorTarget) / Math.PI) * (termB / sutPa));
  } else {
    const inner = Math.sqrt(1 + Math.pow((2 * termB * sePa) / (termA * sutPa), 2));
    dGerberM = Math.cbrt(((8 * safetyFactorTarget * termA) / (Math.PI * sePa)) * (1 + inner));
  }
  const dGerberMm = dGerberM * 1000;

  const dEvaluatedMm = mode === 'diameter' ? dGoodmanMm : adoptedDiamMm;
  const dEvalM = dEvaluatedMm / 1000;
  const d3 = Math.pow(dEvalM, 3);

  const nGoodman = (Math.PI * d3) / (16 * (termA / sePa + termB / sutPa));

  let nGerber: number;
  if (termA <= 1e-9) {
    nGerber = (Math.PI * d3 * sutPa) / (16 * termB);
  } else if (termB <= 1e-9) {
    nGerber = (Math.PI * d3 * sePa) / (16 * termA);
  } else {
    const xA = (16 * termA) / (Math.PI * d3 * sePa);
    const xB = (16 * termB) / (Math.PI * d3 * sutPa);
    nGerber = (-xA + Math.sqrt(xA * xA + 4 * xB * xB)) / (2 * xB * xB);
  }

  const mPeak = maNm + mmNm;
  const tPeak = taNm + tmNm;
  const sigmaMaxVonMisesPa =
    (16 / (Math.PI * d3)) *
    Math.sqrt(4 * Math.pow(kf * mPeak, 2) + 3 * Math.pow(kfs * tPeak, 2));
  const sigmaMaxVonMisesMpa = sigmaMaxVonMisesPa / 1e6;
  const nYield = syMpa / sigmaMaxVonMisesMpa;

  if (nYield < 1.2) {
    warnings.push({
      id: 'shaft-yield',
      severity: nYield < 1 ? 'error' : 'warning',
      title: `Segurança ao escoamento estático n_{y} = ${formatNumber(nYield, { maxDecimals: 2 })} (< 1,2)`,
      description: 'A tensão de pico aproxima-se de S_{y}. Aumente o diâmetro adotado ou suavize o adoçamento.',
    });
  }
  if (mode === 'check' && nGoodman < safetyFactorTarget) {
    warnings.push({
      id: 'shaft-ng-low',
      severity: nGoodman < 1 ? 'error' : 'warning',
      title: `Diâmetro adotado resulta em n_{Goodman} = ${formatNumber(nGoodman, { maxDecimals: 2 })} (< alvo ${formatNumber(safetyFactorTarget, { maxDecimals: 2 })})`,
      description: `Para atingir o alvo pelo critério DE-Goodman recomenda-se d ≥ ${formatNumber(dGoodmanMm, { maxDecimals: 2 })} mm.`,
    });
  }

  const steps: Record<string, StepByStepInfo> = {
    ab: {
      title: 'Termos equivalentes A (alternado) e B (médio)',
      equationLatex:
        'A = \\sqrt{4(K_f M_a)^2 + 3(K_{fs} T_a)^2},\\quad B = \\sqrt{4(K_f M_m)^2 + 3(K_{fs} T_m)^2}',
      substitutionLatex: `A = \\sqrt{4(${formatLatexNum(kf, 2)}\\cdot${formatLatexNum(maNm, 1)})^2 + 3(${formatLatexNum(kfs, 2)}\\cdot${formatLatexNum(taNm, 1)})^2}`,
      resultLatex: `A = ${formatLatexNum(termA, 2)}\\text{ N}\\cdot\\text{m},\\quad B = ${formatLatexNum(termB, 2)}\\text{ N}\\cdot\\text{m}`,
    },
    dGoodman: {
      title: 'Diâmetro mínimo DE-Goodman (Shigley Eq. 7-7)',
      equationLatex:
        'd = \\left\\{\\frac{16\\,n}{\\pi}\\left[\\frac{A}{S_e} + \\frac{B}{S_{ut}}\\right]\\right\\}^{1/3}',
      substitutionLatex: `d = \\left\\{\\frac{16\\cdot${formatLatexNum(safetyFactorTarget, 2)}}{\\pi}\\left[\\frac{${formatLatexNum(termA, 2)}}{${formatLatexNum(seMpa, 1)}\\cdot 10^6} + \\frac{${formatLatexNum(termB, 2)}}{${formatLatexNum(sutMpa, 1)}\\cdot 10^6}\\right]\\right\\}^{1/3}`,
      resultLatex: `d_{\\text{Goodman}} = ${formatLatexNum(dGoodmanMm, 2)}\\text{ mm}`,
    },
    dGerber: {
      title: 'Diâmetro mínimo DE-Gerber (Shigley Eq. 7-9)',
      equationLatex:
        'd = \\left\\{\\frac{8\\,n\\,A}{\\pi\\,S_e}\\left[1 + \\sqrt{1 + \\left(\\frac{2 B S_e}{A S_{ut}}\\right)^2}\\right]\\right\\}^{1/3}',
      substitutionLatex: `A = ${formatLatexNum(termA, 2)},\\; B = ${formatLatexNum(termB, 2)},\\; S_e = ${formatLatexNum(seMpa, 1)}\\text{ MPa}`,
      resultLatex: `d_{\\text{Gerber}} = ${formatLatexNum(dGerberMm, 2)}\\text{ mm}`,
    },
    ny: {
      title: 'Verificação ao escoamento estático (von Mises / Langer)',
      equationLatex:
        "\\sigma'_{\\max} = \\frac{16}{\\pi d^3}\\sqrt{4[K_f(M_a+M_m)]^2 + 3[K_{fs}(T_a+T_m)]^2},\\quad n_y = \\frac{S_y}{\\sigma'_{\\max}}",
      substitutionLatex: `\\sigma'_{\\max} = ${formatLatexNum(sigmaMaxVonMisesMpa, 2)}\\text{ MPa},\\quad n_y = \\frac{${formatLatexNum(syMpa, 1)}}{${formatLatexNum(sigmaMaxVonMisesMpa, 2)}}`,
      resultLatex: `n_y = ${formatLatexNum(nYield, 3)}`,
    },
  };

  return {
    valid: true,
    termA,
    termB,
    dGoodmanMm,
    dGerberMm,
    dEvaluatedMm,
    nGoodman,
    nGerber,
    sigmaMaxVonMisesMpa,
    nYield,
    warnings,
    steps,
  };
}
