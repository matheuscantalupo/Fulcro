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
import { formatNumber } from '../utils/format';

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
      return [
        'Fulcro · Molas Helicoidais de Compressão',
        `D = ${formatNumber(r.dMeanMm, { maxDecimals: 2 })} mm | k = ${formatNumber(r.kNmm, { maxDecimals: 2 })} N/mm`,
        `τs = ${formatNumber(r.tauSolidMpa, { maxDecimals: 2 })} MPa | Ssy = ${formatNumber(r.ssyMpa, { maxDecimals: 2 })} MPa | n = ${formatNumber(r.nSolid)}`,
        `Na = ${formatNumber(r.naAdopted, { maxDecimals: 2 })} | Nt = ${formatNumber(r.nt, { maxDecimals: 2 })}`,
        `Ls = ${formatNumber(r.lsMm, { maxDecimals: 2 })} mm | L0 = ${formatNumber(r.l0Mm, { maxDecimals: 2 })} mm (limite flambagem ${formatNumber(r.bucklingLimitMm, { maxDecimals: 2 })} mm)`,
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
  // Fase 2 — Em breve
  {
    id: 'clutch',
    name: 'Embreagem de Disco',
    shortName: 'Embreagem de Disco',
    category: 'Em breve',
    icon: Disc,
    comingSoon: true,
    defaultParams: {},
    storageKey: 'fulcro:params:clutch',
  },
  {
    id: 'bearings',
    name: 'Rolamentos (Vida L10)',
    shortName: 'Rolamentos (L10)',
    category: 'Em breve',
    icon: Orbit,
    comingSoon: true,
    defaultParams: {},
    storageKey: 'fulcro:params:bearings',
  },
  {
    id: 'power-screws',
    name: 'Parafusos de Potência',
    shortName: 'Parafusos de Potência',
    category: 'Em breve',
    icon: Wrench,
    comingSoon: true,
    defaultParams: {},
    storageKey: 'fulcro:params:power-screws',
  },
  {
    id: 'v-belts',
    name: 'Correias em V',
    shortName: 'Correias em V',
    category: 'Em breve',
    icon: Gauge,
    comingSoon: true,
    defaultParams: {},
    storageKey: 'fulcro:params:v-belts',
  },
  {
    id: 'shafts',
    name: 'Eixos',
    shortName: 'Eixos',
    category: 'Em breve',
    icon: Settings2,
    comingSoon: true,
    defaultParams: {},
    storageKey: 'fulcro:params:shafts',
  },
  {
    id: 'bolted-joints',
    name: 'Juntas Parafusadas',
    shortName: 'Juntas Parafusadas',
    category: 'Em breve',
    icon: Bolt,
    comingSoon: true,
    defaultParams: {},
    storageKey: 'fulcro:params:bolted-joints',
  },
  {
    id: 'extension-springs',
    name: 'Molas de Tração',
    shortName: 'Molas de Tração',
    category: 'Em breve',
    icon: Anchor,
    comingSoon: true,
    defaultParams: {},
    storageKey: 'fulcro:params:extension-springs',
  },
  {
    id: 'torsion-springs',
    name: 'Molas de Torção',
    shortName: 'Molas de Torção',
    category: 'Em breve',
    icon: RotateCw,
    comingSoon: true,
    defaultParams: {},
    storageKey: 'fulcro:params:torsion-springs',
  },
];

export const ACTIVE_MODULES = MODULE_REGISTRY.filter((m) => !m.comingSoon);
export const COMING_SOON_MODULES = MODULE_REGISTRY.filter((m) => m.comingSoon);
export const MODULE_ICON_FALLBACK = Spline;
