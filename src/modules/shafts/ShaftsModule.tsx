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
  calculateShaft,
  type ShaftMode,
  type ShaftParams,
} from './calc';
import { ShaftsAnim } from './ShaftsAnim';

export function ShaftsModule({
  params,
  onChange,
  onResetExample,
  onOpenStepByStep,
  animState,
  onAnimStateChange,
}: ModuleComponentProps<ShaftParams>) {
  const result = useMemo(() => calculateShaft(params), [params]);

  const resultGroups: ResultGroupData[] = useMemo(() => {
    if (!result.valid) return [];
    return [
      {
        id: 'shaft-diams',
        title: 'Dimensionamento por fadiga (Shigley Cap. 7)',
        rows: [
          {
            id: 'term-ab',
            label: 'Termos equivalentes A (alternado) / B (médio)',
            value: `${formatNumber(result.termA, { maxDecimals: 1 })} / ${formatNumber(result.termB, { maxDecimals: 1 })}`,
            unit: 'N·m',
            step: result.steps.ab,
          },
          {
            id: 'd-goodman',
            label: 'Diâmetro mínimo DE-Goodman',
            value: formatNumber(result.dGoodmanMm, { maxDecimals: 2 }),
            unit: 'mm',
            step: result.steps.dGoodman,
          },
          {
            id: 'd-gerber',
            label: 'Diâmetro mínimo DE-Gerber',
            value: formatNumber(result.dGerberMm, { maxDecimals: 2 }),
            unit: 'mm',
            step: result.steps.dGerber,
          },
        ],
      },
      {
        id: 'shaft-safety',
        title: `Verificação no diâmetro d = ${formatNumber(result.dEvaluatedMm, { maxDecimals: 2 })} mm`,
        rows: [
          {
            id: 'n-goodman',
            label: 'Coeficiente de segurança DE-Goodman (n)',
            value: formatNumber(result.nGoodman, { maxDecimals: 2 }),
            status:
              result.nGoodman >= params.safetyFactorTarget
                ? 'success'
                : result.nGoodman >= 1
                  ? 'warning'
                  : 'error',
          },
          {
            id: 'n-gerber',
            label: 'Coeficiente de segurança DE-Gerber (n)',
            value: formatNumber(result.nGerber, { maxDecimals: 2 }),
          },
          {
            id: 'vm-max',
            label: "Tensão máxima de von Mises no pico (σ'_{máx})",
            value: formatNumber(result.sigmaMaxVonMisesMpa, { maxDecimals: 1 }),
            unit: 'MPa',
            step: result.steps.ny,
          },
          {
            id: 'n-yield',
            label: 'Coeficiente contra escoamento (n_{y} — Langer)',
            value: formatNumber(result.nYield, { maxDecimals: 2 }),
            status: result.nYield >= 1.2 ? 'success' : result.nYield >= 1 ? 'warning' : 'error',
            step: result.steps.ny,
          },
        ],
      },
    ];
  }, [result, params.safetyFactorTarget]);

  return (
    <div className="space-y-4">
      <ModuleTopActions onResetExample={onResetExample} />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-5">
          <PreferencesGroup title="Modo e carregamentos na seção crítica">
            <SegmentedRow<ShaftMode>
              label="Modo de projeto"
              value={params.mode}
              options={[
                { value: 'diameter', label: 'Calcular diâmetro d' },
                { value: 'check', label: 'Verificar d adotado' },
              ]}
              onChange={(mode) => onChange({ ...params, mode })}
            />
            <SpinRow
              label="Momento fletor alternado (M_{a})"
              unit="N·m"
              value={params.maNm}
              step={10}
              min={0}
              decimals={1}
              onChange={(maNm) => onChange({ ...params, maNm })}
            />
            <SpinRow
              label="Momento fletor médio (M_{m})"
              unit="N·m"
              value={params.mmNm}
              step={10}
              min={0}
              decimals={1}
              onChange={(mmNm) => onChange({ ...params, mmNm })}
            />
            <SpinRow
              label="Torque alternado (T_{a})"
              unit="N·m"
              value={params.taNm}
              step={10}
              min={0}
              decimals={1}
              onChange={(taNm) => onChange({ ...params, taNm })}
            />
            <SpinRow
              label="Torque médio (T_{m})"
              unit="N·m"
              value={params.tmNm}
              step={10}
              min={0}
              decimals={1}
              onChange={(tmNm) => onChange({ ...params, tmNm })}
            />
          </PreferencesGroup>

          <PreferencesGroup title="Material, entalhe e segurança">
            <SpinRow
              label="Resistência última (S_{ut})"
              unit="MPa"
              value={params.sutMpa}
              step={20}
              min={100}
              decimals={0}
              onChange={(sutMpa) => onChange({ ...params, sutMpa })}
            />
            <SpinRow
              label="Limite de escoamento (S_{y})"
              unit="MPa"
              value={params.syMpa}
              step={20}
              min={80}
              decimals={0}
              onChange={(syMpa) => onChange({ ...params, syMpa })}
            />
            <SpinRow
              label="Limite de resistência à fadiga corrigido (S_{e})"
              unit="MPa"
              value={params.seMpa}
              step={10}
              min={30}
              decimals={0}
              onChange={(seMpa) => onChange({ ...params, seMpa })}
            />
            <SpinRow
              label="Concentrador de tensão à flexão (K_{f})"
              value={params.kf}
              step={0.1}
              min={1}
              max={5}
              decimals={2}
              onChange={(kf) => onChange({ ...params, kf })}
            />
            <SpinRow
              label="Concentrador de tensão à torção (K_{fs})"
              value={params.kfs}
              step={0.1}
              min={1}
              max={5}
              decimals={2}
              onChange={(kfs) => onChange({ ...params, kfs })}
            />
            <SpinRow
              label="Fator de segurança alvo (n)"
              value={params.safetyFactorTarget}
              step={0.1}
              min={1}
              max={6}
              decimals={2}
              onChange={(safetyFactorTarget) =>
                onChange({ ...params, safetyFactorTarget })
              }
            />
            {params.mode === 'check' && (
              <SpinRow
                label="Diâmetro adotado (d)"
                unit="mm"
                value={params.adoptedDiamMm}
                step={1}
                min={5}
                decimals={1}
                onChange={(adoptedDiamMm) =>
                  onChange({ ...params, adoptedDiamMm })
                }
              />
            )}
          </PreferencesGroup>
        </div>

        <div className="space-y-4 xl:col-span-7">
          <ValidationBanners messages={result.warnings} />

          <AnimationCardShell
            title="Seção Crítica do Eixo em Flexo-Torção"
            subtitle={
              params.mode === 'diameter'
                ? `Cálculo de diâmetro mínimo · n alvo = ${formatNumber(params.safetyFactorTarget, { maxDecimals: 2 })}`
                : `Verificação para d = ${formatNumber(params.adoptedDiamMm, { maxDecimals: 1 })} mm`
            }
            animState={animState}
            onAnimStateChange={onAnimStateChange}
          >
            <ShaftsAnim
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
