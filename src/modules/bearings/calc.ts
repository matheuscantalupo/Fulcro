import type { StepByStepInfo, ValidationMessage } from '../types';
import { formatLatexNum, formatNumber } from '../../utils/format';

export type BearingType = 'ball' | 'roller';

export interface BearingsParams {
  bearingType: BearingType;
  frKn: number;
  faKn: number;
  rotationFactorV: number;
  factorX: number;
  factorY: number;
  appFactorKa: number;
  rpm: number;
  cCatalogKn: number;
  desiredHours: number;
  reliabilityPct: number;
}

export const BEARINGS_DEFAULT_PARAMS: BearingsParams = {
  bearingType: 'ball',
  frKn: 4.5,
  faKn: 1.2,
  rotationFactorV: 1.0,
  factorX: 0.56,
  factorY: 1.45,
  appFactorKa: 1.2,
  rpm: 1200,
  cCatalogKn: 35.1,
  desiredHours: 12000,
  reliabilityPct: 95,
};

export interface BearingsResult {
  valid: boolean;
  exponentP: number;
  pEquivKn: number;
  l10RevM: number;
  l10Hours: number;
  a1Reliability: number;
  lnaHours: number;
  cReqKn: number;
  capacityRatio: number;
  warnings: ValidationMessage[];
  steps: Record<string, StepByStepInfo>;
}

export function calculateBearings(params: BearingsParams): BearingsResult {
  const warnings: ValidationMessage[] = [];
  const {
    bearingType,
    frKn,
    faKn,
    rotationFactorV,
    factorX,
    factorY,
    appFactorKa,
    rpm,
    cCatalogKn,
    desiredHours,
    reliabilityPct,
  } = params;

  const rFrac = reliabilityPct / 100;
  if (
    frKn < 0 ||
    faKn < 0 ||
    (frKn === 0 && faKn === 0) ||
    rotationFactorV <= 0 ||
    factorX < 0 ||
    factorY < 0 ||
    appFactorKa <= 0 ||
    rpm <= 0 ||
    cCatalogKn <= 0 ||
    desiredHours <= 0 ||
    rFrac <= 0 ||
    rFrac >= 1
  ) {
    warnings.push({
      id: 'bearings-invalid',
      severity: 'error',
      title: 'Parâmetros inválidos para o rolamento',
      description: 'Verifique cargas não nulas, n > 0, C > 0, L_{d} > 0 e confiabilidade entre 50% e 99,99%.',
    });
    return {
      valid: false,
      exponentP: NaN,
      pEquivKn: NaN,
      l10RevM: NaN,
      l10Hours: NaN,
      a1Reliability: NaN,
      lnaHours: NaN,
      cReqKn: NaN,
      capacityRatio: NaN,
      warnings,
      steps: {},
    };
  }

  const exponentP = bearingType === 'ball' ? 3 : 10 / 3;
  const pEquivKn = appFactorKa * (factorX * rotationFactorV * frKn + factorY * faKn);
  const l10RevM = Math.pow(cCatalogKn / pEquivKn, exponentP);
  const l10Hours = (1e6 * l10RevM) / (60 * rpm);

  // Fórmula Weibull de 3 parâmetros (Shigley Eq. 11-4): x0 = 0,02, theta - x0 = 4,439, b = 1,483
  const a1Reliability = Math.max(
    0.02,
    0.02 + 4.439 * Math.pow(Math.log(1 / rFrac), 1 / 1.483)
  );
  const lnaHours = a1Reliability * l10Hours;
  const l10ReqRevM = (60 * rpm * desiredHours) / (1e6 * a1Reliability);
  const cReqKn = pEquivKn * Math.pow(l10ReqRevM, 1 / exponentP);
  const capacityRatio = cCatalogKn / cReqKn;

  if (lnaHours < desiredHours) {
    warnings.push({
      id: 'bearings-life-low',
      severity: 'warning',
      title: `Vida ajustada (${formatNumber(lnaHours, { maxDecimals: 0 })} h) abaixo da meta (${formatNumber(desiredHours, { maxDecimals: 0 })} h)`,
      description: `Selecione um rolamento com capacidade dinâmica C ≥ ${formatNumber(cReqKn, { maxDecimals: 2 })} kN.`,
    });
  }

  const steps: Record<string, StepByStepInfo> = {
    pEquiv: {
      title: 'Carga radial equivalente (P)',
      equationLatex: 'P = K_a \\cdot (X \\cdot V \\cdot F_r + Y \\cdot F_a)',
      substitutionLatex: `P = ${formatLatexNum(appFactorKa, 2)} \\cdot (${formatLatexNum(factorX, 2)} \\cdot ${formatLatexNum(rotationFactorV, 2)} \\cdot ${formatLatexNum(frKn, 2)} + ${formatLatexNum(factorY, 2)} \\cdot ${formatLatexNum(faKn, 2)})`,
      resultLatex: `P = ${formatLatexNum(pEquivKn, 3)}\\text{ kN}`,
    },
    l10: {
      title: 'Vida nominal básica (L_{10} e L_{10h})',
      equationLatex: 'L_{10} = \\left(\\frac{C}{P}\\right)^p,\\quad L_{10h} = \\frac{10^6 \\cdot L_{10}}{60 \\cdot n}',
      substitutionLatex: `L_{10} = \\left(\\frac{${formatLatexNum(cCatalogKn, 2)}}{${formatLatexNum(pEquivKn, 3)}}\\right)^{${bearingType === 'ball' ? '3' : '10/3'}} = ${formatLatexNum(l10RevM, 2)}\\times 10^6\\text{ rev}`,
      resultLatex: `L_{10h} = ${formatLatexNum(l10Hours, 0)}\\text{ h}`,
    },
    a1: {
      title: 'Fator de confiabilidade (a_{1} — Weibull / ISO 281)',
      equationLatex: 'a_1 = 0{,}02 + 4{,}439\\,\\left[\\ln\\left(\\frac{1}{R}\\right)\\right]^{1/1{,}483}',
      substitutionLatex: `a_1 = 0{,}02 + 4{,}439\\,\\left[\\ln\\left(\\frac{1}{${formatLatexNum(rFrac, 3)}}\\right)\\right]^{0{,}6743}`,
      resultLatex: `a_1 = ${formatLatexNum(a1Reliability, 3)} \\implies L_{na} = ${formatLatexNum(lnaHours, 0)}\\text{ h}`,
    },
    cReq: {
      title: 'Capacidade dinâmica requerida (C_{req})',
      equationLatex: 'C_{\\text{req}} = P \\cdot \\left(\\frac{60\\,n\\,L_d}{10^6\\,a_1}\\right)^{1/p}',
      substitutionLatex: `C_{\\text{req}} = ${formatLatexNum(pEquivKn, 3)} \\cdot \\left(\\frac{60 \\cdot ${formatLatexNum(rpm, 0)} \\cdot ${formatLatexNum(desiredHours, 0)}}{10^6 \\cdot ${formatLatexNum(a1Reliability, 3)}}\\right)^{${bearingType === 'ball' ? '1/3' : '3/10'}}`,
      resultLatex: `C_{\\text{req}} = ${formatLatexNum(cReqKn, 2)}\\text{ kN}`,
    },
  };

  return {
    valid: true,
    exponentP,
    pEquivKn,
    l10RevM,
    l10Hours,
    a1Reliability,
    lnaHours,
    cReqKn,
    capacityRatio,
    warnings,
    steps,
  };
}
