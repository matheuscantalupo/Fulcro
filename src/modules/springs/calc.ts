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

export type SpringFatigueCriterion = 'goodman' | 'gerber' | 'sines';

export interface SpringParams {
  designMode?: 'static' | 'dynamic';
  fMaxN: number;
  fMinN: number;
  yMm: number;
  materialId: SpringMaterialId;
  dMm: number;
  cIndex: number;
  setRemoval: boolean;
  endType: SpringEndType;
  endCondition: SpringEndCondition;
  shotPeened?: boolean;
  fatigueCriterion?: SpringFatigueCriterion;
  opFreqHz?: number;
}

export const SPRING_DEFAULT_PARAMS: SpringParams = {
  designMode: 'static',
  fMaxN: 735,
  fMinN: 122.5,
  yMm: 5,
  materialId: 'A228',
  dMm: 4,
  cIndex: 4,
  setRemoval: true,
  endType: 'esquadrada_retificada',
  endCondition: 'ambas_paralelas',
  shotPeened: false,
  fatigueCriterion: 'goodman',
  opFreqHz: 15,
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

export interface DynamicSpringResult {
  valid: boolean;
  base: SpringResult;
  faN: number;
  fmN: number;
  tauAMpa: number;
  tauMMpa: number;
  tauMaxMpa: number;
  tauMinMpa: number;
  ssuMpa: number;
  ssaMpa: number;
  ssmMpa: number;
  sseMpa: number;
  nf: number;
  ny: number;
  activeMassKg: number;
  naturalFreqHz: number;
  surgeRatio: number;
  surgeSafe: boolean;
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
        'Exige-se F_{máx} > F_{mín} ≥ 0, percurso y > 0, diâmetro d > 0 e índice C > 1.',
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
      title: `Espiras ativas N_{a} = ${formatNumber(naAdopted, { maxDecimals: 2 })} fora da faixa recomendada (3–15)`,
      description:
        'Budynas recomenda 3 ≤ N_{a} ≤ 15 para manter linearidade e estabilidade.',
    });
  }
  if (nSolid < 1.2) {
    warnings.push({
      id: 'spring-n-low',
      severity: 'warning',
      title: `Coeficiente de segurança no fechamento n = ${formatNumber(nSolid, { maxDecimals: 3 })} < 1,2`,
      description:
        'Recomenda-se n ≥ 1,2 na condição sólida (Budynas). Aumente d, reduza F_{máx} ou altere o material.',
    });
  }
  if (!bucklingSafe) {
    warnings.push({
      id: 'spring-buckling',
      severity: 'warning',
      title: 'Risco de flambagem lateral',
      description: `L_{0} (${formatNumber(l0Mm, { maxDecimals: 2 })} mm) ≥ limite (${formatNumber(bucklingLimitMm, { maxDecimals: 2 })} mm). Considere guia interno/externo ou altere D/C.`,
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
      title: 'Força no fechamento sólido (F_{s})',
      equationLatex: 'F_s = F_{\\max} + 0{,}15\\,(F_{\\max} - F_{\\min})',
      substitutionLatex: `F_s = ${formatLatexNum(fMaxN)} + 0{,}15\\,(${formatLatexNum(fMaxN)} - ${formatLatexNum(fMinN)})`,
      resultLatex: `F_s = ${formatLatexNum(fsN, 3)}\\text{ N}`,
    },
    factor: {
      title: setRemoval
        ? 'Fator de correção de cisalhamento (K_{s})'
        : 'Fator de Wahl (K_{w})',
      equationLatex: setRemoval
        ? 'K_s = 1 + \\frac{0{,}5}{C}'
        : 'K_w = \\frac{4C - 1}{4C - 4} + \\frac{0{,}615}{C}',
      substitutionLatex: setRemoval
        ? `K_s = 1 + \\frac{0{,}5}{${formatLatexNum(C)}}`
        : `K_w = \\frac{4\\cdot${formatLatexNum(C)} - 1}{4\\cdot${formatLatexNum(C)} - 4} + \\frac{0{,}615}{${formatLatexNum(C)}}`,
      resultLatex: `${setRemoval ? 'K_s' : 'K_w'} = ${formatLatexNum(factorUsed, 5)}`,
    },
    tauSolid: {
      title: 'Tensão cisalhante no fechamento (τ_{s})',
      equationLatex:
        '\\tau_s = K \\cdot \\frac{8 \\cdot F_s \\cdot D}{\\pi \\cdot d^3}',
      substitutionLatex: `\\tau_s = ${formatLatexNum(factorUsed, 5)} \\cdot \\frac{8 \\cdot ${formatLatexNum(fsN, 3)} \\cdot ${formatLatexNum(dMeanMm)}}{\\pi \\cdot ${formatLatexNum(dMm)}^3}`,
      resultLatex: `\\tau_s = ${formatLatexNum(tauSolidMpa, 3)}\\text{ MPa}`,
    },
    sut: {
      title: 'Resistência última à tração (S_{ut})',
      equationLatex: 'S_{ut} = \\frac{A}{d^m}',
      substitutionLatex: `S_{ut} = \\frac{${formatLatexNum(mat.A, 1)}}{${formatLatexNum(dMm)}^{${formatLatexNum(mat.mExp, 4)}}}`,
      resultLatex: `S_{ut} = ${formatLatexNum(sutMpa, 2)}\\text{ MPa}`,
    },
    ssy: {
      title: 'Resistência ao escoamento por torção (S_{sy})',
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
      title: 'Número de espiras ativas (N_{a})',
      equationLatex: 'N_a = \\frac{d^4 \\cdot G \\cdot 1000}{8 \\cdot D^3 \\cdot k}',
      substitutionLatex: `N_a = \\frac{${formatLatexNum(dMm)}^4 \\cdot ${formatLatexNum(mat.G_Gpa, 1)} \\cdot 1000}{8 \\cdot ${formatLatexNum(dMeanMm)}^3 \\cdot ${formatLatexNum(kNmm, 2)}} = ${formatLatexNum(naCalc, 3)}`,
      resultLatex: `N_{a,\\text{adotado}} = ${formatLatexNum(naAdopted, 2)}\\text{ espiras}`,
    },
    ls: {
      title: 'Comprimento sólido (L_{s})',
      equationLatex: 'L_s = d \\cdot (N_t + x)',
      substitutionLatex: `L_s = ${formatLatexNum(dMm)} \\cdot (${formatLatexNum(nt, 2)} + ${endSpec.solidExtraX})`,
      resultLatex: `L_s = ${formatLatexNum(lsMm, 2)}\\text{ mm}`,
    },
    l0: {
      title: 'Comprimento livre (L_{0})',
      equationLatex: 'L_0 = L_s + y + y_{\\text{ini}} + 0{,}15\\,y',
      substitutionLatex: `L_0 = ${formatLatexNum(lsMm, 2)} + ${formatLatexNum(yMm)} + ${formatLatexNum(yIniMm, 2)} + ${formatLatexNum(yClashMm, 2)}`,
      resultLatex: `L_0 = ${formatLatexNum(l0Mm, 2)}\\text{ mm}`,
    },
    buckling: {
      title: 'Limite de flambagem (L_{0,máx})',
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

export function calculateDynamicSpring(
  params: SpringParams
): DynamicSpringResult {
  const base = calculateSpring(params);
  if (!base.valid) {
    return {
      valid: false,
      base,
      faN: NaN,
      fmN: NaN,
      tauAMpa: NaN,
      tauMMpa: NaN,
      tauMaxMpa: NaN,
      tauMinMpa: NaN,
      ssuMpa: NaN,
      ssaMpa: NaN,
      ssmMpa: NaN,
      sseMpa: NaN,
      nf: NaN,
      ny: NaN,
      activeMassKg: NaN,
      naturalFreqHz: NaN,
      surgeRatio: NaN,
      surgeSafe: false,
      warnings: base.warnings,
      steps: {},
    };
  }

  const warnings: ValidationMessage[] = [...base.warnings];
  const { fMaxN, fMinN, dMm } = params;
  const shotPeened = Boolean(params.shotPeened);
  const criterion = params.fatigueCriterion ?? 'goodman';
  const opFreqHz = params.opFreqHz ?? 15;

  const faN = (fMaxN - fMinN) / 2;
  const fmN = (fMaxN + fMinN) / 2;

  // Para carregamento cíclico/fadiga utiliza-se o fator de Wahl Kw
  const geomFactor = (base.kw * 8 * base.dMeanMm) / (Math.PI * Math.pow(dMm, 3));
  const tauAMpa = geomFactor * faN;
  const tauMMpa = geomFactor * fmN;
  const tauMaxMpa = tauAMpa + tauMMpa;
  const tauMinMpa = tauMMpa - tauAMpa;

  // Dados de Zimmerli (Budynas & Nisbett / Shigley Cap. 10)
  const ssaMpa = shotPeened ? 398 : 241;
  const ssmMpa = shotPeened ? 534 : 379;
  const ssuMpa = 0.67 * base.sutMpa;

  if (ssmMpa >= ssuMpa) {
    warnings.push({
      id: 'spring-dyn-ssu-low',
      severity: 'error',
      title: 'Resistência última em torção (S_{su}) insuficiente para o critério de Zimmerli',
      description: 'Reduza o diâmetro do fio ou selecione material de maior resistência.',
    });
    return {
      valid: false,
      base,
      faN,
      fmN,
      tauAMpa,
      tauMMpa,
      tauMaxMpa,
      tauMinMpa,
      ssuMpa,
      ssaMpa,
      ssmMpa,
      sseMpa: NaN,
      nf: NaN,
      ny: NaN,
      activeMassKg: NaN,
      naturalFreqHz: NaN,
      surgeRatio: NaN,
      surgeSafe: false,
      warnings,
      steps: {},
    };
  }

  const sseMpa = ssaMpa / (1 - Math.pow(ssmMpa / ssuMpa, 2));

  let nf: number;
  if (criterion === 'gerber') {
    if (tauMMpa <= 0) {
      nf = sseMpa / tauAMpa;
    } else {
      const term = (tauAMpa * ssuMpa) / (tauMMpa * sseMpa);
      // Solução positiva exata da parábola de Gerber: (nf*tau_a/Sse) + (nf*tau_m/Ssu)^2 = 1
      nf =
        0.5 *
        (ssuMpa / tauMMpa) *
        (ssuMpa / tauMMpa) *
        (tauAMpa / sseMpa) *
        (-1 + Math.sqrt(1 + Math.pow((2 * tauMMpa * sseMpa) / (ssuMpa * tauAMpa), 2)));
      void term;
    }
  } else if (criterion === 'sines') {
    nf = ssaMpa / tauAMpa;
  } else {
    // Goodman modificado (Shigley)
    nf = 1 / (tauAMpa / sseMpa + tauMMpa / ssuMpa);
  }

  const ny = base.ssyMpa / tauMaxMpa;

  // Massa ativa (aço rho = 7850 kg/m³) e frequência natural de ressonância (ambas extremidades apoiadas)
  const rhoSteel = 7850;
  const activeLengthMm = Math.PI * base.dMeanMm * base.naAdopted;
  const wireAreaMm2 = (Math.PI * dMm * dMm) / 4;
  const activeMassKg = rhoSteel * wireAreaMm2 * activeLengthMm * 1e-9;
  const naturalFreqHz = 0.5 * Math.sqrt((base.kNmm * 1000) / activeMassKg);
  const surgeRatio = opFreqHz > 0 ? naturalFreqHz / opFreqHz : Infinity;
  const surgeSafe = surgeRatio >= 15;

  if (nf < 1.5) {
    warnings.push({
      id: 'spring-dyn-nf-low',
      severity: nf < 1 ? 'error' : 'warning',
      title: `Coeficiente de segurança à fadiga n_{f} = ${formatNumber(nf, { maxDecimals: 3 })} < 1,5`,
      description:
        'Para vida infinita recomenda-se n_{f} ≥ 1,5. Considere jateamento (shot-peening), fio mais espesso ou maior índice C.',
    });
  }
  if (ny < 1.2) {
    warnings.push({
      id: 'spring-dyn-ny-low',
      severity: ny < 1 ? 'error' : 'warning',
      title: `Segurança ao escoamento sob carga máxima n_{y} = ${formatNumber(ny, { maxDecimals: 3 })} < 1,2`,
      description: 'A tensão máxima τ_{máx} aproxima-se de S_{sy} (linha de Langer).',
    });
  }
  if (opFreqHz > 0 && !surgeSafe) {
    warnings.push({
      id: 'spring-dyn-surge',
      severity: 'warning',
      title: `Risco de ressonância (surging): f_{n} / f_{op} = ${formatNumber(surgeRatio, { maxDecimals: 1 })} < 15`,
      description:
        'Budynas recomenda f_{n} ≥ 15·f_{op} (idealmente ≥ 20·f_{op}) para evitar vibração harmônica nas espiras.',
    });
  }

  const criterionLabel =
    criterion === 'gerber'
      ? 'Gerber'
      : criterion === 'sines'
        ? 'Sines'
        : 'Goodman modificado';

  const steps: Record<string, StepByStepInfo> = {
    faFm: {
      title: 'Força alternada (F_{a}) e força média (F_{m})',
      equationLatex:
        'F_a = \\frac{F_{\\max} - F_{\\min}}{2},\\quad F_m = \\frac{F_{\\max} + F_{\\min}}{2}',
      substitutionLatex: `F_a = \\frac{${formatLatexNum(fMaxN)} - ${formatLatexNum(fMinN)}}{2},\\quad F_m = \\frac{${formatLatexNum(fMaxN)} + ${formatLatexNum(fMinN)}}{2}`,
      resultLatex: `F_a = ${formatLatexNum(faN, 2)}\\text{ N},\\quad F_m = ${formatLatexNum(fmN, 2)}\\text{ N}`,
    },
    tauA: {
      title: 'Tensão cisalhante alternada (τ_{a})',
      equationLatex: '\\tau_a = K_w \\cdot \\frac{8 \\cdot F_a \\cdot D}{\\pi \\cdot d^3}',
      substitutionLatex: `\\tau_a = ${formatLatexNum(base.kw, 5)} \\cdot \\frac{8 \\cdot ${formatLatexNum(faN, 2)} \\cdot ${formatLatexNum(base.dMeanMm)}}{\\pi \\cdot ${formatLatexNum(dMm)}^3}`,
      resultLatex: `\\tau_a = ${formatLatexNum(tauAMpa, 2)}\\text{ MPa}`,
    },
    tauM: {
      title: 'Tensão cisalhante média (τ_{m})',
      equationLatex: '\\tau_m = K_w \\cdot \\frac{8 \\cdot F_m \\cdot D}{\\pi \\cdot d^3}',
      substitutionLatex: `\\tau_m = ${formatLatexNum(base.kw, 5)} \\cdot \\frac{8 \\cdot ${formatLatexNum(fmN, 2)} \\cdot ${formatLatexNum(base.dMeanMm)}}{\\pi \\cdot ${formatLatexNum(dMm)}^3}`,
      resultLatex: `\\tau_m = ${formatLatexNum(tauMMpa, 2)}\\text{ MPa}`,
    },
    ssu: {
      title: 'Resistência última em torção (S_{su})',
      equationLatex: 'S_{su} = 0{,}67 \\cdot S_{ut}',
      substitutionLatex: `S_{su} = 0{,}67 \\cdot ${formatLatexNum(base.sutMpa, 2)}`,
      resultLatex: `S_{su} = ${formatLatexNum(ssuMpa, 2)}\\text{ MPa}`,
    },
    sse: {
      title: 'Limite de resistência à fadiga em torção (S_{se} — Zimmerli)',
      equationLatex:
        'S_{se} = \\frac{S_{sa}}{1 - \\left(\\frac{S_{sm}}{S_{su}}\\right)^2}',
      substitutionLatex: `S_{se} = \\frac{${formatLatexNum(ssaMpa, 0)}}{1 - \\left(\\frac{${formatLatexNum(ssmMpa, 0)}}{${formatLatexNum(ssuMpa, 2)}}\\right)^2}`,
      resultLatex: `S_{se} = ${formatLatexNum(sseMpa, 2)}\\text{ MPa}`,
      notes: shotPeened
        ? 'Com jateamento (Zimmerli): S_{sa} = 398 MPa, S_{sm} = 534 MPa.'
        : 'Sem jateamento (Zimmerli): S_{sa} = 241 MPa, S_{sm} = 379 MPa.',
    },
    nf: {
      title: `Coeficiente de segurança à fadiga (${criterionLabel})`,
      equationLatex:
        criterion === 'sines'
          ? 'n_f = \\frac{S_{sa}}{\\tau_a}'
          : criterion === 'gerber'
            ? '\\frac{n_f\\,\\tau_a}{S_{se}} + \\left(\\frac{n_f\\,\\tau_m}{S_{su}}\\right)^2 = 1'
            : 'n_f = \\frac{1}{\\frac{\\tau_a}{S_{se}} + \\frac{\\tau_m}{S_{su}}}',
      substitutionLatex:
        criterion === 'sines'
          ? `n_f = \\frac{${formatLatexNum(ssaMpa, 0)}}{${formatLatexNum(tauAMpa, 2)}}`
          : `\\tau_a = ${formatLatexNum(tauAMpa, 2)}\\text{ MPa},\\; \\tau_m = ${formatLatexNum(tauMMpa, 2)}\\text{ MPa},\\; S_{se} = ${formatLatexNum(sseMpa, 2)}\\text{ MPa},\\; S_{su} = ${formatLatexNum(ssuMpa, 2)}\\text{ MPa}`,
      resultLatex: `n_f = ${formatLatexNum(nf, 3)}`,
    },
    ny: {
      title: 'Coeficiente de segurança ao escoamento cíclico (n_{y})',
      equationLatex: 'n_y = \\frac{S_{sy}}{\\tau_a + \\tau_m}',
      substitutionLatex: `n_y = \\frac{${formatLatexNum(base.ssyMpa, 2)}}{${formatLatexNum(tauAMpa, 2)} + ${formatLatexNum(tauMMpa, 2)}}`,
      resultLatex: `n_y = ${formatLatexNum(ny, 3)}`,
    },
    fn: {
      title: 'Frequência natural fundamental (f_{n} — surging)',
      equationLatex:
        'f_n = \\frac{1}{2}\\sqrt{\\frac{k}{m_a}},\\quad m_a = \\rho\\,\\frac{\\pi d^2}{4}\\,\\pi D N_a',
      substitutionLatex: `f_n = \\frac{1}{2}\\sqrt{\\frac{${formatLatexNum(base.kNmm * 1000, 0)}}{${formatLatexNum(activeMassKg, 4)}}}`,
      resultLatex: `f_n = ${formatLatexNum(naturalFreqHz, 1)}\\text{ Hz}\\; (${formatLatexNum(surgeRatio, 1)}\\times f_{\\text{op}})`,
    },
  };

  return {
    valid: true,
    base,
    faN,
    fmN,
    tauAMpa,
    tauMMpa,
    tauMaxMpa,
    tauMinMpa,
    ssuMpa,
    ssaMpa,
    ssmMpa,
    sseMpa,
    nf,
    ny,
    activeMassKg,
    naturalFreqHz,
    surgeRatio,
    surgeSafe,
    warnings,
    steps,
  };
}

