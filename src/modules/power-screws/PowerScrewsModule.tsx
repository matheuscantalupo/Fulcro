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
  calculatePowerScrew,
  type PowerScrewParams,
  type ScrewThreadType,
} from './calc';
import { PowerScrewsAnim } from './PowerScrewsAnim';

export function PowerScrewsModule({
  params,
  onChange,
  onResetExample,
  onOpenStepByStep,
  animState,
  onAnimStateChange,
}: ModuleComponentProps<PowerScrewParams>) {
  const result = useMemo(() => calculatePowerScrew(params), [params]);

  const resultGroups: ResultGroupData[] = useMemo(() => {
    if (!result.valid) return [];
    return [
      {
        id: 'screw-geom',
        title: 'Geometria da rosca',
        rows: [
          {
            id: 'dm-dr',
            label: 'Diâmetro médio (d_{m}) / raiz (d_{r})',
            value: `${formatNumber(result.dmMm, { maxDecimals: 2 })} / ${formatNumber(result.drMm, { maxDecimals: 2 })}`,
            unit: 'mm',
            step: result.steps.geom,
          },
          {
            id: 'lead',
            label: 'Avanço por volta (l) e ângulo de hélice (λ)',
            value: `${formatNumber(result.leadMm, { maxDecimals: 1 })} mm · ${formatNumber(result.helixAngleDeg, { maxDecimals: 2 })}°`,
            step: result.steps.geom,
          },
        ],
      },
      {
        id: 'screw-torques',
        title: 'Torques, autotravamento e rendimento',
        rows: [
          {
            id: 'tr',
            label: 'Torque para levantar a carga (T_{R})',
            value: formatNumber(result.trNm, { maxDecimals: 2 }),
            unit: 'N·m',
            step: result.steps.tr,
          },
          {
            id: 'tl',
            label: 'Torque para abaixar a carga (T_{L})',
            value: formatNumber(result.tlNm, { maxDecimals: 2 }),
            unit: 'N·m',
            step: result.steps.tl,
          },
          {
            id: 'tc',
            label: 'Parcela do atrito no colar (T_{c})',
            value: formatNumber(result.collarTorqueNm, { maxDecimals: 2 }),
            unit: 'N·m',
          },
          {
            id: 'self-lock',
            label: 'Autotravamento',
            value: result.selfLocking ? 'Sim (seguro contra retrocesso)' : 'Não (retrocedente)',
            status: result.selfLocking ? 'success' : 'warning',
          },
          {
            id: 'eff',
            label: 'Eficiência mecânica (e) / Potência',
            value: `${formatNumber(result.efficiencyPct, { maxDecimals: 1 })}% · ${formatNumber(result.powerW, { maxDecimals: 1 })} W`,
            step: result.steps.eff,
          },
        ],
      },
      {
        id: 'screw-stresses',
        title: 'Tensões no fuso e nos filetes',
        rows: [
          {
            id: 'axial-torsion',
            label: 'Compressão axial (σ) / Torção (τ)',
            value: `${formatNumber(result.sigmaAxialMpa, { maxDecimals: 2 })} / ${formatNumber(result.tauTorsionMpa, { maxDecimals: 2 })}`,
            unit: 'MPa',
          },
          {
            id: 'bearing',
            label: 'Tensão de esmagamento nos filetes (σ_{esm})',
            value: formatNumber(result.bearingStressMpa, { maxDecimals: 2 }),
            unit: 'MPa',
          },
          {
            id: 'vm',
            label: "Tensão equivalente de von Mises (σ')",
            value: formatNumber(result.vonMisesMpa, { maxDecimals: 2 }),
            unit: 'MPa',
            step: result.steps.vm,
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
          <PreferencesGroup title="Perfil e geometria da rosca">
            <SegmentedRow<ScrewThreadType>
              label="Perfil do filete"
              value={params.threadType}
              options={[
                { value: 'square', label: 'Quadrada (0°)' },
                { value: 'acme', label: 'Acme (29°)' },
                { value: 'trapezoidal', label: 'Trapezoidal (30°)' },
              ]}
              onChange={(threadType) => onChange({ ...params, threadType })}
            />
            <SpinRow
              label="Diâmetro nominal externo (d)"
              unit="mm"
              value={params.dNominalMm}
              step={2}
              min={6}
              decimals={1}
              onChange={(dNominalMm) => onChange({ ...params, dNominalMm })}
            />
            <SpinRow
              label="Passo da rosca (p)"
              unit="mm"
              value={params.pitchMm}
              step={0.5}
              min={1}
              decimals={2}
              onChange={(pitchMm) => onChange({ ...params, pitchMm })}
            />
            <SpinRow
              label="Número de entradas (n_{e})"
              subtitle="1 = rosca simples · 2 = dupla · 3 = tripla"
              value={params.starts}
              step={1}
              min={1}
              max={6}
              decimals={0}
              onChange={(starts) =>
                onChange({ ...params, starts: Math.max(1, Math.round(starts)) })
              }
            />
            <SpinRow
              label="Fios engajados na porca (n_{t})"
              value={params.engagedThreads}
              step={1}
              min={1}
              max={30}
              decimals={0}
              onChange={(engagedThreads) =>
                onChange({
                  ...params,
                  engagedThreads: Math.max(1, Math.round(engagedThreads)),
                })
              }
            />
          </PreferencesGroup>

          <PreferencesGroup title="Carga, colarinho e atrito">
            <SpinRow
              label="Carga axial elevada (F)"
              unit="kN"
              value={params.loadKn}
              step={0.5}
              min={0.1}
              decimals={2}
              onChange={(loadKn) => onChange({ ...params, loadKn })}
            />
            <SpinRow
              label="Coeficiente de atrito da rosca (f)"
              value={params.threadFriction}
              step={0.01}
              min={0}
              max={0.5}
              decimals={3}
              onChange={(threadFriction) =>
                onChange({ ...params, threadFriction })
              }
            />
            <SpinRow
              label="Diâmetro médio do colar (d_{c})"
              unit="mm"
              value={params.collarDiamMm}
              step={2}
              min={0}
              decimals={1}
              onChange={(collarDiamMm) => onChange({ ...params, collarDiamMm })}
            />
            <SpinRow
              label="Atrito no colar de escora (f_{c})"
              value={params.collarFriction}
              step={0.01}
              min={0}
              max={0.5}
              decimals={3}
              onChange={(collarFriction) =>
                onChange({ ...params, collarFriction })
              }
            />
            <SpinRow
              label="Rotação de acionamento (n)"
              unit="rpm"
              value={params.rpm}
              step={10}
              min={0}
              decimals={0}
              onChange={(rpm) => onChange({ ...params, rpm })}
            />
          </PreferencesGroup>
        </div>

        <div className="space-y-4 xl:col-span-7">
          <ValidationBanners messages={result.warnings} />

          <AnimationCardShell
            title="Fuso de Potência e Porca Carregada"
            subtitle={`Rosca ${params.threadType === 'square' ? 'Quadrada' : params.threadType === 'acme' ? 'Acme' : 'Trapezoidal'} · ${params.starts} ${params.starts === 1 ? 'entrada' : 'entradas'}`}
            animState={animState}
            onAnimStateChange={onAnimStateChange}
          >
            <PowerScrewsAnim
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
