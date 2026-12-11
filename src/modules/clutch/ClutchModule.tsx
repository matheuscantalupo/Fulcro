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
  calculateClutch,
  type ClutchParams,
  type ClutchTheory,
} from './calc';
import { ClutchAnim } from './ClutchAnim';

export function ClutchModule({
  params,
  onChange,
  onResetExample,
  onOpenStepByStep,
  animState,
  onAnimStateChange,
}: ModuleComponentProps<ClutchParams>) {
  const result = useMemo(() => calculateClutch(params), [params]);

  const resultGroups: ResultGroupData[] = useMemo(() => {
    if (!result.valid) return [];
    return [
      {
        id: 'clutch-geom',
        title: 'Geometria e área de atrito',
        rows: [
          {
            id: 'rm',
            label: 'Raio médio equivalente (r_{m})',
            value: formatNumber(result.rmMm, { maxDecimals: 2 }),
            unit: 'mm',
            step: result.steps.rm,
          },
          {
            id: 'ratio',
            label: 'Razão geométrica (r_{i} / r_{o})',
            value: formatNumber(result.riOverRo, { maxDecimals: 3 }),
            status:
              result.riOverRo >= 0.45 && result.riOverRo <= 0.8
                ? 'success'
                : 'warning',
          },
          {
            id: 'area',
            label: 'Área por face de contato',
            value: formatNumber(result.areaMm2, { maxDecimals: 0 }),
            unit: 'mm²',
          },
        ],
      },
      {
        id: 'clutch-capacity',
        title: 'Capacidade de carga, torque e segurança',
        rows: [
          {
            id: 'force-req',
            label: 'Força axial requerida (F_{req})',
            value: formatNumber(result.forceReqN, { maxDecimals: 1 }),
            unit: 'N',
            step: result.steps.forceReq,
          },
          {
            id: 'force-cap',
            label: 'Força axial máxima admissível (F_{máx})',
            value: formatNumber(result.forceCapN, { maxDecimals: 1 }),
            unit: 'N',
            step: result.steps.forceCap,
          },
          {
            id: 'p-real',
            label: 'Pressão máxima atuante (p_{real})',
            value: formatNumber(result.pRealKpa, { maxDecimals: 1 }),
            unit: 'kPa',
            status: result.pRealKpa <= params.pMaxKpa ? 'success' : 'error',
          },
          {
            id: 'torque-cap',
            label: 'Capacidade de torque (T_{cap})',
            value: formatNumber(result.torqueCapNm, { maxDecimals: 1 }),
            unit: 'N·m',
            step: result.steps.torqueCap,
          },
          {
            id: 'power',
            label: 'Potência transmitida em T_{req} (P)',
            value: formatNumber(result.powerKw, { maxDecimals: 2 }),
            unit: 'kW',
            step: result.steps.power,
          },
          {
            id: 'fs',
            label: 'Fator de segurança de torque (T_{cap} / T_{req})',
            value: formatNumber(result.safetyFactor, { maxDecimals: 2 }),
            status: result.safetyFactor >= 1.25 ? 'success' : result.safetyFactor >= 1 ? 'warning' : 'error',
          },
        ],
      },
    ];
  }, [result, params.pMaxKpa]);

  return (
    <div className="space-y-4">
      <ModuleTopActions onResetExample={onResetExample} />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-5">
          <PreferencesGroup title="Critério e solicitação">
            <SegmentedRow<ClutchTheory>
              label="Hipótese de cálculo"
              value={params.theory}
              options={[
                { value: 'uniform_wear', label: 'Desgaste uniforme' },
                { value: 'uniform_pressure', label: 'Pressão uniforme' },
              ]}
              onChange={(theory) => onChange({ ...params, theory })}
            />
            <SpinRow
              label="Torque requerido (T_{req})"
              unit="N·m"
              value={params.torqueReqNm}
              step={10}
              min={1}
              decimals={1}
              onChange={(torqueReqNm) => onChange({ ...params, torqueReqNm })}
            />
            <SpinRow
              label="Rotação (n)"
              unit="rpm"
              value={params.rpm}
              step={100}
              min={0}
              decimals={0}
              onChange={(rpm) => onChange({ ...params, rpm })}
            />
          </PreferencesGroup>

          <PreferencesGroup title="Geometria e revestimento">
            <SpinRow
              label="Raio interno (r_{i})"
              unit="mm"
              value={params.riMm}
              step={2.5}
              min={5}
              decimals={1}
              onChange={(riMm) => onChange({ ...params, riMm })}
            />
            <SpinRow
              label="Raio externo (r_{o})"
              unit="mm"
              value={params.roMm}
              step={2.5}
              min={10}
              decimals={1}
              onChange={(roMm) => onChange({ ...params, roMm })}
            />
            <SpinRow
              label="Faces de atrito em contato (N)"
              subtitle="1 = monodisco simples; 2 = monodisco dupla face"
              value={params.facesN}
              step={1}
              min={1}
              max={16}
              decimals={0}
              onChange={(facesN) =>
                onChange({ ...params, facesN: Math.max(1, Math.round(facesN)) })
              }
            />
            <SpinRow
              label="Coeficiente de atrito (μ)"
              value={params.mu}
              step={0.02}
              min={0.05}
              max={0.8}
              decimals={2}
              onChange={(mu) => onChange({ ...params, mu })}
            />
            <SpinRow
              label="Pressão máxima admissível (p_{máx})"
              unit="kPa"
              value={params.pMaxKpa}
              step={25}
              min={10}
              decimals={0}
              onChange={(pMaxKpa) => onChange({ ...params, pMaxKpa })}
            />
          </PreferencesGroup>
        </div>

        <div className="space-y-4 xl:col-span-7">
          <ValidationBanners messages={result.warnings} />

          <AnimationCardShell
            title="Embreagem de Disco em Operação"
            subtitle={`r_{i} = ${formatNumber(params.riMm, { maxDecimals: 1 })} mm · r_{o} = ${formatNumber(params.roMm, { maxDecimals: 1 })} mm · N = ${params.facesN}`}
            animState={animState}
            onAnimStateChange={onAnimStateChange}
          >
            <ClutchAnim params={params} result={result} animState={animState} />
          </AnimationCardShell>

          <ResultGroups groups={resultGroups} onOpenStep={onOpenStepByStep} />
        </div>
      </div>

      <ModuleFooter />
    </div>
  );
}
