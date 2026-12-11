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
  SPRING_MATERIALS,
  type SpringMaterialId,
} from '../springs/calc';
import {
  calculateTorsionSpring,
  type TorsionSpringParams,
} from './calc';
import { TorsionSpringsAnim } from './TorsionSpringsAnim';

export function TorsionSpringsModule({
  params,
  onChange,
  onResetExample,
  onOpenStepByStep,
  animState,
  onAnimStateChange,
}: ModuleComponentProps<TorsionSpringParams>) {
  const result = useMemo(() => calculateTorsionSpring(params), [params]);

  const resultGroups: ResultGroupData[] = useMemo(() => {
    if (!result.valid) return [];
    return [
      {
        id: 'torsion-geom',
        title: 'Rigidez angular e deflexão',
        rows: [
          {
            id: 'na-total',
            label: 'Espiras equivalentes braços (N_{e}) / total (N_{a})',
            value: `${formatNumber(result.neArms, { maxDecimals: 2 })} / ${formatNumber(result.naTotal, { maxDecimals: 2 })}`,
            unit: 'espiras',
            step: result.steps.na,
          },
          {
            id: 'k-theta',
            label: "Rigidez angular (k') / Deflexão máxima (θ)",
            value: `${formatNumber(result.kNmmPerTurn, { maxDecimals: 1 })} N·mm/volta · ${formatNumber(result.thetaMaxDeg, { maxDecimals: 1 })}°`,
            step: result.steps.kAndTheta,
          },
        ],
      },
      {
        id: 'torsion-stress',
        title: 'Flexão no arame e folga no mandril',
        rows: [
          {
            id: 'sigma-max',
            label: 'Tensão de flexão na fibra interna (σ)',
            value: formatNumber(result.sigmaMaxMpa, { maxDecimals: 1 }),
            unit: 'MPa',
            step: result.steps.stress,
          },
          {
            id: 'sy-bending',
            label: 'Resistência admissível à flexão (S_{y})',
            value: formatNumber(result.syBendingMpa, { maxDecimals: 1 }),
            unit: 'MPa',
          },
          {
            id: 'n-safety',
            label: 'Coeficiente de segurança à flexão (n)',
            value: formatNumber(result.nSafety, { maxDecimals: 2 }),
            status: result.nSafety >= 1.2 ? 'success' : result.nSafety >= 1 ? 'warning' : 'error',
            step: result.steps.stress,
          },
          {
            id: 'mandrel-di',
            label: "Diâmetro interno sob carga (D_{i}') / Folga mandril",
            value: `${formatNumber(result.innerDiamLoadedMm, { maxDecimals: 2 })} / ${formatNumber(result.mandrelClearanceMm, { maxDecimals: 2 })}`,
            unit: 'mm',
            status: result.mandrelClearanceMm > 0.2 ? 'success' : result.mandrelClearanceMm > 0 ? 'warning' : 'error',
            step: result.steps.mandrel,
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
          <PreferencesGroup title="Material e geometria">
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
              max={20}
              decimals={1}
              onChange={(cIndex) => onChange({ ...params, cIndex })}
            />
            <SpinRow
              label="Espiras do corpo (N_{b})"
              value={params.nbBodyCoils}
              step={0.5}
              min={1}
              max={60}
              decimals={1}
              onChange={(nbBodyCoils) => onChange({ ...params, nbBodyCoils })}
            />
            <SpinRow
              label="Comprimento do braço móvel (l_{1})"
              unit="mm"
              value={params.arm1Mm}
              step={2}
              min={0}
              decimals={1}
              onChange={(arm1Mm) => onChange({ ...params, arm1Mm })}
            />
            <SpinRow
              label="Comprimento do braço fixo (l_{2})"
              unit="mm"
              value={params.arm2Mm}
              step={2}
              min={0}
              decimals={1}
              onChange={(arm2Mm) => onChange({ ...params, arm2Mm })}
            />
            <SpinRow
              label="Diâmetro do mandril (D_{m})"
              unit="mm"
              value={params.mandrelDiamMm}
              step={0.5}
              min={0}
              decimals={1}
              onChange={(mandrelDiamMm) => onChange({ ...params, mandrelDiamMm })}
            />
          </PreferencesGroup>

          <PreferencesGroup title="Momentos fletores aplicados">
            <SpinRow
              label="Torque mínimo de pré-carga (M_{mín})"
              unit="N·mm"
              value={params.torqueMinNmm}
              step={25}
              min={0}
              decimals={0}
              onChange={(torqueMinNmm) => onChange({ ...params, torqueMinNmm })}
            />
            <SpinRow
              label="Torque máximo de trabalho (M_{máx})"
              unit="N·mm"
              value={params.torqueMaxNmm}
              step={50}
              min={1}
              decimals={0}
              onChange={(torqueMaxNmm) => onChange({ ...params, torqueMaxNmm })}
            />
          </PreferencesGroup>
        </div>

        <div className="space-y-4 xl:col-span-7">
          <ValidationBanners messages={result.warnings} />

          <AnimationCardShell
            title="Mola Helicoidal de Torção"
            subtitle={`D = ${result.valid ? formatNumber(result.dMeanMm, { maxDecimals: 1 }) : '—'} mm · N_{b} = ${formatNumber(params.nbBodyCoils, { maxDecimals: 1 })}`}
            animState={animState}
            onAnimStateChange={onAnimStateChange}
          >
            <TorsionSpringsAnim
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
