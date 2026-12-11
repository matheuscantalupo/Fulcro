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
  calculateDynamicSpring,
  calculateSpring,
  SPRING_END_CONDITIONS,
  SPRING_END_TYPES,
  SPRING_MATERIALS,
  type SpringEndCondition,
  type SpringEndType,
  type SpringFatigueCriterion,
  type SpringMaterialId,
  type SpringParams,
} from './calc';
import { SpringAnim } from './SpringAnim';

export function SpringModule({
  params,
  onChange,
  onResetExample,
  onOpenStepByStep,
  animState,
  onAnimStateChange,
}: ModuleComponentProps<SpringParams>) {
  const activeTab = params.designMode ?? 'static';
  const result = useMemo(() => calculateSpring(params), [params]);
  const dynamicResult = useMemo(
    () => (activeTab === 'dynamic' ? calculateDynamicSpring(params) : null),
    [params, activeTab]
  );

  const currentMat = SPRING_MATERIALS[params.materialId] ?? SPRING_MATERIALS.A228;
  const availableDiameters = currentMat.diametersMm;

  const handleMaterialChange = (materialId: SpringMaterialId) => {
    const nextDiameters = SPRING_MATERIALS[materialId].diametersMm;
    const closestD = nextDiameters.includes(params.dMm)
      ? params.dMm
      : nextDiameters.reduce((prev, curr) =>
          Math.abs(curr - params.dMm) < Math.abs(prev - params.dMm)
            ? curr
            : prev
        );
    onChange({ ...params, materialId, dMm: closestD });
  };

  const resultGroups: ResultGroupData[] = useMemo(() => {
    if (activeTab === 'dynamic') {
      if (!dynamicResult || !dynamicResult.valid) return [];
      const r = dynamicResult;
      return [
        {
          id: 'spring-dyn-fatigue',
          title: 'Tensões cíclicas e resistência à fadiga',
          rows: [
            {
              id: 'fa-fm',
              label: 'Força alternada (F_{a}) / média (F_{m})',
              value: `${formatNumber(r.faN, { maxDecimals: 2 })} / ${formatNumber(r.fmN, { maxDecimals: 2 })}`,
              unit: 'N',
              step: r.steps.faFm,
            },
            {
              id: 'tau-a',
              label: 'Tensão cisalhante alternada (τ_{a})',
              value: formatNumber(r.tauAMpa, { maxDecimals: 2 }),
              unit: 'MPa',
              step: r.steps.tauA,
            },
            {
              id: 'tau-m',
              label: 'Tensão cisalhante média (τ_{m})',
              value: formatNumber(r.tauMMpa, { maxDecimals: 2 }),
              unit: 'MPa',
              step: r.steps.tauM,
            },
            {
              id: 'ssu',
              label: 'Resistência última em torção (S_{su})',
              value: formatNumber(r.ssuMpa, { maxDecimals: 2 }),
              unit: 'MPa',
              step: r.steps.ssu,
            },
            {
              id: 'sse',
              label: 'Limite de fadiga em torção (S_{se})',
              value: formatNumber(r.sseMpa, { maxDecimals: 2 }),
              unit: 'MPa',
              step: r.steps.sse,
            },
            {
              id: 'nf',
              label: 'Segurança à fadiga (n_{f})',
              value: formatNumber(r.nf, { maxDecimals: 3 }),
              status: r.nf >= 1.5 ? 'success' : r.nf >= 1 ? 'warning' : 'error',
              step: r.steps.nf,
            },
            {
              id: 'ny',
              label: 'Segurança ao escoamento cíclico (n_{y})',
              value: formatNumber(r.ny, { maxDecimals: 3 }),
              status: r.ny >= 1.2 ? 'success' : r.ny >= 1 ? 'warning' : 'error',
              step: r.steps.ny,
            },
          ],
        },
        {
          id: 'spring-dyn-surging',
          title: 'Ressonância (surging) e geometria',
          rows: [
            {
              id: 'fn',
              label: 'Frequência natural fundamental (f_{n})',
              value: formatNumber(r.naturalFreqHz, { maxDecimals: 1 }),
              unit: 'Hz',
              step: r.steps.fn,
            },
            {
              id: 'surge-ratio',
              label: 'Razão f_{n} / f_{operação}',
              value: Number.isFinite(r.surgeRatio)
                ? formatNumber(r.surgeRatio, { maxDecimals: 1 })
                : '∞',
              unit: '× (mín. 15×)',
              status: r.surgeSafe ? 'success' : 'warning',
            },
            {
              id: 'na-dyn',
              label: 'Espiras ativas (N_{a} adotado) / k',
              value: `${formatNumber(r.base.naAdopted, { maxDecimals: 2 })} · ${formatNumber(r.base.kNmm, { maxDecimals: 2 })}`,
              unit: 'N/mm',
              step: r.base.steps.na,
            },
            {
              id: 'l0-dyn',
              label: 'Comprimento livre (L_{0}) / limite flambagem',
              value: `${formatNumber(r.base.l0Mm, { maxDecimals: 2 })} / ${formatNumber(r.base.bucklingLimitMm, { maxDecimals: 2 })}`,
              unit: 'mm',
              status: r.base.bucklingSafe ? 'success' : 'warning',
              step: r.base.steps.buckling,
            },
          ],
        },
      ];
    }

    if (!result.valid) return [];
    return [
      {
        id: 'spring-force-stress',
        title: 'Rigidez e tensões',
        rows: [
          {
            id: 'dmean',
            label: 'Diâmetro médio da hélice (D)',
            value: formatNumber(result.dMeanMm, { maxDecimals: 2 }),
            unit: 'mm',
            step: result.steps.dMean,
          },
          {
            id: 'k',
            label: 'Constante elástica (k)',
            value: formatNumber(result.kNmm, { maxDecimals: 2 }),
            unit: 'N/mm',
            step: result.steps.k,
          },
          {
            id: 'fs',
            label: 'Força no fechamento sólido (F_{s})',
            value: formatNumber(result.fsN, { maxDecimals: 3 }),
            unit: 'N',
            step: result.steps.fs,
          },
          {
            id: 'factor',
            label: params.setRemoval
              ? 'Fator de cisalhamento (K_{s})'
              : 'Fator de Wahl (K_{w})',
            value: formatNumber(result.factorUsed, { maxDecimals: 5 }),
            step: result.steps.factor,
          },
          {
            id: 'taus',
            label: 'Tensão cisalhante sólida (τ_{s})',
            value: formatNumber(result.tauSolidMpa, { maxDecimals: 3 }),
            unit: 'MPa',
            step: result.steps.tauSolid,
          },
          {
            id: 'sut',
            label: 'Resistência última à tração (S_{ut})',
            value: formatNumber(result.sutMpa, { maxDecimals: 2 }),
            unit: 'MPa',
            step: result.steps.sut,
          },
          {
            id: 'ssy',
            label: 'Escoamento por torção (S_{sy})',
            value: formatNumber(result.ssyMpa, { maxDecimals: 2 }),
            unit: 'MPa',
            step: result.steps.ssy,
          },
          {
            id: 'n',
            label: 'Coeficiente de segurança no fechamento (n)',
            value: formatNumber(result.nSolid, { maxDecimals: 4 }),
            status: result.nSolid >= 1.2 ? 'success' : 'warning',
            step: result.steps.nSolid,
          },
        ],
      },
      {
        id: 'spring-geometry',
        title: 'Espiras, comprimentos e flambagem',
        rows: [
          {
            id: 'na',
            label: 'Espiras ativas (N_{a} adotado)',
            value: formatNumber(result.naAdopted, { maxDecimals: 2 }),
            unit: `(calc. ${formatNumber(result.naCalc, { maxDecimals: 3 })})`,
            status:
              result.naAdopted >= 3 && result.naAdopted <= 15
                ? 'default'
                : 'warning',
            step: result.steps.na,
          },
          {
            id: 'nt',
            label: 'Espiras totais (N_{t})',
            value: formatNumber(result.nt, { maxDecimals: 2 }),
            unit: 'espiras',
          },
          {
            id: 'ls',
            label: 'Comprimento sólido (L_{s})',
            value: formatNumber(result.lsMm, { maxDecimals: 2 }),
            unit: 'mm',
            step: result.steps.ls,
          },
          {
            id: 'yini',
            label: 'Deflexão inicial (y_{ini})',
            value: formatNumber(result.yIniMm, { maxDecimals: 2 }),
            unit: 'mm',
          },
          {
            id: 'l0',
            label: 'Comprimento livre (L_{0})',
            value: formatNumber(result.l0Mm, { maxDecimals: 2 }),
            unit: 'mm',
            step: result.steps.l0,
          },
          {
            id: 'buckling',
            label: 'Limite de flambagem (2,63·D/α)',
            value: formatNumber(result.bucklingLimitMm, { maxDecimals: 2 }),
            unit: 'mm',
            status: result.bucklingSafe ? 'success' : 'warning',
            step: result.steps.buckling,
          },
        ],
      },
    ];
  }, [activeTab, result, dynamicResult, params.setRemoval]);

  const activeWarnings =
    activeTab === 'dynamic' && dynamicResult
      ? dynamicResult.warnings
      : result.warnings;

  return (
    <div className="space-y-4">
      <ModuleTopActions onResetExample={onResetExample}>
        <div
          role="tablist"
          aria-label="Tipo de projeto da mola"
          className="inline-flex rounded-[6px] border border-[var(--adw-border)] bg-[var(--adw-card-bg)] p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'static'}
            onClick={() => onChange({ ...params, designMode: 'static' })}
            className={`rounded-[5px] px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
              activeTab === 'static'
                ? 'bg-[var(--adw-accent)] text-[var(--adw-accent-fg)]'
                : 'text-[var(--adw-text-muted)] hover:text-[var(--adw-text)]'
            }`}
          >
            Projeto estático
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'dynamic'}
            onClick={() => onChange({ ...params, designMode: 'dynamic' })}
            className={`rounded-[5px] px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
              activeTab === 'dynamic'
                ? 'bg-[var(--adw-accent)] text-[var(--adw-accent-fg)]'
                : 'text-[var(--adw-text-muted)] hover:text-[var(--adw-text)]'
            }`}
          >
            Projeto dinâmico (fadiga)
          </button>
        </div>
      </ModuleTopActions>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-5">
          <PreferencesGroup title="Cargas e percurso">
            <SpinRow
              label="Força máxima (F_{máx})"
              unit="N"
              value={params.fMaxN}
              step={10}
              min={1}
              decimals={2}
              onChange={(fMaxN) => onChange({ ...params, fMaxN })}
            />
            <SpinRow
              label="Força mínima (F_{mín})"
              unit="N"
              value={params.fMinN}
              step={5}
              min={0}
              decimals={2}
              onChange={(fMinN) => onChange({ ...params, fMinN })}
            />
            <SpinRow
              label="Percurso de trabalho (y)"
              unit="mm"
              value={params.yMm}
              step={0.5}
              min={0.1}
              decimals={2}
              onChange={(yMm) => onChange({ ...params, yMm })}
            />
          </PreferencesGroup>

          {activeTab === 'dynamic' && (
            <PreferencesGroup title="Fadiga e vibração (Zimmerli)">
              <SelectRow<SpringFatigueCriterion>
                label="Critério de falha"
                value={params.fatigueCriterion ?? 'goodman'}
                options={[
                  { value: 'goodman', label: 'Goodman modificado' },
                  { value: 'gerber', label: 'Gerber (parabólico)' },
                  { value: 'sines', label: 'Sines (torção pura)' },
                ]}
                onChange={(fatigueCriterion) =>
                  onChange({ ...params, fatigueCriterion })
                }
              />
              <SwitchRow
                label="Jateamento (shot-peening)"
                subtitle="Eleva limite de Zimmerli (S_{sa} = 398 MPa)"
                checked={Boolean(params.shotPeened)}
                onChange={(shotPeened) => onChange({ ...params, shotPeened })}
              />
              <SpinRow
                label="Frequência de operação (f_{op})"
                subtitle="Para verificar ressonância (f_{n} ≥ 15·f_{op})"
                unit="Hz"
                value={params.opFreqHz ?? 15}
                step={1}
                min={0}
                decimals={1}
                onChange={(opFreqHz) => onChange({ ...params, opFreqHz })}
              />
            </PreferencesGroup>
          )}

          <PreferencesGroup title="Material e geometria do fio">
            <SelectRow
              label="Material ASTM"
              value={params.materialId}
              options={Object.values(SPRING_MATERIALS).map((m) => ({
                value: m.id,
                label: m.name,
              }))}
              onChange={handleMaterialChange}
            />
            <SelectRow
              label="Diâmetro do fio (d)"
              subtitle="Diâmetros padronizados para o material"
              value={String(params.dMm)}
              options={availableDiameters.map((d) => ({
                value: String(d),
                label: `${formatNumber(d, { maxDecimals: 2 })} mm`,
              }))}
              onChange={(val) => onChange({ ...params, dMm: Number(val) })}
            />
            <SpinRow
              label="Índice de mola (C = D/d)"
              subtitle="Recomendado: 4 a 12"
              value={params.cIndex}
              step={0.5}
              min={2}
              max={24}
              decimals={2}
              onChange={(cIndex) => onChange({ ...params, cIndex })}
            />
            <SwitchRow
              label="Remoção de assentamento"
              subtitle="Define uso de K_{s} estático e limite S_{sy} mais elevado"
              checked={params.setRemoval}
              onChange={(setRemoval) => onChange({ ...params, setRemoval })}
            />
          </PreferencesGroup>

          <PreferencesGroup title="Extremidades e apoio">
            <SelectRow
              label="Tipo de extremidade"
              value={params.endType}
              options={(
                Object.keys(SPRING_END_TYPES) as SpringEndType[]
              ).map((k) => ({
                value: k,
                label: SPRING_END_TYPES[k].label,
              }))}
              onChange={(endType) => onChange({ ...params, endType })}
            />
            <SelectRow
              label="Condição de apoio (flambagem)"
              value={params.endCondition}
              options={(
                Object.keys(SPRING_END_CONDITIONS) as SpringEndCondition[]
              ).map((k) => ({
                value: k,
                label: `${SPRING_END_CONDITIONS[k].label} (α = ${formatNumber(SPRING_END_CONDITIONS[k].alpha, { maxDecimals: 3 })})`,
              }))}
              onChange={(endCondition) => onChange({ ...params, endCondition })}
            />
          </PreferencesGroup>
        </div>

        <div className="space-y-4 xl:col-span-7">
          <ValidationBanners messages={activeWarnings} />

          <AnimationCardShell
            title={
              activeTab === 'dynamic'
                ? 'Mola sob Carregamento Cíclico e Diagrama de Fadiga'
                : 'Visualização da Mola Helicoidal'
            }
            subtitle={`Oscilação entre ${formatNumber(params.fMinN, { maxDecimals: 1 })} N e ${formatNumber(params.fMaxN, { maxDecimals: 1 })} N (curso ${formatNumber(params.yMm, { maxDecimals: 1 })} mm)`}
            animState={animState}
            onAnimStateChange={onAnimStateChange}
          >
            <SpringAnim
              params={params}
              result={result}
              dynamicResult={dynamicResult}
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
