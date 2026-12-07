import type { StepByStepInfo, ValidationMessage } from '../types';
import { formatLatexNum, formatNumber } from '../../utils/format';

export type SpringMaterialId = 'A227' | 'A228' | 'A229' | 'A232' | 'A401';
export type SpringEndType =
  | 'simples'
  | 'retificada'
  | 'esquadrada'
  | 'esquadrada_retificada';
export type SpringEndCondition =
  | 'ambas_paralelas'
  | 'fixa_articulada'
  | 'ambas_articuladas'
  | 'engastada_livre';

export interface SpringMaterialSpec {
  id: SpringMaterialId;
  name: string;
  A: number;
  mExp: number;
  G_Gpa: number;
  ssyFactorNoSet: number;
  ssyFactorSet: number;
  diametersMm: number[];
}

export const SPRING_MATERIALS: Record<SpringMaterialId, SpringMaterialSpec> = {
  A227: {
    id: 'A227',
    name: 'ASTM A227 (Trefilado a frio)',
    A: 1753.3,
    mExp: 0.1822,
    G_Gpa: 80.8,
    ssyFactorNoSet: 0.45,
    ssyFactorSet: 0.6,
    diametersMm: [
      0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.4, 1.6, 1.8, 2, 2.2, 2.8, 3, 3.5, 4, 4.5, 5,
      5.5, 6, 6.5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16,
    ],
  },
  A228: {
    id: 'A228',
    name: 'ASTM A228 (Fio musical)',
    A: 2153.5,
    mExp: 0.1625,
    G_Gpa: 80.8,
    ssyFactorNoSet: 0.45,
    ssyFactorSet: 0.6,
    diametersMm: [
      0.1, 0.12, 0.16, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65,
      0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.4, 1.6, 1.8, 2, 2.2, 2.8, 3, 3.5, 4, 4.5, 5,
      5.5, 6, 6.5,
    ],
  },
  A229: {
    id: 'A229',
    name: 'ASTM A229 (Temperado em óleo)',
    A: 1831.2,
    mExp: 0.1833,
    G_Gpa: 80.2,
    ssyFactorNoSet: 0.5,
    ssyFactorSet: 0.65,
    diametersMm: [
      0.5, 0.55, 0.6, 0.65, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.4, 1.6, 1.8, 2, 2.2,
      2.8, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16,
    ],
  },
  A232: {
    id: 'A232',
    name: 'ASTM A232 (Cromo-vanádio)',
    A: 1909.9,
    mExp: 0.1453,
    G_Gpa: 77.2,
    ssyFactorNoSet: 0.5,
    ssyFactorSet: 0.65,
    diametersMm: [
      0.9, 1, 1.1, 1.2, 1.4, 1.6, 1.8, 2, 2.2, 2.8, 3, 3.5, 4, 4.5, 5, 5.5, 6,
      6.5, 7, 8, 9, 10, 11,
    ],
  },
  A401: {
    id: 'A401',
    name: 'ASTM A401 (Cromo-silício)',
    A: 2059.2,
    mExp: 0.0934,
    G_Gpa: 77.2,
    ssyFactorNoSet: 0.5,
    ssyFactorSet: 0.65,
    diametersMm: [
      1.6, 1.8, 2, 2.2, 2.8, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 8, 9,
    ],
  },
};

export const SPRING_END_TYPES: Record<
  SpringEndType,
  { label: string; extraCoils: number; solidExtraX: number }
> = {
  simples: { label: 'Simples', extraCoils: 0, solidExtraX: 1 },
  retificada: { label: 'Retificada', extraCoils: 1, solidExtraX: 0 },
  esquadrada: { label: 'Esquadrada', extraCoils: 2, solidExtraX: 1 },
  esquadrada_retificada: {
    label: 'Esquadrada e retificada',
    extraCoils: 2,
    solidExtraX: 0,
  },
};

export const SPRING_END_CONDITIONS: Record<
  SpringEndCondition,
  { label: string; alpha: number }
> = {
  ambas_paralelas: { label: 'Ambas paralelas', alpha: 0.5 },
  fixa_articulada: { label: 'Uma fixa e outra articulada', alpha: 0.707 },
  ambas_articuladas: { label: 'Ambas articuladas', alpha: 1.0 },
  engastada_livre: { label: 'Uma engastada e outra livre', alpha: 2.0 },
};

export interface SpringParams {
  fMaxN: number;
  fMinN: number;
  yMm: number;
  materialId: SpringMaterialId;
  dMm: number;
  cIndex: number;
  setRemoval: boolean;
  endType: SpringEndType;
  endCondition: SpringEndCondition;
}

export const SPRING_DEFAULT_PARAMS: SpringParams = {
  fMaxN: 735,
  fMinN: 122.5,
  yMm: 5,
  materialId: 'A228',
  dMm: 4,
  cIndex: 4,
  setRemoval: true,
  endType: 'esquadrada_retificada',
  endCondition: 'ambas_paralelas',
};

export interface SpringResult {
  valid: boolean;
  dMeanMm: number;
  kNmm: number;
  fsN: number;
  kw: number;
  ks: number;
  factorUsed: number;
  tauSolidMpa: number;
  sutMpa: number;
  ssyMpa: number;
  nSolid: number;
  naCalc: number;
  naAdopted: number;
  nt: number;
  lsMm: number;
  yIniMm: number;
  yClashMm: number;
  l0Mm: number;
  bucklingLimitMm: number;
  bucklingSafe: boolean;
  warnings: ValidationMessage[];
  steps: Record<string, StepByStepInfo>;
}

export function calculateSpring(params: SpringParams): SpringResult {
  const warnings: ValidationMessage[] = [];
  const mat = SPRING_MATERIALS[params.materialId] ?? SPRING_MATERIALS.A228;
  const endSpec = SPRING_END_TYPES[params.endType];
  const condSpec = SPRING_END_CONDITIONS[params.endCondition];

  const { fMaxN, fMinN, yMm, dMm, cIndex: C, setRemoval } = params;

  if (fMaxN <= fMinN || fMinN < 0 || yMm <= 0 || dMm <= 0 || C <= 1) {
    warnings.push({
      id: 'spring-invalid-inputs',
      severity: 'error',
      title: 'Parâmetros inválidos para a mola',
      description:
        'Exige-se F_máx > F_mín ≥ 0, percurso y > 0, diâmetro d > 0 e índice C > 1.',
    });
    return {
      valid: false,
      dMeanMm: NaN,
      kNmm: NaN,
      fsN: NaN,
      kw: NaN,
      ks: NaN,
      factorUsed: NaN,
      tauSolidMpa: NaN,
      sutMpa: NaN,
      ssyMpa: NaN,
      nSolid: NaN,
      naCalc: NaN,
      naAdopted: NaN,
      nt: NaN,
      lsMm: NaN,
      yIniMm: NaN,
      yClashMm: NaN,
      l0Mm: NaN,
      bucklingLimitMm: NaN,
      bucklingSafe: false,
      warnings,
      steps: {},
    };
  }

  const dMeanMm = dMm * C;
  const kNmm = (fMaxN - fMinN) / yMm;
  const fsN = fMaxN + 0.15 * (fMaxN - fMinN);
  const kw = (4 * C - 1) / (4 * C - 4) + 0.615 / C;
  const ks = 1 + 0.5 / C;
  const factorUsed = setRemoval ? ks : kw;
  const tauSolidMpa =
    (factorUsed * 8 * fsN * dMeanMm) / (Math.PI * Math.pow(dMm, 3));

  const sutMpa = mat.A / Math.pow(dMm, mat.mExp);
  const ssyFraction = setRemoval ? mat.ssyFactorSet : mat.ssyFactorNoSet;
  const ssyMpa = ssyFraction * sutMpa;
  const nSolid = ssyMpa / tauSolidMpa;

  const naCalc =
    (Math.pow(dMm, 4) * mat.G_Gpa * 1000) /
    (8 * Math.pow(dMeanMm, 3) * kNmm);
  const naAdopted = Math.ceil(naCalc * 4) / 4;
  const nt = naAdopted + endSpec.extraCoils;
  const lsMm = dMm * (nt + endSpec.solidExtraX);

  const yIniMm = fMinN / kNmm;
  const yClashMm = 0.15 * yMm;
  const l0Mm = lsMm + yMm + yIniMm + yClashMm;
  const bucklingLimitMm = (2.63 * dMeanMm) / condSpec.alpha;
  const bucklingSafe = l0Mm < bucklingLimitMm;

  if (C < 4 || C > 12) {
    warnings.push({
      id: 'spring-c-range',
      severity: 'warning',
      title: `Índice de mola C = ${formatNumber(C, { maxDecimals: 2 })} fora da faixa recomendada (4–12)`,
      description:
        'Budynas recomenda 4 ≤ C ≤ 12 para evitar encruamento severo na fabricação (C < 4) ou emaranhamento (C > 12).',
    });
  }
  if (naAdopted < 3 || naAdopted > 15) {
    warnings.push({
      id: 'spring-na-range',
      severity: 'warning',
      title: `Espiras ativas Na = ${formatNumber(naAdopted, { maxDecimals: 2 })} fora da faixa recomendada (3–15)`,
      description:
        'Budynas recomenda 3 ≤ Na ≤ 15 para manter linearidade e estabilidade.',
    });
  }
  if (nSolid < 1.2) {
    warnings.push({
      id: 'spring-n-low',
      severity: 'warning',
      title: `Coeficiente de segurança no fechamento n = ${formatNumber(nSolid, { maxDecimals: 3 })} < 1,2`,
      description:
        'Recomenda-se n ≥ 1,2 na condição sólida (Budynas). Aumente d, reduza F_máx ou altere o material.',
    });
  }
  if (!bucklingSafe) {
    warnings.push({
      id: 'spring-buckling',
      severity: 'warning',
      title: 'Risco de flambagem lateral',
      description: `L₀ (${formatNumber(l0Mm, { maxDecimals: 2 })} mm) ≥ limite (${formatNumber(bucklingLimitMm, { maxDecimals: 2 })} mm). Considere guia interno/externo ou altere D/C.`,
    });
  }

  const steps: Record<string, StepByStepInfo> = {
    dMean: {
      title: 'Diâmetro médio da hélice (D)',
      equationLatex: 'D = d \\cdot C',
      substitutionLatex: `D = ${formatLatexNum(dMm)} \\cdot ${formatLatexNum(C)}`,
      resultLatex: `D = ${formatLatexNum(dMeanMm, 2)}\\text{ mm}`,
    },
    k: {
      title: 'Constante elástica da mola (k)',
      equationLatex: 'k = \\frac{F_{\\max} - F_{\\min}}{y}',
      substitutionLatex: `k = \\frac{${formatLatexNum(fMaxN)} - ${formatLatexNum(fMinN)}}{${formatLatexNum(yMm)}}`,
      resultLatex: `k = ${formatLatexNum(kNmm, 2)}\\text{ N/mm}`,
    },
    fs: {
      title: 'Força no fechamento sólido (Fs)',
      equationLatex: 'F_s = F_{\\max} + 0{,}15\\,(F_{\\max} - F_{\\min})',
      substitutionLatex: `F_s = ${formatLatexNum(fMaxN)} + 0{,}15\\,(${formatLatexNum(fMaxN)} - ${formatLatexNum(fMinN)})`,
      resultLatex: `F_s = ${formatLatexNum(fsN, 3)}\\text{ N}`,
    },
    factor: {
      title: setRemoval
        ? 'Fator de correção de cisalhamento (Ks)'
        : 'Fator de Wahl (Kw)',
      equationLatex: setRemoval
        ? 'K_s = 1 + \\frac{0{,}5}{C}'
        : 'K_w = \\frac{4C - 1}{4C - 4} + \\frac{0{,}615}{C}',
      substitutionLatex: setRemoval
        ? `K_s = 1 + \\frac{0{,}5}{${formatLatexNum(C)}}`
        : `K_w = \\frac{4\\cdot${formatLatexNum(C)} - 1}{4\\cdot${formatLatexNum(C)} - 4} + \\frac{0{,}615}{${formatLatexNum(C)}}`,
      resultLatex: `${setRemoval ? 'K_s' : 'K_w'} = ${formatLatexNum(factorUsed, 5)}`,
    },
    tauSolid: {
      title: 'Tensão cisalhante no fechamento (τs)',
      equationLatex:
        '\\tau_s = K \\cdot \\frac{8 \\cdot F_s \\cdot D}{\\pi \\cdot d^3}',
      substitutionLatex: `\\tau_s = ${formatLatexNum(factorUsed, 5)} \\cdot \\frac{8 \\cdot ${formatLatexNum(fsN, 3)} \\cdot ${formatLatexNum(dMeanMm)}}{\\pi \\cdot ${formatLatexNum(dMm)}^3}`,
      resultLatex: `\\tau_s = ${formatLatexNum(tauSolidMpa, 3)}\\text{ MPa}`,
    },
    sut: {
      title: 'Resistência última à tração (Sut)',
      equationLatex: 'S_{ut} = \\frac{A}{d^m}',
      substitutionLatex: `S_{ut} = \\frac{${formatLatexNum(mat.A, 1)}}{${formatLatexNum(dMm)}^{${formatLatexNum(mat.mExp, 4)}}}`,
      resultLatex: `S_{ut} = ${formatLatexNum(sutMpa, 2)}\\text{ MPa}`,
    },
    ssy: {
      title: 'Resistência ao escoamento por torção (Ssy)',
      equationLatex: `S_{sy} = ${formatLatexNum(ssyFraction, 2)} \\cdot S_{ut}`,
      substitutionLatex: `S_{sy} = ${formatLatexNum(ssyFraction, 2)} \\cdot ${formatLatexNum(sutMpa, 2)}`,
      resultLatex: `S_{sy} = ${formatLatexNum(ssyMpa, 2)}\\text{ MPa}`,
    },
    nSolid: {
      title: 'Coeficiente de segurança no fechamento (n)',
      equationLatex: 'n = \\frac{S_{sy}}{\\tau_s}',
      substitutionLatex: `n = \\frac{${formatLatexNum(ssyMpa, 2)}}{${formatLatexNum(tauSolidMpa, 3)}}`,
      resultLatex: `n = ${formatLatexNum(nSolid, 4)}`,
    },
    na: {
      title: 'Número de espiras ativas (Na)',
      equationLatex: 'N_a = \\frac{d^4 \\cdot G \\cdot 1000}{8 \\cdot D^3 \\cdot k}',
      substitutionLatex: `N_a = \\frac{${formatLatexNum(dMm)}^4 \\cdot ${formatLatexNum(mat.G_Gpa, 1)} \\cdot 1000}{8 \\cdot ${formatLatexNum(dMeanMm)}^3 \\cdot ${formatLatexNum(kNmm, 2)}} = ${formatLatexNum(naCalc, 3)}`,
      resultLatex: `N_{a,\\text{adotado}} = ${formatLatexNum(naAdopted, 2)}\\text{ espiras}`,
    },
    ls: {
      title: 'Comprimento sólido (Ls)',
      equationLatex: 'L_s = d \\cdot (N_t + x)',
      substitutionLatex: `L_s = ${formatLatexNum(dMm)} \\cdot (${formatLatexNum(nt, 2)} + ${endSpec.solidExtraX})`,
      resultLatex: `L_s = ${formatLatexNum(lsMm, 2)}\\text{ mm}`,
    },
    l0: {
      title: 'Comprimento livre (L₀)',
      equationLatex: 'L_0 = L_s + y + y_{\\text{ini}} + 0{,}15\\,y',
      substitutionLatex: `L_0 = ${formatLatexNum(lsMm, 2)} + ${formatLatexNum(yMm)} + ${formatLatexNum(yIniMm, 2)} + ${formatLatexNum(yClashMm, 2)}`,
      resultLatex: `L_0 = ${formatLatexNum(l0Mm, 2)}\\text{ mm}`,
    },
    buckling: {
      title: 'Limite de flambagem (L₀,máx)',
      equationLatex: 'L_{0,\\max} = \\frac{2{,}63 \\cdot D}{\\alpha}',
      substitutionLatex: `L_{0,\\max} = \\frac{2{,}63 \\cdot ${formatLatexNum(dMeanMm)}}{${formatLatexNum(condSpec.alpha, 3)}}`,
      resultLatex: `L_{0,\\max} = ${formatLatexNum(bucklingLimitMm, 2)}\\text{ mm}`,
    },
  };

  return {
    valid: true,
    dMeanMm,
    kNmm,
    fsN,
    kw,
    ks,
    factorUsed,
    tauSolidMpa,
    sutMpa,
    ssyMpa,
    nSolid,
    naCalc,
    naAdopted,
    nt,
    lsMm,
    yIniMm,
    yClashMm,
    l0Mm,
    bucklingLimitMm,
    bucklingSafe,
    warnings,
    steps,
  };
}
