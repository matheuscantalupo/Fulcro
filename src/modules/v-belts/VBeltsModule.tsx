import { useMemo } from 'react';
import type { ModuleComponentProps, ResultGroupData } from '../types';
import {
  AnimationCardShell,
  ModuleFooter,
  ModuleTopActions,
  PreferencesGroup,
  ResultGroups,
  SelectRow,
  SpinRow,
  ValidationBanners,
} from '../../components/AdwControls';
import { formatNumber } from '../../utils/format';
import {
  calculateVBelts,
  VBELT_SECTIONS,
  type VBeltParams,
  type VBeltSection,
} from './calc';
import { VBeltsAnim } from './VBeltsAnim';

export function VBeltsModule({
  params,
  onChange,
  onResetExample,
  onOpenStepByStep,
  animState,
  onAnimStateChange,
}: ModuleComponentProps<VBeltParams>) {
  const result = useMemo(() => calculateVBelts(params), [params]);

  const resultGroups: ResultGroupData[] = useMemo(() => {
    if (!result.valid) return [];
    return [
      {
        id: 'vbelt-kinematics',
        title: 'Cinemática e geometria das polias',
        rows: [
          {
            id: 'ratio-rpm2',
            label: 'Relação de transmissão (i) e rotação n_{2}',
            value: `${formatNumber(result.ratio, { maxDecimals: 3 })} : 1 (${formatNumber(result.rpm2, { maxDecimals: 0 })} rpm)`,
          },
          {
            id: 'v-ms',
            label: 'Velocidade linear da correia (v)',
            value: formatNumber(result.vMs, { maxDecimals: 2 }),
            unit: 'm/s',
            status: result.vMs <= 25 ? 'success' : 'warning',
            step: result.steps.v,
          },
          {
            id: 'theta',
            label: 'Ângulo de abraçamento (θ_{1} / θ_{2})',
            value: `${formatNumber(result.theta1Deg, { maxDecimals: 1 })}° / ${formatNumber(result.theta2Deg, { maxDecimals: 1 })}°`,
          },
          {
            id: 'lp',
            label: 'Comprimento primitivo da correia (L_{p})',
            value: formatNumber(result.beltLengthMm, { maxDecimals: 1 }),
            unit: 'mm',
            step: result.steps.length,
          },
        ],
      },
      {
        id: 'vbelt-forces',
        title: 'Trações na correia e carga no eixo',
        rows: [
          {
            id: 'pd',
            label: 'Potência de projeto (P_{d} = K_{s}·P)',
            value: formatNumber(result.pdKw, { maxDecimals: 2 }),
            unit: 'kW',
          },
          {
            id: 'fc',
            label: 'Tensão centrífuga por correia (F_{c})',
            value: formatNumber(result.fcN, { maxDecimals: 1 }),
            unit: 'N',
            step: result.steps.fc,
          },
          {
            id: 'f1-f2',
            label: 'Ramo tenso (F_{1}) / Ramo frouxo (F_{2}) por correia',
            value: `${formatNumber(result.f1N, { maxDecimals: 1 })} / ${formatNumber(result.f2N, { maxDecimals: 1 })}`,
            unit: 'N',
            step: result.steps.tensions,
          },
          {
            id: 'fi',
            label: 'Pré-tensão inicial estática por correia (F_{i})',
            value: formatNumber(result.fiN, { maxDecimals: 1 }),
            unit: 'N',
          },
          {
            id: 'shaft-force',
            label: `Força resultante total sobre os eixos (${params.numBelts}×)`,
            value: formatNumber(result.shaftForceN, { maxDecimals: 1 }),
            unit: 'N',
          },
        ],
      },
    ];
  }, [result, params.numBelts]);

  return (
    <div className="space-y-4">
      <ModuleTopActions onResetExample={onResetExample} />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-5">
          <PreferencesGroup title="Perfil da correia e potência">
            <SelectRow<VBeltSection>
              label="Seção clássica da correia"
              value={params.section}
              options={Object.values(VBELT_SECTIONS).map((s) => ({
                value: s.id,
                label: s.label,
              }))}
              onChange={(section) => onChange({ ...params, section })}
            />
            <SpinRow
              label="Potência nominal (P)"
              unit="kW"
              value={params.powerNomKw}
              step={0.5}
              min={0.1}
              decimals={2}
              onChange={(powerNomKw) => onChange({ ...params, powerNomKw })}
            />
            <SpinRow
              label="Fator de serviço (K_{s})"
              value={params.serviceFactorKs}
              step={0.05}
              min={1}
              max={2.5}
              decimals={2}
              onChange={(serviceFactorKs) =>
                onChange({ ...params, serviceFactorKs })
              }
            />
            <SpinRow
              label="Rotação da polia motora (n_{1})"
              unit="rpm"
              value={params.rpm1}
              step={50}
              min={10}
              decimals={0}
              onChange={(rpm1) => onChange({ ...params, rpm1 })}
            />
            <SpinRow
              label="Número de correias em paralelo (N_{b})"
              value={params.numBelts}
              step={1}
              min={1}
              max={12}
              decimals={0}
              onChange={(numBelts) =>
                onChange({ ...params, numBelts: Math.max(1, Math.round(numBelts)) })
              }
            />
          </PreferencesGroup>

          <PreferencesGroup title="Polias e atrito efetivo">
            <SpinRow
              label="Diâmetro primitivo menor (d_{1})"
              unit="mm"
              value={params.d1Mm}
              step={5}
              min={20}
              decimals={1}
              onChange={(d1Mm) => onChange({ ...params, d1Mm })}
            />
            <SpinRow
              label="Diâmetro primitivo maior (d_{2})"
              unit="mm"
              value={params.d2Mm}
              step={10}
              min={20}
              decimals={1}
              onChange={(d2Mm) => onChange({ ...params, d2Mm })}
            />
            <SpinRow
              label="Distância entre centros (C)"
              unit="mm"
              value={params.centerDistMm}
              step={20}
              min={30}
              decimals={1}
              onChange={(centerDistMm) => onChange({ ...params, centerDistMm })}
            />
            <SpinRow
              label="Atrito efetivo no canal (f_{ef})"
              subtitle="f / sen(β/2) — padrão Shigley ≈ 0,5123"
              value={params.fEffective}
              step={0.02}
              min={0.1}
              max={1.2}
              decimals={4}
              onChange={(fEffective) => onChange({ ...params, fEffective })}
            />
          </PreferencesGroup>
        </div>

        <div className="space-y-4 xl:col-span-7">
          <ValidationBanners messages={result.warnings} />

          <AnimationCardShell
            title="Transmissão por Correias em V"
            subtitle={`Seção ${params.section} · ${params.numBelts} ${params.numBelts === 1 ? 'correia' : 'correias'} · i = ${result.valid ? formatNumber(result.ratio, { maxDecimals: 2 }) : '—'}`}
            animState={animState}
            onAnimStateChange={onAnimStateChange}
          >
            <VBeltsAnim
              params={params}
              result={result}
              animState={animState}
            />
          </AnimationCardShell>

          <ResultGroups groups={resultGroups} onOpenStep={onOpenStepByStep} />
        </div>
      </div>

      <ModuleFooter />
    </div>
  );
}
