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
  SwitchRow,
  ValidationBanners,
} from '../../components/AdwControls';
import { formatNumber } from '../../utils/format';
import {
  SPRING_MATERIALS,
  type SpringMaterialId,
} from '../springs/calc';
import {
  calculateExtensionSpring,
  type ExtensionSpringParams,
} from './calc';
import { ExtensionSpringsAnim } from './ExtensionSpringsAnim';

export function ExtensionSpringsModule({
  params,
  onChange,
  onResetExample,
  onOpenStepByStep,
  animState,
  onAnimStateChange,
}: ModuleComponentProps<ExtensionSpringParams>) {
  const result = useMemo(() => calculateExtensionSpring(params), [params]);

  const resultGroups: ResultGroupData[] = useMemo(() => {
    if (!result.valid) return [];
    return [
      {
        id: 'ext-geom',
        title: 'Geometria e rigidez elástica',
        rows: [
          {
            id: 'd-mean',
            label: 'Diâmetro médio (D = C·d)',
            value: formatNumber(result.dMeanMm, { maxDecimals: 2 }),
            unit: 'mm',
          },
          {
            id: 'k-nmm',
            label: "Constante elástica (k) com espiras equiv. N_{a}'",
            value: formatNumber(result.kNmm, { maxDecimals: 3 }),
            unit: 'N/mm',
            step: result.steps.k,
          },
          {
            id: 'fi-preload',
            label: 'Tensão inicial (τ_{i}) e força de pré-tensão (F_{i})',
            value: `${formatNumber(result.tauIniMpa, { maxDecimals: 1 })} MPa · ${formatNumber(result.fiN, { maxDecimals: 1 })} N`,
            step: result.steps.fi,
          },
          {
            id: 'lengths',
            label: 'Comprimento livre (L_{0}) / Deflexão máxima (y_{máx})',
            value: `${formatNumber(result.freeLengthMm, { maxDecimals: 1 })} mm · ${formatNumber(result.yMaxMm, { maxDecimals: 2 })} mm`,
          },
        ],
      },
      {
        id: 'ext-stresses',
        title: 'Tensões e segurança no corpo e nos ganchos',
        rows: [
          {
            id: 'tau-body',
            label: 'Cisalhamento no corpo (τ_{corpo}) / n_{corpo}',
            value: `${formatNumber(result.tauBodyMpa, { maxDecimals: 1 })} MPa · n = ${formatNumber(result.nBody, { maxDecimals: 2 })}`,
            status: result.nBody >= 1.2 ? 'success' : 'warning',
            step: result.steps.bodyStress,
          },
          {
            id: 'sigma-hook-a',
            label: 'Flexão no gancho — Seção A (σ_{A}) / n_{A}',
            value: `${formatNumber(result.sigmaHookAMpa, { maxDecimals: 1 })} MPa · n = ${formatNumber(result.nHookBending, { maxDecimals: 2 })}`,
            status: result.nHookBending >= 1.2 ? 'success' : 'warning',
            step: result.steps.hookStress,
          },
          {
            id: 'tau-hook-b',
            label: 'Torção no gancho — Seção B (τ_{B}) / n_{B}',
            value: `${formatNumber(result.tauHookBMpa, { maxDecimals: 1 })} MPa · n = ${formatNumber(result.nHookTorsion, { maxDecimals: 2 })}`,
            status: result.nHookTorsion >= 1.2 ? 'success' : 'warning',
          },
        ],
      },
    ];
  }, [result]);

  return (
    <div className="space-y-4">
      <ModuleTopActions onResetExample={onResetExample} />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-5">
          <PreferencesGroup title="Material e geometria da mola">
            <SelectRow<SpringMaterialId>
              label="Material do arame"
              value={params.materialId}
              options={Object.values(SPRING_MATERIALS).map((m) => ({
                value: m.id,
                label: m.name,
              }))}
              onChange={(materialId) => onChange({ ...params, materialId })}
            />
            <SpinRow
              label="Diâmetro do arame (d)"
              unit="mm"
              value={params.dMm}
              step={0.25}
              min={0.3}
              decimals={2}
              onChange={(dMm) => onChange({ ...params, dMm })}
            />
            <SpinRow
              label="Índice da mola (C = D/d)"
              value={params.cIndex}
              step={0.5}
              min={3}
              max={18}
              decimals={1}
              onChange={(cIndex) => onChange({ ...params, cIndex })}
            />
            <SpinRow
              label="Espiras ativas no corpo (N_{a})"
              value={params.naCoils}
              step={1}
              min={2}
              max={80}
              decimals={1}
              onChange={(naCoils) => onChange({ ...params, naCoils })}
            />
            <SpinRow
              label="Raio da dobra do gancho (r_{2})"
              unit="mm"
              value={params.hookEndRadiusR2Mm}
              step={0.5}
              min={1}
              decimals={2}
              onChange={(hookEndRadiusR2Mm) =>
                onChange({ ...params, hookEndRadiusR2Mm })
              }
            />
          </PreferencesGroup>

          <PreferencesGroup title="Cargas e tensão inicial de enrolamento">
            <SpinRow
              label="Força mínima de operação (F_{mín})"
              unit="N"
              value={params.fMinN}
              step={5}
              min={0}
              decimals={1}
              onChange={(fMinN) => onChange({ ...params, fMinN })}
            />
            <SpinRow
              label="Força máxima de operação (F_{máx})"
              unit="N"
              value={params.fMaxN}
              step={5}
              min={1}
              decimals={1}
              onChange={(fMaxN) => onChange({ ...params, fMaxN })}
            />
            <SwitchRow
              label="Tensão inicial preferencial automática"
              subtitle="τ_{i} = 231 / exp(0,105·C) MPa (Shigley)"
              checked={params.autoInitialStress}
              onChange={(autoInitialStress) =>
                onChange({ ...params, autoInitialStress })
              }
            />
            {!params.autoInitialStress && (
              <SpinRow
                label="Tensão inicial informada (τ_{i})"
                unit="MPa"
                value={params.customTauIniMpa}
                step={10}
                min={0}
                decimals={1}
                onChange={(customTauIniMpa) =>
                  onChange({ ...params, customTauIniMpa })
                }
              />
            )}
          </PreferencesGroup>
        </div>

        <div className="space-y-4 xl:col-span-7">
          <ValidationBanners messages={result.warnings} />

          <AnimationCardShell
            title="Mola Helicoidal de Tração"
            subtitle={`D = ${result.valid ? formatNumber(result.dMeanMm, { maxDecimals: 1 }) : '—'} mm · N_{a} = ${formatNumber(params.naCoils, { maxDecimals: 1 })}`}
            animState={animState}
            onAnimStateChange={onAnimStateChange}
          >
            <ExtensionSpringsAnim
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
