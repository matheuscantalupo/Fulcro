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
  calculateDiscBrake,
  DISC_MATERIALS,
  type DiscBrakeCondition,
  type DiscBrakeMaterialId,
  type DiscBrakeMode,
  type DiscBrakeParams,
} from './calc';
import { DiscBrakeAnim } from './DiscBrakeAnim';

export function DiscBrakeModule({
  params,
  onChange,
  onResetExample,
  onOpenStepByStep,
  animState,
  onAnimStateChange,
}: ModuleComponentProps<DiscBrakeParams>) {
  const result = useMemo(() => calculateDiscBrake(params), [params]);

  const handleModeChange = (mode: DiscBrakeMode) => {
    const nextRatio =
      mode === 'limited' && Math.abs(params.ratioR - 0.577) < 0.002
        ? 0.85
        : mode === 'unlimited' && Math.abs(params.ratioR - 0.85) < 0.002
          ? 0.577
          : params.ratioR;
    onChange({ ...params, mode, ratioR: nextRatio });
  };

  const resultGroups: ResultGroupData[] = useMemo(() => {
    if (!result.valid) return [];
    const dimRows = [
      {
        id: 'di-calc',
        label: 'Diâmetro interno calculado (D_{i})',
        value: formatNumber(result.diMm, { maxDecimals: 4, minDecimals: 2 }),
        unit: 'mm',
        step: result.steps.di,
      },
      {
        id: 'di-adotado',
        label: 'Diâmetro interno adotado',
        value: formatNumber(result.diAdoptedMm, { maxDecimals: 0 }),
        unit: 'mm',
        step: result.steps.di,
      },
      {
        id: 'do-calc',
        label:
          params.mode === 'unlimited'
            ? 'Diâmetro externo calculado (D_{o})'
            : 'Diâmetro externo máximo (D_{o,lim})',
        value: formatNumber(result.doMm, { maxDecimals: 4, minDecimals: 2 }),
        unit: 'mm',
        step: result.steps.do,
      },
      ...(params.mode === 'unlimited'
        ? [
            {
              id: 'do-adotado',
              label: 'Diâmetro externo adotado',
              value: formatNumber(result.doAdoptedMm, { maxDecimals: 0 }),
              unit: 'mm',
              step: result.steps.do,
            },
          ]
        : []),
    ];

    const opRows = [
      {
        id: 'faces-used',
        label:
          params.mode === 'limited'
            ? 'Número de faces adotado (par)'
            : 'Número de faces (N)',
        value: formatNumber(result.facesUsed, { maxDecimals: 0 }),
        unit: 'faces',
        step: result.steps.faces,
      },
      {
        id: 'mu-used',
        label: 'Coeficiente de atrito (μ)',
        value: formatNumber(result.mu, { maxDecimals: 3 }),
      },
      {
        id: 'pmax-used',
        label: 'Pressão admissível do material (p_{máx})',
        value: formatNumber(result.pMaxKpa, { maxDecimals: 2 }),
        unit: 'kPa',
      },
      {
        id: 'preal',
        label: 'Pressão real de contato (p_{real})',
        value: formatNumber(result.pRealKpa, { maxDecimals: 2 }),
        unit: 'kPa',
        status:
          result.pRealKpa > result.pMaxKpa
            ? ('warning' as const)
            : ('success' as const),
        step: result.steps.pReal,
      },
      {
        id: 'force',
        label: 'Força de aplicação (F)',
        value: formatNumber(result.forceKn, { maxDecimals: 4, minDecimals: 3 }),
        unit: 'kN',
        step: result.steps.force,
      },
    ];

    return [
      { id: 'disc-dims', title: 'Dimensões do disco', rows: dimRows },
      { id: 'disc-op', title: 'Esforços e pressão', rows: opRows },
    ];
  }, [result, params.mode]);

  const brakeApplied = Boolean(animState.brakeApplied);

  return (
    <div className="space-y-4">
      <ModuleTopActions onResetExample={onResetExample} />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        {/* Coluna de parâmetros */}
        <div className="space-y-4 xl:col-span-5">
          <PreferencesGroup title="Modo e solicitação">
            <SegmentedRow
              label="Restrição de espaço"
              value={params.mode}
              options={[
                { value: 'unlimited', label: 'Espaço ilimitado' },
                { value: 'limited', label: 'Espaço limitado' },
              ]}
              onChange={handleModeChange}
            />
            <SpinRow
              label="Torque necessário (T)"
              unit="N·m"
              value={params.torqueNm}
              step={1}
              min={0.1}
              onChange={(torqueNm) => onChange({ ...params, torqueNm })}
            />
            <SpinRow
              label="Fator de segurança (FS)"
              value={params.fs}
              step={0.1}
              min={0.5}
              decimals={2}
              onChange={(fs) => onChange({ ...params, fs })}
            />
            {params.mode === 'unlimited' ? (
              <SpinRow
                label="Número de faces de atrito (N)"
                subtitle="Padrão: 2 faces (pinça bilateral)"
                value={params.facesN}
                step={1}
                min={1}
                decimals={0}
                onChange={(facesN) =>
                  onChange({ ...params, facesN: Math.round(facesN) })
                }
              />
            ) : (
              <SpinRow
                label="Diâmetro externo máximo (D_{o,lim})"
                unit="mm"
                value={params.doLimMm}
                step={5}
                min={0}
                decimals={1}
                onChange={(doLimMm) => onChange({ ...params, doLimMm })}
              />
            )}
            <SpinRow
              label="Razão D_{i}/D_{o} (r)"
              subtitle={
                params.mode === 'unlimited'
                  ? 'Valor ótimo padrão: 0,577'
                  : 'Padrão em espaço limitado: 0,85'
              }
              value={params.ratioR}
              step={0.01}
              min={0.05}
              max={0.98}
              decimals={3}
              onChange={(ratioR) => onChange({ ...params, ratioR })}
            />
          </PreferencesGroup>

          <PreferencesGroup title="Material de atrito">
            <SelectRow
              label="Material da pastilha"
              value={params.materialId}
              options={DISC_MATERIALS.map((m) => ({
                value: m.id,
                label: m.name,
              }))}
              onChange={(materialId: DiscBrakeMaterialId) =>
                onChange({ ...params, materialId })
              }
            />
            {params.materialId !== 'personalizado' ? (
              <SegmentedRow
                label="Condição de trabalho"
                value={params.condition}
                options={[
                  { value: 'dry', label: 'Seco' },
                  { value: 'oil', label: 'Em óleo' },
                ]}
                onChange={(condition: DiscBrakeCondition) =>
                  onChange({ ...params, condition })
                }
              />
            ) : (
              <>
                <SpinRow
                  label="Coeficiente de atrito (μ)"
                  value={params.customMu}
                  step={0.01}
                  min={0.01}
                  decimals={3}
                  onChange={(customMu) => onChange({ ...params, customMu })}
                />
                <SpinRow
                  label="Pressão máxima (p_{máx})"
                  unit="kPa"
                  value={params.customPmaxKpa}
                  step={25}
                  min={10}
                  decimals={1}
                  onChange={(customPmaxKpa) =>
                    onChange({ ...params, customPmaxKpa })
                  }
                />
              </>
            )}
          </PreferencesGroup>
        </div>

        {/* Coluna de animação e resultados */}
        <div className="space-y-4 xl:col-span-7">
          <ValidationBanners messages={result.warnings} />

          <AnimationCardShell
            title="Visualização do Freio a Disco"
            subtitle={
              brakeApplied
                ? 'Freio aplicado: pastilhas pressionam a coroa de contato'
                : 'Disco em rotação livre'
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
            <DiscBrakeAnim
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
