import type { StepByStepInfo, ValidationMessage } from '../types';
import { formatLatexNum, formatNumber } from '../../utils/format';

export type DiscBrakeMode = 'unlimited' | 'limited';
export type DiscBrakeCondition = 'dry' | 'oil';
export type DiscBrakeMaterialId =
  | 'moldado'
  | 'trancado'
  | 'metal_sinterizado'
  | 'cortica'
  | 'madeira'
  | 'ferro_fundido'
  | 'personalizado';

export interface DiscFrictionMaterial {
  id: DiscBrakeMaterialId;
  name: string;
  muDry: number;
  muOil: number;
  pMaxKpa: number;
}

export const DISC_MATERIALS: DiscFrictionMaterial[] = [
  { id: 'moldado', name: 'Moldado', muDry: 0.35, muOil: 0.075, pMaxKpa: 1550 },
  { id: 'trancado', name: 'Trançado', muDry: 0.35, muOil: 0.09, pMaxKpa: 517.5 },
  {
    id: 'metal_sinterizado',
    name: 'Metal sinterizado',
    muDry: 0.3,
    muOil: 0.065,
    pMaxKpa: 1550,
  },
  { id: 'cortica', name: 'Cortiça', muDry: 0.4, muOil: 0.2, pMaxKpa: 75 },
  { id: 'madeira', name: 'Madeira', muDry: 0.25, muOil: 0.14, pMaxKpa: 482.5 },
  {
    id: 'ferro_fundido',
    name: 'Ferro fundido / aço duro',
    muDry: 0.2,
    muOil: 0.045,
    pMaxKpa: 1205,
  },
  {
    id: 'personalizado',
    name: 'Personalizado',
    muDry: 0.35,
    muOil: 0.09,
    pMaxKpa: 517.5,
  },
];

export interface DiscBrakeParams {
  mode: DiscBrakeMode;
  torqueNm: number;
  fs: number;
  facesN: number;
  ratioR: number;
  doLimMm: number;
  materialId: DiscBrakeMaterialId;
  condition: DiscBrakeCondition;
  customMu: number;
  customPmaxKpa: number;
}

export const DISC_BRAKE_DEFAULT_PARAMS: DiscBrakeParams = {
  mode: 'unlimited',
  torqueNm: 25,
  fs: 1.2,
  facesN: 2,
  ratioR: 0.577,
  doLimMm: 120,
  materialId: 'trancado',
  condition: 'dry',
  customMu: 0.35,
  customPmaxKpa: 517.5,
};

export interface DiscBrakeResult {
  valid: boolean;
  mu: number;
  pMaxKpa: number;
  diMm: number;
  diAdoptedMm: number;
  doMm: number;
  doAdoptedMm: number;
  facesUsed: number;
  pRealKpa: number;
  forceKn: number;
  warnings: ValidationMessage[];
  steps: Record<string, StepByStepInfo>;
}

export function resolveDiscMaterialProps(params: DiscBrakeParams): {
  mu: number;
  pMaxKpa: number;
} {
  if (params.materialId === 'personalizado') {
    return {
      mu: params.customMu,
      pMaxKpa: params.customPmaxKpa,
    };
  }
  const mat =
    DISC_MATERIALS.find((m) => m.id === params.materialId) ?? DISC_MATERIALS[1];
  return {
    mu: params.condition === 'dry' ? mat.muDry : mat.muOil,
    pMaxKpa: mat.pMaxKpa,
  };
}

export function calculateDiscBrake(params: DiscBrakeParams): DiscBrakeResult {
  const warnings: ValidationMessage[] = [];
  const { mu, pMaxKpa } = resolveDiscMaterialProps(params);
  const pMaxPa = pMaxKpa * 1000;
  const { torqueNm: T, fs: FS, ratioR: r } = params;

  if (T <= 0 || FS <= 0 || mu <= 0 || pMaxKpa <= 0) {
    warnings.push({
      id: 'disc-invalid-positive',
      severity: 'error',
      title: 'Parâmetros inválidos para o cálculo',
      description:
        'Torque, fator de segurança, coeficiente de atrito e pressão máxima devem ser maiores que zero.',
    });
    return {
      valid: false,
      mu,
      pMaxKpa,
      diMm: NaN,
      diAdoptedMm: NaN,
      doMm: NaN,
      doAdoptedMm: NaN,
      facesUsed: params.facesN,
      pRealKpa: NaN,
      forceKn: NaN,
      warnings,
      steps: {},
    };
  }

  if (r <= 0 || r >= 1) {
    warnings.push({
      id: 'disc-ratio-bounds',
      severity: 'error',
      title: 'Razão D_{i}/D_{o} fora do intervalo válido',
      description:
        'A razão r = D_{i}/D_{o} deve estar estritamente entre 0 e 1 (ex.: 0,577 para torque máximo em disco anular).',
    });
    return {
      valid: false,
      mu,
      pMaxKpa,
      diMm: NaN,
      diAdoptedMm: NaN,
      doMm: NaN,
      doAdoptedMm: NaN,
      facesUsed: params.facesN,
      pRealKpa: NaN,
      forceKn: NaN,
      warnings,
      steps: {},
    };
  }

  if (params.mode === 'unlimited') {
    const N = Math.max(1, Math.round(params.facesN));
    if (params.facesN < 1) {
      warnings.push({
        id: 'disc-faces-min',
        severity: 'warning',
        title: 'Número de faces ajustado para no mínimo 1',
      });
    }

    const rSqTerm = (r * r) / (1 - r * r);
    const inner = ((FS * T) / (N * Math.PI * mu * pMaxPa)) * rSqTerm;
    const diM = 2 * Math.cbrt(inner);
    const diMm = diM * 1000;
    const diAdoptedMm = Math.ceil(diMm);
    const doMm = diAdoptedMm / r;
    const doAdoptedMm = Math.ceil(doMm);
    const forceKn =
      (Math.PI * diAdoptedMm * pMaxKpa * ((doAdoptedMm - diAdoptedMm) / 2)) /
      1e6;

    const riM = diAdoptedMm / 2000;
    const roM = doAdoptedMm / 2000;
    const pRealKpa =
      (FS * T) / (N * mu * Math.PI * riM * (roM * roM - riM * riM)) / 1000;

    if (Math.abs(r - 0.577) > 0.15) {
      warnings.push({
        id: 'disc-ratio-hint',
        severity: 'info',
        title: 'Razão D_{i}/D_{o} distante do valor ótimo (0,577)',
        description:
          'Para desgaste uniforme com máxima capacidade de torque em espaço ilimitado, Shigley recomenda D_{i}/D_{o} ≈ 1/√3 ≈ 0,577.',
      });
    }

    const steps: Record<string, StepByStepInfo> = {
      di: {
        title: 'Diâmetro interno calculado (D_{i})',
        equationLatex:
          'D_i = 2 \\cdot \\left[ \\frac{FS \\cdot T}{N \\cdot \\pi \\cdot \\mu \\cdot p_{\\max}} \\cdot \\frac{r^2}{1 - r^2} \\right]^{1/3}',
        substitutionLatex: `D_i = 2 \\cdot \\left[ \\frac{${formatLatexNum(FS)} \\cdot ${formatLatexNum(T)}}{${N} \\cdot \\pi \\cdot ${formatLatexNum(mu)} \\cdot ${formatLatexNum(pMaxPa, 0)}} \\cdot \\frac{${formatLatexNum(r)}^2}{1 - ${formatLatexNum(r)}^2} \\right]^{1/3} \\cdot 1000`,
        resultLatex: `D_i = ${formatLatexNum(diMm, 4)}\\text{ mm} \\quad (D_{i,\\text{adotado}} = ${diAdoptedMm}\\text{ mm})`,
      },
      do: {
        title: 'Diâmetro externo (D_{o})',
        equationLatex: 'D_o = \\frac{D_{i,\\text{adotado}}}{r}',
        substitutionLatex: `D_o = \\frac{${diAdoptedMm}}{${formatLatexNum(r)}}`,
        resultLatex: `D_o = ${formatLatexNum(doMm, 4)}\\text{ mm} \\quad (D_{o,\\text{adotado}} = ${doAdoptedMm}\\text{ mm})`,
      },
      force: {
        title: 'Força de aplicação (F)',
        equationLatex:
          'F = \\frac{\\pi \\cdot D_{i,\\text{adotado}} \\cdot p_{\\max} \\cdot \\frac{D_{o,\\text{adotado}} - D_{i,\\text{adotado}}}{2}}{10^6}',
        substitutionLatex: `F = \\frac{\\pi \\cdot ${diAdoptedMm} \\cdot ${formatLatexNum(pMaxKpa)} \\cdot \\frac{${doAdoptedMm} - ${diAdoptedMm}}{2}}{10^6}`,
        resultLatex: `F = ${formatLatexNum(forceKn, 4)}\\text{ kN}`,
      },
    };

    return {
      valid: true,
      mu,
      pMaxKpa,
      diMm,
      diAdoptedMm,
      doMm,
      doAdoptedMm,
      facesUsed: N,
      pRealKpa,
      forceKn,
      warnings,
      steps,
    };
  }

  // Modo espaço limitado
  const doLim = params.doLimMm;
  if (!Number.isFinite(doLim) || doLim <= 0) {
    warnings.push({
      id: 'disc-dolim-missing',
      severity: 'error',
      title: 'Informe o diâmetro externo máximo',
      description:
        'No modo espaço limitado, é necessário informar D_{o,lim} > 0 mm para evitar divisão por zero.',
    });
    return {
      valid: false,
      mu,
      pMaxKpa,
      diMm: NaN,
      diAdoptedMm: NaN,
      doMm: doLim,
      doAdoptedMm: doLim,
      facesUsed: NaN,
      pRealKpa: NaN,
      forceKn: NaN,
      warnings,
      steps: {},
    };
  }

  const diMm = doLim * r;
  const diAdoptedMm = Math.ceil(diMm);
  const riM = diAdoptedMm / 2000;
  const roM = doLim / 2000;
  const denomArea = riM * (roM * roM - riM * riM);

  if (denomArea <= 0 || diAdoptedMm >= doLim) {
    warnings.push({
      id: 'disc-dolim-small',
      severity: 'error',
      title: 'Informe o diâmetro externo máximo compatível',
      description:
        'Com o D_{o,lim} e a razão r informados, D_{i,adotado} atingiu ou superou D_{o,lim} (r_{o}^{2} − r_{i}^{2} ≤ 0). Aumente D_{o,lim} ou reduza r.',
    });
    return {
      valid: false,
      mu,
      pMaxKpa,
      diMm,
      diAdoptedMm,
      doMm: doLim,
      doAdoptedMm: doLim,
      facesUsed: NaN,
      pRealKpa: NaN,
      forceKn: NaN,
      warnings,
      steps: {},
    };
  }

  const nRaw = (2 * T * FS) / (denomArea * pMaxPa * 2 * Math.PI * mu);
  const facesUsed = Math.max(2, Math.ceil(nRaw / 2) * 2);
  const pRealPa = (FS * T) / (facesUsed * mu * Math.PI * denomArea);
  const pRealKpa = pRealPa / 1000;
  const forceKn =
    (Math.PI * diAdoptedMm * pMaxKpa * ((doLim - diAdoptedMm) / 2)) / 1e6;

  if (pRealKpa > pMaxKpa) {
    warnings.push({
      id: 'disc-preal-exceeds',
      severity: 'warning',
      title: 'Pressão real acima do limite do material',
      description: `p_{real} (${formatNumber(pRealKpa, { maxDecimals: 2 })} kPa) > p_{máx} (${formatNumber(pMaxKpa, { maxDecimals: 2 })} kPa). Aumente D_{o,lim} ou escolha outro material.`,
    });
  }

  const steps: Record<string, StepByStepInfo> = {
    di: {
      title: 'Diâmetro interno (D_{i})',
      equationLatex: 'D_i = D_{o,\\lim} \\cdot r',
      substitutionLatex: `D_i = ${formatLatexNum(doLim)} \\cdot ${formatLatexNum(r)}`,
      resultLatex: `D_i = ${formatLatexNum(diMm, 4)}\\text{ mm} \\quad (D_{i,\\text{adotado}} = ${diAdoptedMm}\\text{ mm})`,
    },
    faces: {
      title: 'Número de faces necessárias (N)',
      equationLatex:
        'N = \\frac{2 \\cdot T \\cdot FS}{r_i \\cdot (r_o^2 - r_i^2) \\cdot p_{\\max} \\cdot 2\\pi \\cdot \\mu}',
      substitutionLatex: `N_{\\text{calc}} = \\frac{2 \\cdot ${formatLatexNum(T)} \\cdot ${formatLatexNum(FS)}}{${formatLatexNum(riM, 5)} \\cdot (${formatLatexNum(roM, 5)}^2 - ${formatLatexNum(riM, 5)}^2) \\cdot ${formatLatexNum(pMaxPa, 0)} \\cdot 2\\pi \\cdot ${formatLatexNum(mu)}} = ${formatLatexNum(nRaw, 3)}`,
      resultLatex: `N_{\\text{adotado}} = ${facesUsed}\\text{ faces (par superior)}`,
    },
    pReal: {
      title: 'Pressão real de contato (p_{real})',
      equationLatex:
        'p_{\\text{real}} = \\frac{FS \\cdot T}{N \\cdot \\mu \\cdot \\pi \\cdot r_i \\cdot (r_o^2 - r_i^2)}',
      substitutionLatex: `p_{\\text{real}} = \\frac{${formatLatexNum(FS)} \\cdot ${formatLatexNum(T)}}{${facesUsed} \\cdot ${formatLatexNum(mu)} \\cdot \\pi \\cdot ${formatLatexNum(riM, 5)} \\cdot (${formatLatexNum(roM, 5)}^2 - ${formatLatexNum(riM, 5)}^2)}`,
      resultLatex: `p_{\\text{real}} = ${formatLatexNum(pRealKpa, 2)}\\text{ kPa}`,
    },
    force: {
      title: 'Força de aplicação (F)',
      equationLatex:
        'F = \\frac{\\pi \\cdot D_{i,\\text{adotado}} \\cdot p_{\\max} \\cdot \\frac{D_{o,\\lim} - D_{i,\\text{adotado}}}{2}}{10^6}',
      substitutionLatex: `F = \\frac{\\pi \\cdot ${diAdoptedMm} \\cdot ${formatLatexNum(pMaxKpa)} \\cdot \\frac{${formatLatexNum(doLim)} - ${diAdoptedMm}}{2}}{10^6}`,
      resultLatex: `F = ${formatLatexNum(forceKn, 4)}\\text{ kN}`,
    },
  };

  return {
    valid: true,
    mu,
    pMaxKpa,
    diMm,
    diAdoptedMm,
    doMm: doLim,
    doAdoptedMm: doLim,
    facesUsed,
    pRealKpa,
    forceKn,
    warnings,
    steps,
  };
}
