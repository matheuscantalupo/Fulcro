import {
  Activity,
  Anchor,
  Bolt,
  CircleDot,
  Cog,
  Disc,
  Gauge,
  Link2,
  Orbit,
  RotateCw,
  Settings2,
  Spline,
  Wrench,
} from 'lucide-react';
import type { RegisteredModule } from './types';
import {
  calculateDiscBrake,
  DISC_BRAKE_DEFAULT_PARAMS,
  type DiscBrakeParams,
} from './disc-brake/calc';
import { DiscBrakeModule } from './disc-brake/DiscBrakeModule';
import {
  calculateDrumBrake,
  DRUM_BRAKE_DEFAULT_PARAMS,
  type DrumBrakeParams,
} from './drum-brake/calc';
import { DrumBrakeModule } from './drum-brake/DrumBrakeModule';
import {
  calculateDynamicSpring,
  calculateSpring,
  SPRING_DEFAULT_PARAMS,
  type SpringParams,
} from './springs/calc';
import { SpringModule } from './springs/SpringModule';
import {
  calculateGears,
  GEAR_DEFAULT_PARAMS,
  type GearParams,
} from './gears/calc';
import { GearsModule } from './gears/GearsModule';
import {
  calculateChain,
  CHAIN_DEFAULT_PARAMS,
  type ChainParams,
} from './chains/calc';
import { ChainsModule } from './chains/ChainsModule';
import {
  calculateClutch,
  CLUTCH_DEFAULT_PARAMS,
  type ClutchParams,
} from './clutch/calc';
import { ClutchModule } from './clutch/ClutchModule';
import {
  BEARINGS_DEFAULT_PARAMS,
  calculateBearings,
  type BearingsParams,
} from './bearings/calc';
import { BearingsModule } from './bearings/BearingsModule';
import {
  calculatePowerScrew,
  POWER_SCREW_DEFAULT_PARAMS,
  type PowerScrewParams,
} from './power-screws/calc';
import { PowerScrewsModule } from './power-screws/PowerScrewsModule';
import {
  calculateVBelts,
  VBELT_DEFAULT_PARAMS,
  type VBeltParams,
} from './v-belts/calc';
import { VBeltsModule } from './v-belts/VBeltsModule';
import {
  calculateShaft,
  SHAFT_DEFAULT_PARAMS,
  type ShaftParams,
} from './shafts/calc';
import { ShaftsModule } from './shafts/ShaftsModule';
import {
  BOLTED_JOINT_DEFAULT_PARAMS,
  calculateBoltedJoint,
  type BoltedJointParams,
} from './bolted-joints/calc';
import { BoltedJointsModule } from './bolted-joints/BoltedJointsModule';
import {
  calculateExtensionSpring,
  EXTENSION_SPRING_DEFAULT_PARAMS,
  type ExtensionSpringParams,
} from './extension-springs/calc';
import { ExtensionSpringsModule } from './extension-springs/ExtensionSpringsModule';
import {
  calculateTorsionSpring,
  TORSION_SPRING_DEFAULT_PARAMS,
  type TorsionSpringParams,
} from './torsion-springs/calc';
import { TorsionSpringsModule } from './torsion-springs/TorsionSpringsModule';
import { formatNumber } from '../utils/format';

export const MODULE_CATEGORIES = [
  'Freios e Embreagens',
  'Elementos Elásticos',
  'Transmissões',
  'Apoios e Eixos',
  'Parafusos e Juntas',
] as const;

export const MODULE_REGISTRY: RegisteredModule[] = [
  {
    id: 'disc-brake',
    name: 'Freio a Disco',
    shortName: 'Freio a Disco',
    category: 'Freios e Embreagens',
    icon: Disc,
    defaultParams: DISC_BRAKE_DEFAULT_PARAMS,
    storageKey: 'fulcro:params:disc-brake',
    Component: DiscBrakeModule,
    buildSummaryText: (p: DiscBrakeParams) => {
      const r = calculateDiscBrake(p);
      if (!r.valid) return 'Freio a Disco — Parâmetros inválidos';
      return [
        'Fulcro · Freio a Disco',
        `Modo: ${p.mode === 'unlimited' ? 'Espaço ilimitado' : 'Espaço limitado'}`,
        `Di = ${formatNumber(r.diMm)} mm (adotado ${r.diAdoptedMm} mm)`,
        `Do = ${formatNumber(r.doMm)} mm (adotado ${r.doAdoptedMm} mm)`,
        `Faces N = ${r.facesUsed}`,
        `p_real = ${formatNumber(r.pRealKpa, { maxDecimals: 2 })} kPa (p_máx = ${formatNumber(r.pMaxKpa, { maxDecimals: 2 })} kPa)`,
        `Força de aplicação F = ${formatNumber(r.forceKn)} kN`,
      ].join('\n');
    },
  },
  {
    id: 'drum-brake',
    name: 'Freio a Tambor',
    shortName: 'Freio a Tambor',
    category: 'Freios e Embreagens',
    icon: CircleDot,
    defaultParams: DRUM_BRAKE_DEFAULT_PARAMS,
    storageKey: 'fulcro:params:drum-brake',
    Component: DrumBrakeModule,
    buildSummaryText: (p: DrumBrakeParams) => {
      const r = calculateDrumBrake(p);
      if (!r.valid) return 'Freio a Tambor — Parâmetros inválidos';
      return [
        'Fulcro · Freio a Tambor (sapata interna articulada)',
        `a = ${formatNumber(r.aMm)} mm`,
        `Mn = ${formatNumber(r.mnNm, { maxDecimals: 3 })} N·m`,
        `Mf = ${formatNumber(r.mfNm, { maxDecimals: 3 })} N·m`,
        `Fa = ${formatNumber(r.faN, { maxDecimals: 2 })} N`,
        `T1 = ${formatNumber(r.t1Nm)} N·m | T2 = ${formatNumber(r.t2Nm)} N·m | T_total = ${formatNumber(r.tTotalNm)} N·m`,
      ].join('\n');
    },
  },
  {
    id: 'clutch',
    name: 'Embreagem de Disco',
    shortName: 'Embreagem de Disco',
    category: 'Freios e Embreagens',
    icon: Disc,
    defaultParams: CLUTCH_DEFAULT_PARAMS,
    storageKey: 'fulcro:params:clutch',
    Component: ClutchModule,
    buildSummaryText: (p: ClutchParams) => {
      const r = calculateClutch(p);
      if (!r.valid) return 'Embreagem de Disco — Parâmetros inválidos';
      return [
        'Fulcro · Embreagem de Disco',
        `Hipótese: ${p.theory === 'uniform_wear' ? 'Desgaste uniforme' : 'Pressão uniforme'}`,
        `rm = ${formatNumber(r.rmMm, { maxDecimals: 2 })} mm | ri/ro = ${formatNumber(r.riOverRo, { maxDecimals: 3 })}`,
        `F_req = ${formatNumber(r.forceReqN, { maxDecimals: 1 })} N | p_real = ${formatNumber(r.pRealKpa, { maxDecimals: 1 })} kPa`,
        `T_cap = ${formatNumber(r.torqueCapNm, { maxDecimals: 1 })} N·m | FS = ${formatNumber(r.safetyFactor, { maxDecimals: 2 })}`,
      ].join('\n');
    },
  },
  {
    id: 'springs',
    name: 'Molas Helicoidais de Compressão',
    shortName: 'Molas de Compressão',
    category: 'Elementos Elásticos',
    icon: Activity,
    defaultParams: SPRING_DEFAULT_PARAMS,
    storageKey: 'fulcro:params:springs',
    Component: SpringModule,
    buildSummaryText: (p: SpringParams) => {
      const r = calculateSpring(p);
      if (!r.valid) return 'Molas de Compressão — Parâmetros inválidos';
      const lines = [
        'Fulcro · Molas Helicoidais de Compressão',
        `D = ${formatNumber(r.dMeanMm, { maxDecimals: 2 })} mm | k = ${formatNumber(r.kNmm, { maxDecimals: 2 })} N/mm`,
        `τs = ${formatNumber(r.tauSolidMpa, { maxDecimals: 2 })} MPa | Ssy = ${formatNumber(r.ssyMpa, { maxDecimals: 2 })} MPa | n = ${formatNumber(r.nSolid)}`,
        `Na = ${formatNumber(r.naAdopted, { maxDecimals: 2 })} | Nt = ${formatNumber(r.nt, { maxDecimals: 2 })}`,
        `Ls = ${formatNumber(r.lsMm, { maxDecimals: 2 })} mm | L0 = ${formatNumber(r.l0Mm, { maxDecimals: 2 })} mm (limite flambagem ${formatNumber(r.bucklingLimitMm, { maxDecimals: 2 })} mm)`,
      ];
      if (p.designMode === 'dynamic') {
        const dyn = calculateDynamicSpring(p);
        if (dyn.valid) {
          lines.push(
            `Dinâmico (${p.fatigueCriterion}): nf = ${formatNumber(dyn.nf, { maxDecimals: 2 })} | ny = ${formatNumber(dyn.ny, { maxDecimals: 2 })} | fn = ${formatNumber(dyn.naturalFreqHz, { maxDecimals: 1 })} Hz`
          );
        }
      }
      return lines.join('\n');
    },
  },
  {
    id: 'extension-springs',
    name: 'Molas Helicoidais de Tração',
    shortName: 'Molas de Tração',
    category: 'Elementos Elásticos',
    icon: Anchor,
    defaultParams: EXTENSION_SPRING_DEFAULT_PARAMS,
    storageKey: 'fulcro:params:extension-springs',
    Component: ExtensionSpringsModule,
    buildSummaryText: (p: ExtensionSpringParams) => {
      const r = calculateExtensionSpring(p);
      if (!r.valid) return 'Molas de Tração — Parâmetros inválidos';
      return [
        'Fulcro · Molas Helicoidais de Tração',
        `D = ${formatNumber(r.dMeanMm, { maxDecimals: 2 })} mm | k = ${formatNumber(r.kNmm, { maxDecimals: 3 })} N/mm`,
        `Fi = ${formatNumber(r.fiN, { maxDecimals: 1 })} N (τi = ${formatNumber(r.tauIniMpa, { maxDecimals: 1 })} MPa)`,
        `τ_corpo = ${formatNumber(r.tauBodyMpa, { maxDecimals: 1 })} MPa (n = ${formatNumber(r.nBody, { maxDecimals: 2 })})`,
        `Gancho σA = ${formatNumber(r.sigmaHookAMpa, { maxDecimals: 1 })} MPa (nA = ${formatNumber(r.nHookBending, { maxDecimals: 2 })}) | τB = ${formatNumber(r.tauHookBMpa, { maxDecimals: 1 })} MPa (nB = ${formatNumber(r.nHookTorsion, { maxDecimals: 2 })})`,
      ].join('\n');
    },
  },
  {
    id: 'torsion-springs',
    name: 'Molas Helicoidais de Torção',
    shortName: 'Molas de Torção',
    category: 'Elementos Elásticos',
    icon: RotateCw,
    defaultParams: TORSION_SPRING_DEFAULT_PARAMS,
    storageKey: 'fulcro:params:torsion-springs',
    Component: TorsionSpringsModule,
    buildSummaryText: (p: TorsionSpringParams) => {
      const r = calculateTorsionSpring(p);
      if (!r.valid) return 'Molas de Torção — Parâmetros inválidos';
      return [
        'Fulcro · Molas Helicoidais de Torção',
        `D = ${formatNumber(r.dMeanMm, { maxDecimals: 2 })} mm | Na = ${formatNumber(r.naTotal, { maxDecimals: 2 })} espiras`,
        `k' = ${formatNumber(r.kNmmPerTurn, { maxDecimals: 1 })} N·mm/volta | θ_máx = ${formatNumber(r.thetaMaxDeg, { maxDecimals: 1 })}°`,
        `σ_máx = ${formatNumber(r.sigmaMaxMpa, { maxDecimals: 1 })} MPa | n = ${formatNumber(r.nSafety, { maxDecimals: 2 })}`,
        `Di' = ${formatNumber(r.innerDiamLoadedMm, { maxDecimals: 2 })} mm | Folga mandril = ${formatNumber(r.mandrelClearanceMm, { maxDecimals: 2 })} mm`,
      ].join('\n');
    },
  },
  {
    id: 'gears',
    name: 'Engrenagens Cilíndricas de Dentes Retos',
    shortName: 'Engrenagens Retas',
    category: 'Transmissões',
    icon: Cog,
    defaultParams: GEAR_DEFAULT_PARAMS,
    storageKey: 'fulcro:params:gears',
    Component: GearsModule,
    buildSummaryText: (p: GearParams) => {
      const r = calculateGears(p);
      if (!r.valid) return 'Engrenagens — Parâmetros inválidos';
      return [
        'Fulcro · Engrenagens Cilíndricas de Dentes Retos',
        `d1 = ${formatNumber(r.d1Mm, { maxDecimals: 2 })} mm | d2 = ${formatNumber(r.d2Mm, { maxDecimals: 2 })} mm | a = ${formatNumber(r.centerDistMm, { maxDecimals: 2 })} mm`,
        `i = ${formatNumber(r.ratioI, { maxDecimals: 3 })} | mp = ${formatNumber(r.contactRatio, { maxDecimals: 3 })}`,
        `Wt = ${formatNumber(r.wtN, { maxDecimals: 2 })} N | Wr = ${formatNumber(r.wrN, { maxDecimals: 2 })} N`,
        `σ1 = ${formatNumber(r.sigma1Mpa, { maxDecimals: 2 })} MPa | n = ${formatNumber(r.nSafety, { maxDecimals: 2 })}`,
      ].join('\n');
    },
  },
  {
    id: 'chains',
    name: 'Rodas Dentadas e Corrente de Rolos',
    shortName: 'Correntes de Rolos',
    category: 'Transmissões',
    icon: Link2,
    defaultParams: CHAIN_DEFAULT_PARAMS,
    storageKey: 'fulcro:params:chains',
    Component: ChainsModule,
    buildSummaryText: (p: ChainParams) => {
      const r = calculateChain(p);
      if (!r.valid) return 'Correntes de Rolos — Parâmetros inválidos';
      return [
        `Fulcro · Rodas Dentadas e Corrente ANSI ${p.ansi}`,
        `D1 = ${formatNumber(r.d1Mm, { maxDecimals: 2 })} mm | D2 = ${formatNumber(r.d2Mm, { maxDecimals: 2 })} mm`,
        `L = ${r.lAdoptedPitches} passos | C_aj = ${formatNumber(r.cAdjustedMm, { maxDecimals: 2 })} mm`,
        `v = ${formatNumber(r.vMs, { maxDecimals: 3 })} m/s | Pd = ${formatNumber(r.pdKw, { maxDecimals: 3 })} kW | H = ${formatNumber(r.hTotalKw, { maxDecimals: 3 })} kW`,
      ].join('\n');
    },
  },
  {
    id: 'v-belts',
    name: 'Transmissão por Correias em V',
    shortName: 'Correias em V',
    category: 'Transmissões',
    icon: Gauge,
    defaultParams: VBELT_DEFAULT_PARAMS,
    storageKey: 'fulcro:params:v-belts',
    Component: VBeltsModule,
    buildSummaryText: (p: VBeltParams) => {
      const r = calculateVBelts(p);
      if (!r.valid) return 'Correias em V — Parâmetros inválidos';
      return [
        `Fulcro · Correias em V (Seção ${p.section}, ${p.numBelts}×)`,
        `v = ${formatNumber(r.vMs, { maxDecimals: 2 })} m/s | i = ${formatNumber(r.ratio, { maxDecimals: 2 })} | Lp = ${formatNumber(r.beltLengthMm, { maxDecimals: 1 })} mm`,
        `F1 = ${formatNumber(r.f1N, { maxDecimals: 1 })} N | F2 = ${formatNumber(r.f2N, { maxDecimals: 1 })} N | Fc = ${formatNumber(r.fcN, { maxDecimals: 1 })} N`,
        `Força total nos eixos = ${formatNumber(r.shaftForceN, { maxDecimals: 1 })} N`,
      ].join('\n');
    },
  },
  {
    id: 'bearings',
    name: 'Rolamentos (Vida L_{10})',
    shortName: 'Rolamentos (L_{10})',
    category: 'Apoios e Eixos',
    icon: Orbit,
    defaultParams: BEARINGS_DEFAULT_PARAMS,
    storageKey: 'fulcro:params:bearings',
    Component: BearingsModule,
    buildSummaryText: (p: BearingsParams) => {
      const r = calculateBearings(p);
      if (!r.valid) return 'Rolamentos — Parâmetros inválidos';
      return [
        'Fulcro · Rolamentos (Vida L10 / ISO 281)',
        `P = ${formatNumber(r.pEquivKn, { maxDecimals: 3 })} kN | L10 = ${formatNumber(r.l10RevM, { maxDecimals: 2 })} ×10⁶ rev`,
        `L10h = ${formatNumber(r.l10Hours, { maxDecimals: 0 })} h | a1 = ${formatNumber(r.a1Reliability, { maxDecimals: 3 })} | Lna = ${formatNumber(r.lnaHours, { maxDecimals: 0 })} h`,
        `C_req = ${formatNumber(r.cReqKn, { maxDecimals: 2 })} kN | C_cat / C_req = ${formatNumber(r.capacityRatio, { maxDecimals: 2 })}`,
      ].join('\n');
    },
  },
  {
    id: 'shafts',
    name: 'Eixos (Fadiga DE-Goodman / DE-Gerber)',
    shortName: 'Eixos',
    category: 'Apoios e Eixos',
    icon: Settings2,
    defaultParams: SHAFT_DEFAULT_PARAMS,
    storageKey: 'fulcro:params:shafts',
    Component: ShaftsModule,
    buildSummaryText: (p: ShaftParams) => {
      const r = calculateShaft(p);
      if (!r.valid) return 'Eixos — Parâmetros inválidos';
      return [
        'Fulcro · Eixos em Flexo-Torção',
        `d_Goodman = ${formatNumber(r.dGoodmanMm, { maxDecimals: 2 })} mm | d_Gerber = ${formatNumber(r.dGerberMm, { maxDecimals: 2 })} mm`,
        `d avaliado = ${formatNumber(r.dEvaluatedMm, { maxDecimals: 2 })} mm`,
        `n_Goodman = ${formatNumber(r.nGoodman, { maxDecimals: 2 })} | n_Gerber = ${formatNumber(r.nGerber, { maxDecimals: 2 })} | ny = ${formatNumber(r.nYield, { maxDecimals: 2 })}`,
      ].join('\n');
    },
  },
  {
    id: 'power-screws',
    name: 'Parafusos de Potência',
    shortName: 'Parafusos de Potência',
    category: 'Parafusos e Juntas',
    icon: Wrench,
    defaultParams: POWER_SCREW_DEFAULT_PARAMS,
    storageKey: 'fulcro:params:power-screws',
    Component: PowerScrewsModule,
    buildSummaryText: (p: PowerScrewParams) => {
      const r = calculatePowerScrew(p);
      if (!r.valid) return 'Parafusos de Potência — Parâmetros inválidos';
      return [
        'Fulcro · Parafusos de Potência',
        `dm = ${formatNumber(r.dmMm, { maxDecimals: 2 })} mm | avanço l = ${formatNumber(r.leadMm, { maxDecimals: 2 })} mm`,
        `TR = ${formatNumber(r.trNm, { maxDecimals: 2 })} N·m | TL = ${formatNumber(r.tlNm, { maxDecimals: 2 })} N·m`,
        `Eficiência e = ${formatNumber(r.efficiencyPct, { maxDecimals: 1 })}% | Autotravante: ${r.selfLocking ? 'Sim' : 'Não'}`,
        `von Mises σ' = ${formatNumber(r.vonMisesMpa, { maxDecimals: 2 })} MPa`,
      ].join('\n');
    },
  },
  {
    id: 'bolted-joints',
    name: 'Juntas Parafusadas',
    shortName: 'Juntas Parafusadas',
    category: 'Parafusos e Juntas',
    icon: Bolt,
    defaultParams: BOLTED_JOINT_DEFAULT_PARAMS,
    storageKey: 'fulcro:params:bolted-joints',
    Component: BoltedJointsModule,
    buildSummaryText: (p: BoltedJointParams) => {
      const r = calculateBoltedJoint(p);
      if (!r.valid) return 'Juntas Parafusadas — Parâmetros inválidos';
      return [
        `Fulcro · Juntas Parafusadas (${p.boltSize} Classe ${p.boltClass})`,
        `Fi = ${formatNumber(r.fiKn, { maxDecimals: 2 })} kN (T ≈ ${formatNumber(r.torqueNm, { maxDecimals: 1 })} N·m) | C = ${formatNumber(r.stiffnessC, { maxDecimals: 3 })}`,
        `Fb = ${formatNumber(r.fbKn, { maxDecimals: 2 })} kN | Fm = ${formatNumber(r.fmKn, { maxDecimals: 2 })} kN`,
        `np = ${formatNumber(r.npYield, { maxDecimals: 2 })} | nL = ${formatNumber(r.nlLoad, { maxDecimals: 2 })} | n0 = ${formatNumber(r.n0Separation, { maxDecimals: 2 })}`,
      ].join('\n');
    },
  },
];

export const ACTIVE_MODULES = MODULE_REGISTRY.filter((m) => !m.comingSoon);
export const COMING_SOON_MODULES = MODULE_REGISTRY.filter((m) => m.comingSoon);
export const MODULE_ICON_FALLBACK = Spline;
