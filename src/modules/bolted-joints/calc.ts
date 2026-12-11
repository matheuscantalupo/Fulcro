import type { StepByStepInfo, ValidationMessage } from '../types';
import { formatLatexNum, formatNumber } from '../../utils/format';

export type BoltClassId = '4.6' | '5.8' | '8.8' | '9.8' | '10.9' | '12.9';
export type BoltSizeId = 'M6' | 'M8' | 'M10' | 'M12' | 'M14' | 'M16' | 'M20' | 'M24';
export type MemberMaterialId = 'steel' | 'cast_iron' | 'aluminum';

export const BOLT_CLASSES: Record<
  BoltClassId,
  { id: BoltClassId; label: string; spMpa: number; syMpa: number; sutMpa: number }
> = {
  '4.6': { id: '4.6', label: 'Classe 4.6 (Sp = 225 MPa)', spMpa: 225, syMpa: 240, sutMpa: 400 },
  '5.8': { id: '5.8', label: 'Classe 5.8 (Sp = 380 MPa)', spMpa: 380, syMpa: 420, sutMpa: 520 },
  '8.8': { id: '8.8', label: 'Classe 8.8 (Sp = 600 MPa)', spMpa: 600, syMpa: 660, sutMpa: 830 },
  '9.8': { id: '9.8', label: 'Classe 9.8 (Sp = 650 MPa)', spMpa: 650, syMpa: 720, sutMpa: 900 },
  '10.9': { id: '10.9', label: 'Classe 10.9 (Sp = 830 MPa)', spMpa: 830, syMpa: 940, sutMpa: 1040 },
  '12.9': { id: '12.9', label: 'Classe 12.9 (Sp = 970 MPa)', spMpa: 970, syMpa: 1100, sutMpa: 1220 },
};

export const BOLT_SIZES: Record<
  BoltSizeId,
  { id: BoltSizeId; dMm: number; pitchMm: number; atMm2: number }
> = {
  M6: { id: 'M6', dMm: 6, pitchMm: 1.0, atMm2: 20.1 },
  M8: { id: 'M8', dMm: 8, pitchMm: 1.25, atMm2: 36.6 },
  M10: { id: 'M10', dMm: 10, pitchMm: 1.5, atMm2: 58.0 },
  M12: { id: 'M12', dMm: 12, pitchMm: 1.75, atMm2: 84.3 },
  M14: { id: 'M14', dMm: 14, pitchMm: 2.0, atMm2: 115 },
  M16: { id: 'M16', dMm: 16, pitchMm: 2.0, atMm2: 157 },
  M20: { id: 'M20', dMm: 20, pitchMm: 2.5, atMm2: 245 },
  M24: { id: 'M24', dMm: 24, pitchMm: 3.0, atMm2: 353 },
};

export const MEMBER_MATERIALS: Record<
  MemberMaterialId,
  { id: MemberMaterialId; label: string; eGpa: number }
> = {
  steel: { id: 'steel', label: 'Aço (E = 207 GPa)', eGpa: 207 },
  cast_iron: { id: 'cast_iron', label: 'Ferro fundido (E = 100 GPa)', eGpa: 100 },
  aluminum: { id: 'aluminum', label: 'Alumínio (E = 71,7 GPa)', eGpa: 71.7 },
};

export interface BoltedJointParams {
  boltSize: BoltSizeId;
  boltClass: BoltClassId;
  memberMaterial: MemberMaterialId;
  boltLengthMm: number;
  gripLengthMm: number;
  externalLoadKn: number;
  permanentJoint: boolean;
  torqueCoeffK: number;
}

export const BOLTED_JOINT_DEFAULT_PARAMS: BoltedJointParams = {
  boltSize: 'M12',
  boltClass: '8.8',
  memberMaterial: 'steel',
  boltLengthMm: 60,
  gripLengthMm: 40,
  externalLoadKn: 12,
  permanentJoint: false,
  torqueCoeffK: 0.2,
};

export interface BoltedJointResult {
  valid: boolean;
  fpKn: number;
  fiKn: number;
  torqueNm: number;
  kbKnMm: number;
  kmKnMm: number;
  stiffnessC: number;
  fbKn: number;
  fmKn: number;
  npYield: number;
  nlLoad: number;
  n0Separation: number;
  separated: boolean;
  warnings: ValidationMessage[];
  steps: Record<string, StepByStepInfo>;
}

export function calculateBoltedJoint(
  params: BoltedJointParams
): BoltedJointResult {
  const warnings: ValidationMessage[] = [];
  const size = BOLT_SIZES[params.boltSize] ?? BOLT_SIZES.M12;
  const cls = BOLT_CLASSES[params.boltClass] ?? BOLT_CLASSES['8.8'];
  const mat = MEMBER_MATERIALS[params.memberMaterial] ?? MEMBER_MATERIALS.steel;

  const { boltLengthMm, gripLengthMm, externalLoadKn, permanentJoint, torqueCoeffK } = params;
  if (
    boltLengthMm <= gripLengthMm ||
    gripLengthMm <= 0 ||
    externalLoadKn <= 0 ||
    torqueCoeffK <= 0
  ) {
    warnings.push({
      id: 'bolt-invalid',
      severity: 'error',
      title: 'Parâmetros inválidos para a junta parafusada',
      description: 'Exige-se comprimento do parafuso L > espessura da junta l > 0 e carga P > 0.',
    });
    return {
      valid: false,
      fpKn: NaN,
      fiKn: NaN,
      torqueNm: NaN,
      kbKnMm: NaN,
      kmKnMm: NaN,
      stiffnessC: NaN,
      fbKn: NaN,
      fmKn: NaN,
      npYield: NaN,
      nlLoad: NaN,
      n0Separation: NaN,
      separated: false,
      warnings,
      steps: {},
    };
  }

  const d = size.dMm;
  const at = size.atMm2;
  const ad = (Math.PI * d * d) / 4;
  const eBoltMpa = 207000;

  // Comprimento roscado métrico padrão (Shigley Eq. 8-14)
  const ltTotal = boltLengthMm <= 125 ? 2 * d + 6 : boltLengthMm <= 200 ? 2 * d + 12 : 2 * d + 25;
  const ld = Math.max(0, boltLengthMm - ltTotal);
  const lt = Math.max(0, gripLengthMm - ld);
  const ldEff = Math.min(gripLengthMm, ld);

  const kbNmm = (ad * at * eBoltMpa) / (ad * lt + at * ldEff);
  const kbKnMm = kbNmm / 1000;

  // Rigidez dos membros (tronco de cone simétrico, alpha = 30°, Shigley Eq. 8-20)
  const kmNmm =
    (0.5774 * Math.PI * mat.eGpa * 1000 * d) /
    (2 *
      Math.log(
        (5 * (0.5774 * gripLengthMm + 0.5 * d)) /
          (0.5774 * gripLengthMm + 2.5 * d)
      ));
  const kmKnMm = kmNmm / 1000;

  const stiffnessC = kbKnMm / (kbKnMm + kmKnMm);
  const fpKn = (at * cls.spMpa) / 1000;
  const fiFraction = permanentJoint ? 0.9 : 0.75;
  const fiKn = fiFraction * fpKn;
  const torqueNm = torqueCoeffK * fiKn * d;

  const fbKn = stiffnessC * externalLoadKn + fiKn;
  const fmKn = (1 - stiffnessC) * externalLoadKn - fiKn;
  const separated = fmKn >= 0;

  const npYield = fpKn / fbKn;
  const nlLoad = (fpKn - fiKn) / (stiffnessC * externalLoadKn);
  const n0Separation = fiKn / ((1 - stiffnessC) * externalLoadKn);

  if (separated || n0Separation < 1.1) {
    warnings.push({
      id: 'bolt-separation',
      severity: separated ? 'error' : 'warning',
      title: separated
        ? 'Separação iminente da junta (F_{m} ≥ 0)'
        : `Margem contra separação reduzida (n_{0} = ${formatNumber(n0Separation, { maxDecimals: 2 })})`,
      description: 'Aumente a classe/bitola do parafuso ou reduza a carga externa por parafuso.',
    });
  }
  if (nlLoad < 1.1) {
    warnings.push({
      id: 'bolt-overload',
      severity: nlLoad < 1 ? 'error' : 'warning',
      title: `Fator de carga externa n_{L} = ${formatNumber(nlLoad, { maxDecimals: 2 })} (< 1,1)`,
      description: 'A carga no parafuso aproxima-se da carga de prova F_{p}.',
    });
  }

  const steps: Record<string, StepByStepInfo> = {
    preload: {
      title: 'Carga de prova (F_{p}) e pré-carga inicial (F_{i})',
      equationLatex: `F_p = A_t\\,S_p,\\quad F_i = ${formatLatexNum(fiFraction, 2)}\\,F_p`,
      substitutionLatex: `F_p = ${formatLatexNum(at, 1)} \\cdot ${cls.spMpa}\\text{ N} = ${formatLatexNum(fpKn, 2)}\\text{ kN}`,
      resultLatex: `F_i = ${formatLatexNum(fiKn, 2)}\\text{ kN}\\; (T \\approx ${formatLatexNum(torqueNm, 1)}\\text{ N}\\cdot\\text{m})`,
    },
    stiffness: {
      title: 'Rigidez do parafuso (k_{b}), dos membros (k_{m}) e constante C',
      equationLatex: 'C = \\frac{k_b}{k_b + k_m}',
      substitutionLatex: `C = \\frac{${formatLatexNum(kbKnMm, 1)}}{${formatLatexNum(kbKnMm, 1)} + ${formatLatexNum(kmKnMm, 1)}}`,
      resultLatex: `C = ${formatLatexNum(stiffnessC, 3)}`,
    },
    forces: {
      title: 'Parcelas de carga no parafuso (F_{b}) e membros (F_{m})',
      equationLatex: 'F_b = C\\,P + F_i,\\quad F_m = (1 - C)\\,P - F_i',
      substitutionLatex: `F_b = ${formatLatexNum(stiffnessC, 3)}\\cdot${formatLatexNum(externalLoadKn, 2)} + ${formatLatexNum(fiKn, 2)}`,
      resultLatex: `F_b = ${formatLatexNum(fbKn, 2)}\\text{ kN},\\quad F_m = ${formatLatexNum(fmKn, 2)}\\text{ kN}`,
    },
    safety: {
      title: 'Fatores de segurança (n_{L}, n_{p}, n_{0})',
      equationLatex:
        'n_L = \\frac{F_p - F_i}{C\\,P},\\quad n_p = \\frac{F_p}{F_b},\\quad n_0 = \\frac{F_i}{(1 - C)\\,P}',
      substitutionLatex: `n_L = \\frac{${formatLatexNum(fpKn, 2)} - ${formatLatexNum(fiKn, 2)}}{${formatLatexNum(stiffnessC, 3)}\\cdot${formatLatexNum(externalLoadKn, 2)}}`,
      resultLatex: `n_L = ${formatLatexNum(nlLoad, 2)},\\; n_p = ${formatLatexNum(npYield, 2)},\\; n_0 = ${formatLatexNum(n0Separation, 2)}`,
    },
  };

  return {
    valid: true,
    fpKn,
    fiKn,
    torqueNm,
    kbKnMm,
    kmKnMm,
    stiffnessC,
    fbKn,
    fmKn,
    npYield,
    nlLoad,
    n0Separation,
    separated,
    warnings,
    steps,
  };
}
