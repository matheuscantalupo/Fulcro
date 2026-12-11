import { useMemo } from 'react';
import type { ModuleComponentProps, ResultGroupData } from '../types';
import {
  AnimationCardShell,
  ModuleFooter,
  ModuleTopActions,
  PreferencesGroup,
  ResultGroups,
  SegmentedRow,
  SpinRow,
  ValidationBanners,
} from '../../components/AdwControls';
import { formatNumber } from '../../utils/format';
import {
  calculateBearings,
  type BearingsParams,
  type BearingType,
} from './calc';
import { BearingsAnim } from './BearingsAnim';

export function BearingsModule({
  params,
  onChange,
  onResetExample,
  onOpenStepByStep,
  animState,
  onAnimStateChange,
}: ModuleComponentProps<BearingsParams>) {
  const result = useMemo(() => calculateBearings(params), [params]);

  const resultGroups: ResultGroupData[] = useMemo(() => {
    if (!result.valid) return [];
    return [
      {
        id: 'bearings-loads',
        title: 'Carga equivalente e vida nominal',
        rows: [
          {
            id: 'p-equiv',
            label: 'Carga radial equivalente (P)',
            value: formatNumber(result.pEquivKn, { maxDecimals: 3 }),
            unit: 'kN',
            step: result.steps.pEquiv,
          },
          {
            id: 'l10-rev',
            label: 'Vida nominal L_{10} (90% confiabilidade)',
            value: formatNumber(result.l10RevM, { maxDecimals: 2 }),
            unit: '×10^{6} rev',
            step: result.steps.l10,
          },
          {
            id: 'l10-h',
            label: 'Vida nominal em horas (L_{10h})',
            value: formatNumber(result.l10Hours, { maxDecimals: 0 }),
            unit: 'h',
            step: result.steps.l10,
          },
        ],
      },
      {
        id: 'bearings-reliability',
        title: 'Confiabilidade Weibull e seleção',
        rows: [
          {
            id: 'a1',
            label: `Fator de confiabilidade a_{1} (R = ${formatNumber(params.reliabilityPct, { maxDecimals: 1 })}%)`,
            value: formatNumber(result.a1Reliability, { maxDecimals: 3 }),
            step: result.steps.a1,
          },
          {
            id: 'lna',
            label: 'Vida ajustada à confiabilidade (L_{na})',
            value: formatNumber(result.lnaHours, { maxDecimals: 0 }),
            unit: 'h',
            status: result.lnaHours >= params.desiredHours ? 'success' : 'warning',
            step: result.steps.a1,
          },
          {
            id: 'c-req',
            label: 'Capacidade dinâmica requerida (C_{req})',
            value: formatNumber(result.cReqKn, { maxDecimals: 2 }),
            unit: 'kN',
            step: result.steps.cReq,
          },
          {
            id: 'c-ratio',
            label: 'Reserva de capacidade (C_{cat} / C_{req})',
            value: formatNumber(result.capacityRatio, { maxDecimals: 2 }),
            status: result.capacityRatio >= 1 ? 'success' : 'error',
          },
        ],
      },
    ];
  }, [result, params.desiredHours, params.reliabilityPct]);

  return (
    <div className="space-y-4">
      <ModuleTopActions onResetExample={onResetExample} />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-5">
          <PreferencesGroup title="Tipo e capacidade de catálogo">
            <SegmentedRow<BearingType>
              label="Elemento rolante"
              value={params.bearingType}
              options={[
                { value: 'ball', label: 'Esferas (p = 3)' },
                { value: 'roller', label: 'Rolos (p = 10/3)' },
              ]}
              onChange={(bearingType) => onChange({ ...params, bearingType })}
            />
            <SpinRow
              label="Capacidade dinâmica básica (C)"
              unit="kN"
              value={params.cCatalogKn}
              step={1}
              min={0.5}
              decimals={2}
              onChange={(cCatalogKn) => onChange({ ...params, cCatalogKn })}
            />
            <SpinRow
              label="Rotação do eixo (n)"
              unit="rpm"
              value={params.rpm}
              step={50}
              min={1}
              decimals={0}
              onChange={(rpm) => onChange({ ...params, rpm })}
            />
            <SpinRow
              label="Vida desejada (L_{d})"
              unit="h"
              value={params.desiredHours}
              step={1000}
              min={100}
              decimals={0}
              onChange={(desiredHours) => onChange({ ...params, desiredHours })}
            />
            <SpinRow
              label="Confiabilidade (R)"
              unit="%"
              value={params.reliabilityPct}
              step={1}
              min={50}
              max={99.9}
              decimals={1}
              onChange={(reliabilityPct) =>
                onChange({ ...params, reliabilityPct })
              }
            />
          </PreferencesGroup>

          <PreferencesGroup title="Carregamentos e fatores ISO/ABMA">
            <SpinRow
              label="Carga radial (F_{r})"
              unit="kN"
              value={params.frKn}
              step={0.5}
              min={0}
              decimals={2}
              onChange={(frKn) => onChange({ ...params, frKn })}
            />
            <SpinRow
              label="Carga axial (F_{a})"
              unit="kN"
              value={params.faKn}
              step={0.2}
              min={0}
              decimals={2}
              onChange={(faKn) => onChange({ ...params, faKn })}
            />
            <SpinRow
              label="Fator de rotação (V)"
              subtitle="1,0 anel interno gira · 1,2 anel externo gira"
              value={params.rotationFactorV}
              step={0.1}
              min={0.5}
              max={1.5}
              decimals={2}
              onChange={(rotationFactorV) =>
                onChange({ ...params, rotationFactorV })
              }
            />
            <SpinRow
              label="Fator radial (X)"
              value={params.factorX}
              step={0.02}
              min={0}
              max={2}
              decimals={2}
              onChange={(factorX) => onChange({ ...params, factorX })}
            />
            <SpinRow
              label="Fator axial (Y)"
              value={params.factorY}
              step={0.05}
              min={0}
              max={5}
              decimals={2}
              onChange={(factorY) => onChange({ ...params, factorY })}
            />
            <SpinRow
              label="Fator de aplicação (K_{a})"
              value={params.appFactorKa}
              step={0.1}
              min={1}
              max={3}
              decimals={2}
              onChange={(appFactorKa) => onChange({ ...params, appFactorKa })}
            />
          </PreferencesGroup>
        </div>

        <div className="space-y-4 xl:col-span-7">
          <ValidationBanners messages={result.warnings} />

          <AnimationCardShell
            title="Rolamento e Zona Carregada"
            subtitle={`${params.bearingType === 'ball' ? 'Esferas (p = 3)' : 'Rolos (p = 10/3)'} · ${formatNumber(params.rpm, { maxDecimals: 0 })} rpm`}
            animState={animState}
            onAnimStateChange={onAnimStateChange}
          >
            <BearingsAnim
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
