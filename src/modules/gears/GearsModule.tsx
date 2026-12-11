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
  calculateGears,
  GEAR_MATERIALS,
  type GearMaterialId,
  type GearParams,
  type PressureAngleDeg,
} from './calc';
import { GearsAnim } from './GearsAnim';

export function GearsModule({
  params,
  onChange,
  onResetExample,
  onOpenStepByStep,
  animState,
  onAnimStateChange,
}: ModuleComponentProps<GearParams>) {
  const result = useMemo(() => calculateGears(params), [params]);

  const resultGroups: ResultGroupData[] = useMemo(() => {
    if (!result.valid) return [];
    return [
      {
        id: 'gears-geometry',
        title: 'Geometria do par engrenado',
        rows: [
          {
            id: 'd1-d2',
            label: 'Diâmetros primitivos (d_{1} / d_{2})',
            value: `${formatNumber(result.d1Mm, { maxDecimals: 2 })} / ${formatNumber(result.d2Mm, { maxDecimals: 2 })}`,
            unit: 'mm',
            step: result.steps.d1,
          },
          {
            id: 'da1-da2',
            label: 'Diâmetros externos / cabeça (d_{a1} / d_{a2})',
            value: `${formatNumber(result.da1Mm, { maxDecimals: 2 })} / ${formatNumber(result.da2Mm, { maxDecimals: 2 })}`,
            unit: 'mm',
          },
          {
            id: 'df1-df2',
            label: 'Diâmetros de raiz / pé (d_{f1} / d_{f2})',
            value: `${formatNumber(result.df1Mm, { maxDecimals: 2 })} / ${formatNumber(result.df2Mm, { maxDecimals: 2 })}`,
            unit: 'mm',
          },
          {
            id: 'db1-db2',
            label: 'Diâmetros de base (d_{b1} / d_{b2})',
            value: `${formatNumber(result.db1Mm, { maxDecimals: 2 })} / ${formatNumber(result.db2Mm, { maxDecimals: 2 })}`,
            unit: 'mm',
          },
          {
            id: 'pitch',
            label: 'Passo circular (p = π·m)',
            value: formatNumber(result.pitchMm, { maxDecimals: 3 }),
            unit: 'mm',
          },
          {
            id: 'center-dist',
            label: 'Distância entre centros (a)',
            value: formatNumber(result.centerDistMm, { maxDecimals: 2 }),
            unit: 'mm',
            step: result.steps.a,
          },
          {
            id: 'ratio',
            label: 'Relação de transmissão (i) e rotação n_{2}',
            value: `${formatNumber(result.ratioI, { maxDecimals: 3 })} : 1  (${formatNumber(result.n2Rpm, { maxDecimals: 1 })} rpm)`,
          },
          {
            id: 'contact-ratio',
            label: 'Razão de contato (m_{p})',
            value: formatNumber(result.contactRatio, { maxDecimals: 3 }),
            status: result.contactRatio >= 1.2 ? 'success' : 'warning',
            step: result.steps.contactRatio,
          },
        ],
      },
      {
        id: 'gears-forces-lewis',
        title: 'Esforços e flexão de Lewis',
        rows: [
          {
            id: 'torque',
            label: 'Torque no pinhão (T)',
            value: formatNumber(result.torqueNm, { maxDecimals: 3 }),
            unit: 'N·m',
            step: result.steps.torque,
          },
          {
            id: 'wt',
            label: 'Força tangencial (W_{t})',
            value: formatNumber(result.wtN, { maxDecimals: 2 }),
            unit: 'N',
            step: result.steps.wt,
          },
          {
            id: 'wr',
            label: 'Força radial (W_{r})',
            value: formatNumber(result.wrN, { maxDecimals: 2 }),
            unit: 'N',
            step: result.steps.wt,
          },
          {
            id: 'kv',
            label: 'Velocidade tangencial (v) / Fator dinâmico (K_{v})',
            value: `${formatNumber(result.vMs, { maxDecimals: 2 })} m/s · K_{v} = ${formatNumber(result.kv, { maxDecimals: 3 })}`,
          },
          {
            id: 'lewis-y',
            label: 'Fatores de forma de Lewis (Y_{1} / Y_{2})',
            value: `${formatNumber(result.y1, { maxDecimals: 4 })} / ${formatNumber(result.y2, { maxDecimals: 4 })}`,
          },
          {
            id: 'sigma',
            label: 'Tensão de flexão no pinhão (σ_{1})',
            value: formatNumber(result.sigma1Mpa, { maxDecimals: 2 }),
            unit: 'MPa',
            step: result.steps.sigma,
          },
          {
            id: 'n-safety',
            label: 'Coeficiente de segurança à flexão (n = S_{y}/σ)',
            value: formatNumber(result.nSafety, { maxDecimals: 2 }),
            status: result.nSafety >= 1.5 ? 'success' : 'warning',
            step: result.steps.sigma,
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
          <PreferencesGroup title="Geometria do dentado">
            <SpinRow
              label="Módulo normalizado (m)"
              unit="mm"
              value={params.moduleMm}
              step={0.5}
              min={0.5}
              decimals={2}
              onChange={(moduleMm) => onChange({ ...params, moduleMm })}
            />
            <SpinRow
              label="Dentes do pinhão (z_{1})"
              value={params.z1}
              step={1}
              min={6}
              max={200}
              decimals={0}
              onChange={(z1) =>
                onChange({ ...params, z1: Math.round(z1) })
              }
            />
            <SpinRow
              label="Dentes da coroa (z_{2})"
              value={params.z2}
              step={1}
              min={6}
              max={300}
              decimals={0}
              onChange={(z2) =>
                onChange({ ...params, z2: Math.round(z2) })
              }
            />
            <SegmentedRow
              label="Ângulo de pressão (φ)"
              value={String(params.phiDeg)}
              options={[
                { value: '14.5', label: '14,5°' },
                { value: '20', label: '20°' },
                { value: '25', label: '25°' },
              ]}
              onChange={(val) =>
                onChange({
                  ...params,
                  phiDeg: Number(val) as PressureAngleDeg,
                })
              }
            />
            <SpinRow
              label="Largura da face (F)"
              unit="mm"
              value={params.faceWidthMm}
              step={2}
              min={1}
              decimals={1}
              onChange={(faceWidthMm) => onChange({ ...params, faceWidthMm })}
            />
          </PreferencesGroup>

          <PreferencesGroup title="Operação e material">
            <SpinRow
              label="Potência transmitida (P)"
              unit="kW"
              value={params.powerKw}
              step={0.5}
              min={0.05}
              decimals={2}
              onChange={(powerKw) => onChange({ ...params, powerKw })}
            />
            <SpinRow
              label="Rotação do pinhão (n_{1})"
              unit="rpm"
              value={params.n1Rpm}
              step={50}
              min={1}
              decimals={0}
              onChange={(n1Rpm) => onChange({ ...params, n1Rpm })}
            />
            <SelectRow
              label="Material"
              value={params.materialId}
              options={GEAR_MATERIALS.map((m) => ({
                value: m.id,
                label:
                  m.id === 'personalizado'
                    ? m.name
                    : `${m.name} (Sy ${m.syMpa} MPa)`,
              }))}
              onChange={(materialId: GearMaterialId) =>
                onChange({ ...params, materialId })
              }
            />
            {params.materialId === 'personalizado' && (
              <>
                <SpinRow
                  label="Resistência última (S_{ut})"
                  unit="MPa"
                  value={params.customSutMpa}
                  step={10}
                  min={50}
                  decimals={0}
                  onChange={(customSutMpa) =>
                    onChange({ ...params, customSutMpa })
                  }
                />
                <SpinRow
                  label="Limite de escoamento (S_{y})"
                  unit="MPa"
                  value={params.customSyMpa}
                  step={10}
                  min={50}
                  decimals={0}
                  onChange={(customSyMpa) =>
                    onChange({ ...params, customSyMpa })
                  }
                />
              </>
            )}
          </PreferencesGroup>
        </div>

        <div className="space-y-4 xl:col-span-7">
          <ValidationBanners messages={result.warnings} />

          <AnimationCardShell
            title="Engrenamento Evolvente em Escala"
            subtitle={`m = ${formatNumber(params.moduleMm, { maxDecimals: 2 })} mm · φ = ${formatNumber(params.phiDeg, { maxDecimals: 1 })}° · a = ${result.valid ? formatNumber(result.centerDistMm, { maxDecimals: 1 }) : '—'} mm`}
            animState={animState}
            onAnimStateChange={onAnimStateChange}
          >
            <GearsAnim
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
