import type { StepByStepInfo, ValidationMessage } from '../types';
import { formatLatexNum, formatNumber } from '../../utils/format';

export type GearMaterialId = 'aisi_1020_cd' | 'aisi_1045_cd' | 'personalizado';
export type PressureAngleDeg = 14.5 | 20 | 25;

export interface GearMaterialSpec {
  id: GearMaterialId;
  name: string;
  sutMpa: number;
  syMpa: number;
}

export const GEAR_MATERIALS: GearMaterialSpec[] = [
  { id: 'aisi_1020_cd', name: 'AISI 1020 CD', sutMpa: 470, syMpa: 390 },
  { id: 'aisi_1045_cd', name: 'AISI 1045 CD', sutMpa: 630, syMpa: 530 },
  { id: 'personalizado', name: 'Personalizado', sutMpa: 550, syMpa: 450 },
];

// Tabela exata de Lewis Y para 20° (conforme especificação)
export const LEWIS_Y_20: Array<[number, number]> = [
  [12, 0.245],
  [13, 0.261],
  [14, 0.277],
  [15, 0.29],
  [16, 0.296],
  [17, 0.303],
  [18, 0.309],
  [19, 0.314],
  [20, 0.322],
  [21, 0.328],
  [22, 0.331],
  [24, 0.337],
  [26, 0.346],
  [28, 0.353],
  [30, 0.359],
  [34, 0.371],
  [38, 0.384],
  [45, 0.397],
  [50, 0.409],
  [60, 0.422],
  [75, 0.435],
  [100, 0.447],
  [150, 0.46],
  [300, 0.472],
  [1000, 0.485], // cremalheira
];

// Fatores aproximados padrão para 14,5° e 25° caso o estudante troque φ
const LEWIS_Y_14_5: Array<[number, number]> = [
  [12, 0.21],
  [14, 0.236],
  [16, 0.255],
  [18, 0.27],
  [20, 0.283],
  [24, 0.3],
  [30, 0.32],
  [40, 0.339],
  [60, 0.355],
  [100, 0.371],
  [300, 0.383],
  [1000, 0.39],
];

const LEWIS_Y_25: Array<[number, number]> = [
  [12, 0.277],
  [14, 0.308],
  [16, 0.332],
  [18, 0.352],
  [20, 0.369],
  [24, 0.395],
  [30, 0.422],
  [40, 0.452],
  [60, 0.484],
  [100, 0.511],
  [300, 0.535],
  [1000, 0.55],
];

export function interpolateLewisY(
  z: number,
  phiDeg: PressureAngleDeg = 20
): number {
  const table =
    phiDeg === 14.5
      ? LEWIS_Y_14_5
      : phiDeg === 25
        ? LEWIS_Y_25
        : LEWIS_Y_20;

  if (z <= table[0][0]) return table[0][1];
  const last = table[table.length - 1];
  if (z >= last[0]) return last[1];

  for (let idx = 0; idx < table.length - 1; idx++) {
    const [zA, yA] = table[idx];
    const [zB, yB] = table[idx + 1];
    if (z === zA) return yA;
    if (z === zB) return yB;
    if (z > zA && z < zB) {
      return yA + ((z - zA) / (zB - zA)) * (yB - yA);
    }
  }
  return last[1];
}

export interface GearParams {
  moduleMm: number;
  z1: number;
  z2: number;
  phiDeg: PressureAngleDeg;
  faceWidthMm: number;
  powerKw: number;
  n1Rpm: number;
  materialId: GearMaterialId;
  customSutMpa: number;
  customSyMpa: number;
}

export const GEAR_DEFAULT_PARAMS: GearParams = {
  moduleMm: 3,
  z1: 20,
  z2: 40,
  phiDeg: 20,
  faceWidthMm: 36,
  powerKw: 5,
  n1Rpm: 1200,
  materialId: 'aisi_1045_cd',
  customSutMpa: 630,
  customSyMpa: 530,
};

export interface GearResult {
  valid: boolean;
  d1Mm: number;
  d2Mm: number;
  da1Mm: number;
  da2Mm: number;
  df1Mm: number;
  df2Mm: number;
  db1Mm: number;
  db2Mm: number;
  pitchMm: number;
  centerDistMm: number;
  ratioI: number;
  n2Rpm: number;
  contactRatio: number;
  torqueNm: number;
  wtN: number;
  wrN: number;
  vMs: number;
  kv: number;
  y1: number;
  y2: number;
  sigma1Mpa: number;
  sigma2Mpa: number;
  syMpa: number;
  sutMpa: number;
  nSafety: number;
  warnings: ValidationMessage[];
  steps: Record<string, StepByStepInfo>;
}

export function calculateGears(params: GearParams): GearResult {
  const warnings: ValidationMessage[] = [];
  const { moduleMm: m, z1, z2, phiDeg, faceWidthMm: F, powerKw: P, n1Rpm: n1 } =
    params;

  const mat = GEAR_MATERIALS.find((item) => item.id === params.materialId);
  const sutMpa =
    params.materialId === 'personalizado'
      ? params.customSutMpa
      : (mat?.sutMpa ?? 630);
  const syMpa =
    params.materialId === 'personalizado'
      ? params.customSyMpa
      : (mat?.syMpa ?? 530);

  if (
    m <= 0 ||
    z1 < 6 ||
    z2 < 6 ||
    F <= 0 ||
    P <= 0 ||
    n1 <= 0 ||
    syMpa <= 0
  ) {
    warnings.push({
      id: 'gear-invalid',
      severity: 'error',
      title: 'Parâmetros inválidos para o par engrenado',
      description:
        'Exige-se m > 0, z_{1} e z_{2} ≥ 6, largura F > 0, potência P > 0, rotação n_{1} > 0 e S_{y} > 0.',
    });
    return {
      valid: false,
      d1Mm: NaN,
      d2Mm: NaN,
      da1Mm: NaN,
      da2Mm: NaN,
      df1Mm: NaN,
      df2Mm: NaN,
      db1Mm: NaN,
      db2Mm: NaN,
      pitchMm: NaN,
      centerDistMm: NaN,
      ratioI: NaN,
      n2Rpm: NaN,
      contactRatio: NaN,
      torqueNm: NaN,
      wtN: NaN,
      wrN: NaN,
      vMs: NaN,
      kv: NaN,
      y1: NaN,
      y2: NaN,
      sigma1Mpa: NaN,
      sigma2Mpa: NaN,
      syMpa,
      sutMpa,
      nSafety: NaN,
      warnings,
      steps: {},
    };
  }

  const phiRad = (phiDeg * Math.PI) / 180;
  const d1Mm = m * z1;
  const d2Mm = m * z2;
  const da1Mm = m * (z1 + 2);
  const da2Mm = m * (z2 + 2);
  const df1Mm = m * (z1 - 2.5);
  const df2Mm = m * (z2 - 2.5);
  const db1Mm = d1Mm * Math.cos(phiRad);
  const db2Mm = d2Mm * Math.cos(phiRad);
  const pitchMm = Math.PI * m;
  const centerDistMm = (m * (z1 + z2)) / 2;
  const ratioI = z2 / z1;
  const n2Rpm = n1 / ratioI;

  const ra1 = da1Mm / 2;
  const ra2 = da2Mm / 2;
  const rb1 = db1Mm / 2;
  const rb2 = db2Mm / 2;
  const pb = pitchMm * Math.cos(phiRad);
  const contactRatio =
    (Math.sqrt(Math.max(0, ra1 * ra1 - rb1 * rb1)) +
      Math.sqrt(Math.max(0, ra2 * ra2 - rb2 * rb2)) -
      centerDistMm * Math.sin(phiRad)) /
    pb;

  const torqueNm = (P * 9549) / n1;
  const wtN = (2 * torqueNm * 1000) / d1Mm;
  const wrN = wtN * Math.tan(phiRad);
  const vMs = (Math.PI * d1Mm * n1) / 60000;
  const kv = (3.05 + vMs) / 3.05;

  const y1 = interpolateLewisY(z1, phiDeg);
  const y2 = interpolateLewisY(z2, phiDeg);
  const sigma1Mpa = (kv * wtN) / (F * m * y1);
  const sigma2Mpa = (kv * wtN) / (F * m * y2);
  const nSafety = syMpa / Math.max(sigma1Mpa, sigma2Mpa);

  if (phiDeg === 20 && z1 < 17) {
    warnings.push({
      id: 'gear-interference-20',
      severity: 'warning',
      title: `Risco de interferência no pinhão (z_{1} = ${z1} < 17 para φ = 20°)`,
      description:
        'Para dentes de altura completa e φ = 20°, o número mínimo de dentes sem interferência com cremalheira é 17.',
    });
  } else if (phiDeg === 14.5 && z1 < 32) {
    warnings.push({
      id: 'gear-interference-145',
      severity: 'warning',
      title: `Risco de interferência no pinhão (z_{1} = ${z1} < 32 para φ = 14,5°)`,
      description:
        'Para φ = 14,5°, recomenda-se z_{1} ≥ 32 ou uso de φ = 20°.',
    });
  }

  if (contactRatio < 1.2) {
    warnings.push({
      id: 'gear-contact-ratio',
      severity: 'warning',
      title: `Razão de contato baixa (${formatNumber(contactRatio, { maxDecimals: 3 })} < 1,2)`,
      description:
        'Para engrenamento suave e contínuo, recomenda-se razão de contato ≥ 1,2.',
    });
  }

  if (nSafety < 1.5) {
    warnings.push({
      id: 'gear-safety-low',
      severity: 'warning',
      title: `Fator de segurança à flexão reduzido (n = ${formatNumber(nSafety, { maxDecimals: 2 })})`,
      description:
        'Considere aumentar a largura F, o módulo m ou selecionar um aço de maior limite de escoamento S_{y}.',
    });
  }

  const steps: Record<string, StepByStepInfo> = {
    d1: {
      title: 'Diâmetros primitivos (d_{1} e d_{2})',
      equationLatex: 'd_1 = m \\cdot z_1, \\qquad d_2 = m \\cdot z_2',
      substitutionLatex: `d_1 = ${formatLatexNum(m)} \\cdot ${z1}, \\qquad d_2 = ${formatLatexNum(m)} \\cdot ${z2}`,
      resultLatex: `d_1 = ${formatLatexNum(d1Mm, 2)}\\text{ mm}, \\quad d_2 = ${formatLatexNum(d2Mm, 2)}\\text{ mm}`,
    },
    a: {
      title: 'Distância entre centros (a)',
      equationLatex: 'a = \\frac{m\\,(z_1 + z_2)}{2}',
      substitutionLatex: `a = \\frac{${formatLatexNum(m)}\\,(${z1} + ${z2})}{2}`,
      resultLatex: `a = ${formatLatexNum(centerDistMm, 2)}\\text{ mm}`,
    },
    contactRatio: {
      title: 'Razão de contato (m_{p})',
      equationLatex:
        'm_p = \\frac{\\sqrt{r_{a1}^2 - r_{b1}^2} + \\sqrt{r_{a2}^2 - r_{b2}^2} - a\\operatorname{sen}\\varphi}{\\pi\\,m\\cos\\varphi}',
      substitutionLatex: `m_p = \\frac{\\sqrt{${formatLatexNum(ra1, 2)}^2 - ${formatLatexNum(rb1, 2)}^2} + \\sqrt{${formatLatexNum(ra2, 2)}^2 - ${formatLatexNum(rb2, 2)}^2} - ${formatLatexNum(centerDistMm, 2)}\\operatorname{sen}${phiDeg}^\\circ}{${formatLatexNum(pb, 3)}}`,
      resultLatex: `m_p = ${formatLatexNum(contactRatio, 4)}`,
    },
    torque: {
      title: 'Torque no pinhão (T_{1})',
      equationLatex: 'T = \\frac{P \\cdot 9549}{n_1}',
      substitutionLatex: `T = \\frac{${formatLatexNum(P)} \\cdot 9549}{${formatLatexNum(n1, 0)}}`,
      resultLatex: `T = ${formatLatexNum(torqueNm, 3)}\\text{ N}\\cdot\\text{m}`,
    },
    wt: {
      title: 'Força tangencial (W_{t}) e radial (W_{r})',
      equationLatex:
        'W_t = \\frac{2\\,T}{d_1}, \\qquad W_r = W_t \\cdot \\tan\\varphi',
      substitutionLatex: `W_t = \\frac{2 \\cdot ${formatLatexNum(torqueNm, 3)} \\cdot 1000}{${formatLatexNum(d1Mm, 2)}}, \\qquad W_r = ${formatLatexNum(wtN, 2)} \\cdot \\tan(${phiDeg}^\\circ)`,
      resultLatex: `W_t = ${formatLatexNum(wtN, 2)}\\text{ N}, \\quad W_r = ${formatLatexNum(wrN, 2)}\\text{ N}`,
    },
    sigma: {
      title: 'Tensão de flexão de Lewis (σ)',
      equationLatex:
        '\\sigma = \\frac{K_v \\cdot W_t}{F \\cdot m \\cdot Y}, \\qquad K_v = \\frac{3{,}05 + v}{3{,}05}',
      substitutionLatex: `\\sigma_1 = \\frac{${formatLatexNum(kv, 4)} \\cdot ${formatLatexNum(wtN, 2)}}{${formatLatexNum(F)} \\cdot ${formatLatexNum(m)} \\cdot ${formatLatexNum(y1, 4)}}`,
      resultLatex: `\\sigma_1 = ${formatLatexNum(sigma1Mpa, 2)}\\text{ MPa} \\quad (n = \\frac{S_y}{\\sigma_1} = ${formatLatexNum(nSafety, 2)})`,
    },
  };

  return {
    valid: true,
    d1Mm,
    d2Mm,
    da1Mm,
    da2Mm,
    df1Mm,
    df2Mm,
    db1Mm,
    db2Mm,
    pitchMm,
    centerDistMm,
    ratioI,
    n2Rpm,
    contactRatio,
    torqueNm,
    wtN,
    wrN,
    vMs,
    kv,
    y1,
    y2,
    sigma1Mpa,
    sigma2Mpa,
    syMpa,
    sutMpa,
    nSafety,
    warnings,
    steps,
  };
}
