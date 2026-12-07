import { useMemo, useState } from 'react';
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
  calculateSpring,
  SPRING_END_CONDITIONS,
  SPRING_END_TYPES,
  SPRING_MATERIALS,
  type SpringEndCondition,
  type SpringEndType,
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
  const [activeTab, setActiveTab] = useState<'static' | 'dynamic'>('static');
  const result = useMemo(() => calculateSpring(params), [params]);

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
            label: 'Força no fechamento sólido (Fs)',
            value: formatNumber(result.fsN, { maxDecimals: 3 }),
            unit: 'N',
            step: result.steps.fs,
          },
          {
            id: 'factor',
            label: params.setRemoval
              ? 'Fator de cisalhamento (Ks)'
              : 'Fator de Wahl (Kw)',
            value: formatNumber(result.factorUsed, { maxDecimals: 5 }),
            step: result.steps.factor,
          },
          {
            id: 'taus',
            label: 'Tensão cisalhante sólida (τs)',
            value: formatNumber(result.tauSolidMpa, { maxDecimals: 3 }),
            unit: 'MPa',
            step: result.steps.tauSolid,
          },
          {
            id: 'sut',
            label: 'Resistência última à tração (Sut)',
            value: formatNumber(result.sutMpa, { maxDecimals: 2 }),
            unit: 'MPa',
            step: result.steps.sut,
          },
          {
            id: 'ssy',
            label: 'Escoamento por torção (Ssy)',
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
            label: 'Espiras ativas (Na adotado)',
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
            label: 'Espiras totais (Nt)',
            value: formatNumber(result.nt, { maxDecimals: 2 }),
            unit: 'espiras',
          },
          {
            id: 'ls',
            label: 'Comprimento sólido (Ls)',
            value: formatNumber(result.lsMm, { maxDecimals: 2 }),
            unit: 'mm',
            step: result.steps.ls,
          },
          {
            id: 'yini',
            label: 'Deflexão inicial (y_ini)',
            value: formatNumber(result.yIniMm, { maxDecimals: 2 }),
            unit: 'mm',
          },
          {
            id: 'l0',
            label: 'Comprimento livre (L₀)',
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
  }, [result, params.setRemoval]);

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
            onClick={() => setActiveTab('static')}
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
            onClick={() => setActiveTab('dynamic')}
            className={`rounded-[5px] px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
              activeTab === 'dynamic'
                ? 'bg-[var(--adw-accent)] text-[var(--adw-accent-fg)]'
                : 'text-[var(--adw-text-muted)] hover:text-[var(--adw-text)]'
            }`}
          >
            Projeto dinâmico (Em breve)
          </button>
        </div>
      </ModuleTopActions>

      {activeTab === 'dynamic' ? (
        <div className="rounded-[12px] border border-[var(--adw-border)] bg-[var(--adw-card-bg)] p-8 text-center">
          <h3 className="text-base font-semibold">
            Projeto dinâmico (fadiga) — Em breve
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--adw-text-muted)]">
            A verificação à fadiga para molas helicoidais (critério de
            Zimmerli / Goodman modificado) será adicionada na próxima versão do
            Fulcro.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('static')}
            className="mt-4 rounded-[6px] bg-[var(--adw-accent)] px-4 py-1.5 text-sm font-medium text-[var(--adw-accent-fg)]"
          >
            Voltar ao Projeto estático
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
          <div className="space-y-4 xl:col-span-5">
            <PreferencesGroup title="Cargas e percurso">
              <SpinRow
                label="Força máxima (F_máx)"
                unit="N"
                value={params.fMaxN}
                step={10}
                min={1}
                decimals={2}
                onChange={(fMaxN) => onChange({ ...params, fMaxN })}
              />
              <SpinRow
                label="Força mínima (F_mín)"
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
                onChange={(val) =>
                  onChange({ ...params, dMm: Number(val) })
                }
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
                subtitle="Define uso de Ks e limite Ssy mais elevado"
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
                onChange={(endCondition) =>
                  onChange({ ...params, endCondition })
                }
              />
            </PreferencesGroup>
          </div>

          <div className="space-y-4 xl:col-span-7">
            <ValidationBanners messages={result.warnings} />

            <AnimationCardShell
              title="Visualização da Mola Helicoidal"
              subtitle={`Oscilação entre ${formatNumber(params.fMinN, { maxDecimals: 1 })} N e ${formatNumber(params.fMaxN, { maxDecimals: 1 })} N (curso ${formatNumber(params.yMm, { maxDecimals: 1 })} mm)`}
              animState={animState}
              onAnimStateChange={onAnimStateChange}
            >
              <SpringAnim
                params={params}
                result={result}
                animState={animState}
              />
            </AnimationCardShell>

            <ResultGroups groups={resultGroups} onOpenStep={onOpenStepByStep} />
          </div>
        </div>
      )}

      <ModuleFooter />
    </div>
  );
}
