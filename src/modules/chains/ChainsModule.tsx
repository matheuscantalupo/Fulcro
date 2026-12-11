import { useMemo } from 'react';
import type { ModuleComponentProps, ResultGroupData } from '../types';
import {
  AnimationCardShell,
  ModuleFooter,
  ModuleTopActions,
  PreferencesGroup,
  ResultGroups,
  SegmentedRow,
  SelectRow,
  SpinRow,
  ValidationBanners,
} from '../../components/AdwControls';
import { formatNumber } from '../../utils/format';
import {
  ANSI_CHAIN_PITCHES,
  calculateChain,
  type AnsiChainNumber,
  type ChainParams,
} from './calc';
import { ChainsAnim } from './ChainsAnim';

export function ChainsModule({
  params,
  onChange,
  onResetExample,
  onOpenStepByStep,
  animState,
  onAnimStateChange,
}: ModuleComponentProps<ChainParams>) {
  const result = useMemo(() => calculateChain(params), [params]);

  const resultGroups: ResultGroupData[] = useMemo(() => {
    if (!result.valid) return [];
    return [
      {
        id: 'chains-geo',
        title: 'Geometria e comprimento da corrente',
        rows: [
          {
            id: 'd1-d2',
            label: 'Diâmetros primitivos (D_{1} / D_{2})',
            value: `${formatNumber(result.d1Mm, { maxDecimals: 2 })} / ${formatNumber(result.d2Mm, { maxDecimals: 2 })}`,
            unit: 'mm',
            step: result.steps.diameters,
          },
          {
            id: 'ratio',
            label: 'Relação de transmissão (i) e rotação n_{2}',
            value: `${formatNumber(result.ratioI, { maxDecimals: 3 })} : 1 (${formatNumber(result.n2Rpm, { maxDecimals: 1 })} rpm)`,
          },
          {
            id: 'l-pitches',
            label: 'Comprimento da corrente (L adotado)',
            value: formatNumber(result.lAdoptedPitches, { maxDecimals: 0 }),
            unit: `passos (calc. ${formatNumber(result.lCalcPitches, { maxDecimals: 2 })})`,
            step: result.steps.length,
          },
          {
            id: 'c-adj',
            label: 'Distância entre centros ajustada (C_{aj})',
            value: formatNumber(result.cAdjustedMm, { maxDecimals: 2 }),
            unit: 'mm',
            step: result.steps.cAdj,
          },
          {
            id: 'vel',
            label: 'Velocidade linear da corrente (v)',
            value: formatNumber(result.vMs, { maxDecimals: 3 }),
            unit: 'm/s',
            status: result.vMs > 7 ? 'warning' : 'default',
            step: result.steps.velocity,
          },
        ],
      },
      {
        id: 'chains-power',
        title: 'Capacidade de transmissão (fadiga das placas)',
        rows: [
          {
            id: 'pd',
            label: 'Potência de projeto (P_{d} = P · K_{s})',
            value: formatNumber(result.pdKw, { maxDecimals: 3 }),
            unit: 'kW',
            step: result.steps.power,
          },
          {
            id: 'h1',
            label: 'Potência nominal 1 carreira (H_{1})',
            value: formatNumber(result.h1Kw, { maxDecimals: 3 }),
            unit: `kW (${formatNumber(result.h1Hp, { maxDecimals: 2 })} hp)`,
            step: result.steps.power,
          },
          {
            id: 'h-total',
            label: `Potência admissível (${params.strands} carreira${params.strands > 1 ? 's' : ''}, ×${formatNumber(result.strandMult, { maxDecimals: 1 })})`,
            value: formatNumber(result.hTotalKw, { maxDecimals: 3 }),
            unit: 'kW',
            status: result.approved ? 'success' : 'warning',
            step: result.steps.power,
          },
          {
            id: 'status-check',
            label: 'Verificação H ≥ P_{d}',
            value: result.approved
              ? 'Aprovada (H ≥ P_{d})'
              : 'Insuficiente (H < P_{d})',
            status: result.approved ? 'success' : 'warning',
          },
        ],
      },
    ];
  }, [result, params.strands]);

  return (
    <div className="space-y-4">
      <ModuleTopActions onResetExample={onResetExample} />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-5">
          <PreferencesGroup title="Corrente e rodas dentadas">
            <SelectRow
              label="Passo da corrente (ANSI)"
              value={params.ansi}
              options={ANSI_CHAIN_PITCHES.map((item) => ({
                value: item.ansi,
                label: item.label,
              }))}
              onChange={(ansi: AnsiChainNumber) =>
                onChange({ ...params, ansi })
              }
            />
            <SpinRow
              label="Dentes da roda motora (z_{1})"
              subtitle="Recomendado: z_{1} ≥ 17"
              value={params.z1}
              step={1}
              min={6}
              max={150}
              decimals={0}
              onChange={(z1) =>
                onChange({ ...params, z1: Math.round(z1) })
              }
            />
            <SpinRow
              label="Dentes da roda movida (z_{2})"
              subtitle="Recomendado: z_{2} ≤ 120"
              value={params.z2}
              step={1}
              min={6}
              max={200}
              decimals={0}
              onChange={(z2) =>
                onChange({ ...params, z2: Math.round(z2) })
              }
            />
            <SpinRow
              label="Distância entre centros (C)"
              unit="mm"
              value={params.centerDistMm}
              step={10}
              min={30}
              decimals={1}
              onChange={(centerDistMm) =>
                onChange({ ...params, centerDistMm })
              }
            />
            <SegmentedRow
              label="Número de carreiras"
              value={String(params.strands)}
              options={[
                { value: '1', label: '1' },
                { value: '2', label: '2' },
                { value: '3', label: '3' },
                { value: '4', label: '4' },
              ]}
              onChange={(val) =>
                onChange({
                  ...params,
                  strands: Number(val) as 1 | 2 | 3 | 4,
                })
              }
            />
          </PreferencesGroup>

          <PreferencesGroup title="Solicitação e serviço">
            <SpinRow
              label="Potência nominal (P)"
              unit="kW"
              value={params.powerKw}
              step={0.5}
              min={0.05}
              decimals={2}
              onChange={(powerKw) => onChange({ ...params, powerKw })}
            />
            <SpinRow
              label="Rotação da roda motora (n_{1})"
              unit="rpm"
              value={params.n1Rpm}
              step={50}
              min={1}
              decimals={0}
              onChange={(n1Rpm) => onChange({ ...params, n1Rpm })}
            />
            <SelectRow
              label="Fator de serviço (K_{s})"
              value={String(params.serviceFactorKs)}
              options={[
                { value: '1', label: '1,0 — Carga uniforme' },
                { value: '1.2', label: '1,2 — Choques moderados' },
                { value: '1.4', label: '1,4 — Choques fortes' },
              ]}
              onChange={(val) =>
                onChange({ ...params, serviceFactorKs: Number(val) })
              }
            />
          </PreferencesGroup>
        </div>

        <div className="space-y-4 xl:col-span-7">
          <ValidationBanners messages={result.warnings} />

          <AnimationCardShell
            title="Transmissão por Corrente de Rolos"
            subtitle={`ANSI ${params.ansi} (p = ${formatNumber(result.pitchMm, { maxDecimals: 3 })} mm) · ${result.valid ? `${result.lAdoptedPitches} passos` : '—'}`}
            animState={animState}
            onAnimStateChange={onAnimStateChange}
          >
            <ChainsAnim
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
