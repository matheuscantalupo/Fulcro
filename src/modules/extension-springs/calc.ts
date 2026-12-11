import type { StepByStepInfo, ValidationMessage } from '../types';
import { SPRING_MATERIALS, type SpringMaterialId } from '../springs/calc';
import { formatLatexNum, formatNumber } from '../../utils/format';

export interface ExtensionSpringParams {
  materialId: SpringMaterialId;
  dMm: number;
  cIndex: number;
  naCoils: number;
  fMinN: number;
  fMaxN: number;
  autoInitialStress: boolean;
  customTauIniMpa: number;
  hookEndRadiusR2Mm: number;
}

export const EXTENSION_SPRING_DEFAULT_PARAMS: ExtensionSpringParams = {
  materialId: 'A228',
  dMm: 2.0,
  cIndex: 8,
  naCoils: 14,
  fMinN: 45,
  fMaxN: 110,
  autoInitialStress: true,
  customTauIniMpa: 100,
  hookEndRadiusR2Mm: 4.0,
};

export interface ExtensionSpringResult {
  valid: boolean;
  dMeanMm: number;
  kbWahl: number;
  naEquiv: number;
  kNmm: number;
  tauIniMpa: number;
  fiN: number;
  yMaxMm: number;
  bodyLengthMm: number;
  freeLengthMm: number;
  tauBodyMpa: number;
  sigmaHookAMpa: number;
  tauHookBMpa: number;
  sutMpa: number;
  ssyBodyMpa: number;
  syHookMpa: number;
  nBody: number;
  nHookBending: number;
  nHookTorsion: number;
  warnings: ValidationMessage[];
  steps: Record<string, StepByStepInfo>;
}

export function calculateExtensionSpring(
  params: ExtensionSpringParams
): ExtensionSpringResult {
  const warnings: ValidationMessage[] = [];
  const mat = SPRING_MATERIALS[params.materialId] ?? SPRING_MATERIALS.A228;
  const {
    dMm,
    cIndex: C,
    naCoils,
    fMinN,
    fMaxN,
    autoInitialStress,
    customTauIniMpa,
    hookEndRadiusR2Mm,
  } = params;

  if (
    dMm <= 0 ||
    C <= 2 ||
    naCoils < 1 ||
    fMaxN <= fMinN ||
    fMinN < 0 ||
    hookEndRadiusR2Mm <= dMm / 2
  ) {
    warnings.push({
      id: 'ext-spring-invalid',
      severity: 'error',
      title: 'Parâmetros inválidos para a mola de tração',
      description: 'Exige-se C > 2, N_{a} ≥ 1, F_{máx} > F_{mín} ≥ 0 e raio r_{2} > d/2.',
    });
    return {
      valid: false,
      dMeanMm: NaN,
      kbWahl: NaN,
      naEquiv: NaN,
      kNmm: NaN,
      tauIniMpa: NaN,
      fiN: NaN,
      yMaxMm: NaN,
      bodyLengthMm: NaN,
      freeLengthMm: NaN,
      tauBodyMpa: NaN,
      sigmaHookAMpa: NaN,
      tauHookBMpa: NaN,
      sutMpa: NaN,
      ssyBodyMpa: NaN,
      syHookMpa: NaN,
      nBody: NaN,
      nHookBending: NaN,
      nHookTorsion: NaN,
      warnings,
      steps: {},
    };
  }

  const dMeanMm = C * dMm;
  const kbWahl = (4 * C + 2) / (4 * C - 3);
  const eGpa = 207;
  const naEquiv = naCoils + mat.G_Gpa / eGpa;
  const kNmm =
    (Math.pow(dMm, 4) * mat.G_Gpa * 1000) / (8 * Math.pow(dMeanMm, 3) * naEquiv);

  // Shigley Eq. 10-40: tensão inicial preferencial tau_i = 231 / exp(0.105 * C) MPa
  const tauPrefMpa = 231 / Math.exp(0.105 * C);
  const tauIniMpa = autoInitialStress ? tauPrefMpa : Math.max(0, customTauIniMpa);
  const fiN = (Math.PI * Math.pow(dMm, 3) * tauIniMpa) / (8 * dMeanMm);
  const yMaxMm = Math.max(0, (fMaxN - fiN) / kNmm);

  const bodyLengthMm = dMm * (naCoils + 1);
  const freeLengthMm = bodyLengthMm + 2 * (dMeanMm - dMm);

  const tauBodyMpa =
    (kbWahl * 8 * fMaxN * dMeanMm) / (Math.PI * Math.pow(dMm, 3));

  // Tensões críticas nos ganchos (Shigley Cap. 10)
  const kA = (4 * C * C - C - 1) / (4 * C * (C - 1));
  const sigmaHookAMpa =
    fMaxN *
    ((kA * 16 * dMeanMm) / (Math.PI * Math.pow(dMm, 3)) +
      4 / (Math.PI * dMm * dMm));

  const c2 = (2 * hookEndRadiusR2Mm) / dMm;
  const kBHook = (4 * c2 - 1) / (4 * c2 - 4);
  const tauHookBMpa =
    (kBHook * 8 * fMaxN * dMeanMm) / (Math.PI * Math.pow(dMm, 3));

  const sutMpa = mat.A / Math.pow(dMm, mat.mExp);
  const ssyBodyMpa = mat.ssyFactorNoSet * sutMpa;
  const syHookMpa = 0.75 * sutMpa;

  const nBody = ssyBodyMpa / tauBodyMpa;
  const nHookBending = syHookMpa / sigmaHookAMpa;
  const nHookTorsion = ssyBodyMpa / tauHookBMpa;

  if (fMinN < fiN) {
    warnings.push({
      id: 'ext-spring-fi',
      severity: 'info',
      title: `F_{mín} (${formatNumber(fMinN, { maxDecimals: 1 })} N) menor que a pré-tensão inicial F_{i} (${formatNumber(fiN, { maxDecimals: 1 })} N)`,
      description: 'A mola só começa a abrir quando a força aplicada supera F_{i}.',
    });
  }
  if (Math.min(nBody, nHookBending, nHookTorsion) < 1.2) {
    warnings.push({
      id: 'ext-spring-n-low',
      severity: 'warning',
      title: 'Coeficiente de segurança abaixo de 1,2 no corpo ou nos ganchos',
      description: 'Em molas de tração, a flexão na seção A ou torção em B do gancho costumam limitar o projeto.',
    });
  }

  const steps: Record<string, StepByStepInfo> = {
    k: {
      title: 'Constante elástica e espiras equivalentes (k)',
      equationLatex:
        "N_a' = N_a + \\frac{G}{E},\\quad k = \\frac{d^4\\,G\\cdot 1000}{8\\,D^3\\,N_a'}",
      substitutionLatex: `N_a' = ${formatLatexNum(naCoils, 1)} + \\frac{${formatLatexNum(mat.G_Gpa, 1)}}{207} = ${formatLatexNum(naEquiv, 2)}`,
      resultLatex: `k = ${formatLatexNum(kNmm, 3)}\\text{ N/mm}`,
    },
    fi: {
      title: 'Tensão inicial (τ_{i}) e força de pré-tensão (F_{i})',
      equationLatex:
        '\\tau_i = \\frac{231}{e^{0{,}105\\,C}},\\quad F_i = \\frac{\\pi d^3 \\tau_i}{8 D}',
      substitutionLatex: `\\tau_i = ${formatLatexNum(tauIniMpa, 1)}\\text{ MPa},\\quad F_i = \\frac{\\pi\\cdot${formatLatexNum(dMm)}^3\\cdot${formatLatexNum(tauIniMpa, 1)}}{8\\cdot${formatLatexNum(dMeanMm)}}`,
      resultLatex: `F_i = ${formatLatexNum(fiN, 2)}\\text{ N}`,
    },
    bodyStress: {
      title: 'Tensão cisalhante no corpo (τ_{corpo})',
      equationLatex: '\\tau_{\\text{corpo}} = K_B \\frac{8 F_{\\max} D}{\\pi d^3}',
      substitutionLatex: `\\tau_{\\text{corpo}} = ${formatLatexNum(kbWahl, 3)}\\frac{8\\cdot${formatLatexNum(fMaxN, 1)}\\cdot${formatLatexNum(dMeanMm)}}{\\pi\\cdot${formatLatexNum(dMm)}^3}`,
      resultLatex: `\\tau_{\\text{corpo}} = ${formatLatexNum(tauBodyMpa, 2)}\\text{ MPa}\\; (n = ${formatLatexNum(nBody, 2)})`,
    },
    hookStress: {
      title: 'Tensão de flexão no gancho — Seção A (σ_{A})',
      equationLatex:
        '\\sigma_A = F_{\\max}\\left(K_A \\frac{16 D}{\\pi d^3} + \\frac{4}{\\pi d^2}\\right),\\quad K_A = \\frac{4C^2 - C - 1}{4C(C-1)}',
      substitutionLatex: `K_A = ${formatLatexNum(kA, 3)},\\quad F_{\\max} = ${formatLatexNum(fMaxN, 1)}\\text{ N}`,
      resultLatex: `\\sigma_A = ${formatLatexNum(sigmaHookAMpa, 2)}\\text{ MPa}\\; (n_A = ${formatLatexNum(nHookBending, 2)})`,
    },
  };

  return {
    valid: true,
    dMeanMm,
    kbWahl,
    naEquiv,
    kNmm,
    tauIniMpa,
    fiN,
    yMaxMm,
    bodyLengthMm,
    freeLengthMm,
    tauBodyMpa,
    sigmaHookAMpa,
    tauHookBMpa,
    sutMpa,
    ssyBodyMpa,
    syHookMpa,
    nBody,
    nHookBending,
    nHookTorsion,
    warnings,
    steps,
  };
}
