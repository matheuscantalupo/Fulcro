import { useMemo } from 'react';
import type { ModuleComponentProps, ResultGroupData } from '../types';
import {
  AnimationCardShell,
  ModuleFooter,
  ModuleTopActions,
  PreferencesGroup,
  ResultGroups,
  SpinRow,
  ValidationBanners,
} from '../../components/AdwControls';
import { formatNumber } from '../../utils/format';
import { calculateDrumBrake, type DrumBrakeParams } from './calc';
import { DrumBrakeAnim } from './DrumBrakeAnim';

export function DrumBrakeModule({
  params,
  onChange,
  onResetExample,
  onOpenStepByStep,
  animState,
  onAnimStateChange,
}: ModuleComponentProps<DrumBrakeParams>) {
  const result = useMemo(() => calculateDrumBrake(params), [params]);

  const resultGroups: ResultGroupData[] = useMemo(() => {
    if (!result.valid) return [];
    return [
      {
        id: 'drum-moments',
        title: 'Geometria, momentos e acionamento',
        rows: [
          {
            id: 'a',
            label: 'Distância ao pivô (a)',
            value: formatNumber(result.aMm, { maxDecimals: 4 }),
            unit: 'mm',
            step: result.steps.a,
          },
          {
            id: 'mn',
            label: 'Momento das forças normais (M_{n})',
            value: formatNumber(result.mnNm, { maxDecimals: 3 }),
            unit: 'N·m',
            step: result.steps.mn,
          },
          {
            id: 'mf',
            label: 'Momento das forças de atrito (M_{f})',
            value: formatNumber(result.mfNm, { maxDecimals: 3 }),
            unit: 'N·m',
            step: result.steps.mf,
          },
          {
            id: 'fa',
            label: 'Força de acionamento (F_{a})',
            value: formatNumber(result.faN, { maxDecimals: 2 }),
            unit: 'N',
            status: result.selfLockingRisk ? 'warning' : 'default',
            step: result.steps.fa,
          },
        ],
      },
      {
        id: 'drum-torques',
        title: 'Capacidade de frenagem',
        rows: [
          {
            id: 't1',
            label: 'Torque da sapata autoenergizante (T_{1})',
            value: formatNumber(result.t1Nm, { maxDecimals: 4 }),
            unit: 'N·m',
            step: result.steps.t1,
          },
          {
            id: 'pmax2',
            label: 'Pressão na sapata autodesenergizante (p_{máx,2})',
            value: formatNumber(result.pMax2Mpa, { maxDecimals: 6 }),
            unit: 'MPa',
            step: result.steps.pMax2,
          },
          {
            id: 't2',
            label: 'Torque da sapata autodesenergizante (T_{2})',
            value: formatNumber(result.t2Nm, { maxDecimals: 4 }),
            unit: 'N·m',
            step: result.steps.t2,
          },
          {
            id: 'ttotal',
            label: 'Torque total de frenagem (T_{total})',
            value: formatNumber(result.tTotalNm, { maxDecimals: 4 }),
            unit: 'N·m',
            status: 'success',
            step: result.steps.tTotal,
          },
        ],
      },
    ];
  }, [result]);

  const brakeApplied = Boolean(animState.brakeApplied);

  return (
    <div className="space-y-4">
      <ModuleTopActions onResetExample={onResetExample} />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-5">
          <PreferencesGroup title="Geometria do tambor e pivô">
            <SpinRow
              label="Braço da força de acionamento (a_{x} = c)"
              unit="mm"
              value={params.cMm}
              step={2}
              min={1}
              onChange={(cMm) => onChange({ ...params, cMm })}
            />
            <SpinRow
              label="Coordenada x do pivô (b_{x})"
              unit="mm"
              value={params.bxMm}
              step={1}
              onChange={(bxMm) => onChange({ ...params, bxMm })}
            />
            <SpinRow
              label="Coordenada y do pivô (b_{y})"
              unit="mm"
              value={params.byMm}
              step={1}
              onChange={(byMm) => onChange({ ...params, byMm })}
            />
            <SpinRow
              label="Raio interno do tambor (r)"
              unit="mm"
              value={params.rMm}
              step={1}
              min={1}
              onChange={(rMm) => onChange({ ...params, rMm })}
            />
            <SpinRow
              label="Largura da sapata (w)"
              unit="mm"
              value={params.wMm}
              step={1}
              min={1}
              onChange={(wMm) => onChange({ ...params, wMm })}
            />
          </PreferencesGroup>

          <PreferencesGroup title="Ângulos e material de atrito">
            <SpinRow
              label="Ângulo inicial da lona (θ_{1})"
              unit="°"
              value={params.theta1Deg}
              step={1}
              min={0}
              max={170}
              onChange={(theta1Deg) => onChange({ ...params, theta1Deg })}
            />
            <SpinRow
              label="Ângulo final da lona (θ_{2})"
              unit="°"
              value={params.theta2Deg}
              step={1}
              min={5}
              max={180}
              onChange={(theta2Deg) => onChange({ ...params, theta2Deg })}
            />
            <SpinRow
              label="Pressão máxima admissível (p_{máx})"
              subtitle="Entrada em MPa (convertida para Pa internamente)"
              unit="MPa"
              value={params.pMaxMpa}
              step={0.1}
              min={0.05}
              decimals={3}
              onChange={(pMaxMpa) => onChange({ ...params, pMaxMpa })}
            />
            <SpinRow
              label="Coeficiente de atrito (μ)"
              value={params.mu}
              step={0.02}
              min={0.05}
              decimals={3}
              onChange={(mu) => onChange({ ...params, mu })}
            />
          </PreferencesGroup>
        </div>

        <div className="space-y-4 xl:col-span-7">
          <ValidationBanners messages={result.warnings} />

          <AnimationCardShell
            title="Visualização do Freio a Tambor"
            subtitle={
              result.valid && !result.selfLockingRisk
                ? 'Autoenergização ativa (M_{n} > M_{f}) · perfil sen θ em vermelho'
                : 'Sapata interna articulada dupla'
            }
            animState={animState}
            onAnimStateChange={onAnimStateChange}
            extraControls={
              <button
                type="button"
                onClick={() =>
                  onAnimStateChange({ brakeApplied: !brakeApplied })
                }
                className={`h-8 rounded-[6px] px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)] ${
                  brakeApplied
                    ? 'bg-[var(--adw-accent)] text-[var(--adw-accent-fg)] hover:bg-[var(--adw-accent-hover)]'
                    : 'border border-[var(--adw-border)] bg-[var(--adw-window-bg)] text-[var(--adw-text)] hover:bg-[var(--adw-control-hover)]'
                }`}
              >
                {brakeApplied ? 'Soltar freio' : 'Aplicar freio'}
              </button>
            }
          >
            <DrumBrakeAnim
              params={params}
              result={result}
              brakeApplied={brakeApplied}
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
