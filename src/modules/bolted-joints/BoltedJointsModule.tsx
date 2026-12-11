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
  BOLT_CLASSES,
  BOLT_SIZES,
  calculateBoltedJoint,
  MEMBER_MATERIALS,
  type BoltClassId,
  type BoltedJointParams,
  type BoltSizeId,
  type MemberMaterialId,
} from './calc';
import { BoltedJointsAnim } from './BoltedJointsAnim';

export function BoltedJointsModule({
  params,
  onChange,
  onResetExample,
  onOpenStepByStep,
  animState,
  onAnimStateChange,
}: ModuleComponentProps<BoltedJointParams>) {
  const result = useMemo(() => calculateBoltedJoint(params), [params]);

  const resultGroups: ResultGroupData[] = useMemo(() => {
    if (!result.valid) return [];
    return [
      {
        id: 'bolt-preload',
        title: 'Pré-carga e rigidez da junta',
        rows: [
          {
            id: 'fp-fi',
            label: 'Carga de prova (F_{p}) / Pré-carga inicial (F_{i})',
            value: `${formatNumber(result.fpKn, { maxDecimals: 2 })} / ${formatNumber(result.fiKn, { maxDecimals: 2 })}`,
            unit: 'kN',
            step: result.steps.preload,
          },
          {
            id: 'torque',
            label: 'Torque de aperto recomendado (T = K·F_{i}·d)',
            value: formatNumber(result.torqueNm, { maxDecimals: 1 }),
            unit: 'N·m',
            step: result.steps.preload,
          },
          {
            id: 'stiffness-kb-km',
            label: 'Rigidez parafuso (k_{b}) / membros (k_{m})',
            value: `${formatNumber(result.kbKnMm, { maxDecimals: 1 })} / ${formatNumber(result.kmKnMm, { maxDecimals: 1 })}`,
            unit: 'kN/mm',
            step: result.steps.stiffness,
          },
          {
            id: 'stiffness-c',
            label: 'Fator de rigidez da junta (C = k_{b}/(k_{b}+k_{m}))',
            value: formatNumber(result.stiffnessC, { maxDecimals: 3 }),
            step: result.steps.stiffness,
          },
        ],
      },
      {
        id: 'bolt-safety',
        title: 'Parcelas de força e segurança',
        rows: [
          {
            id: 'fb-fm',
            label: 'Força no parafuso (F_{b}) / nos membros (F_{m})',
            value: `${formatNumber(result.fbKn, { maxDecimals: 2 })} / ${formatNumber(result.fmKn, { maxDecimals: 2 })}`,
            unit: 'kN',
            step: result.steps.forces,
          },
          {
            id: 'np-yield',
            label: 'Fator de segurança à prova (n_{p} = F_{p}/F_{b})',
            value: formatNumber(result.npYield, { maxDecimals: 2 }),
            status: result.npYield >= 1.1 ? 'success' : result.npYield >= 1 ? 'warning' : 'error',
            step: result.steps.safety,
          },
          {
            id: 'nl-load',
            label: 'Fator de carga externa (n_{L})',
            value: formatNumber(result.nlLoad, { maxDecimals: 2 }),
            status: result.nlLoad >= 1.1 ? 'success' : result.nlLoad >= 1 ? 'warning' : 'error',
            step: result.steps.safety,
          },
          {
            id: 'n0-sep',
            label: 'Fator contra separação da junta (n_{0})',
            value: formatNumber(result.n0Separation, { maxDecimals: 2 }),
            status:
              result.n0Separation >= 1.2
                ? 'success'
                : result.n0Separation >= 1
                  ? 'warning'
                  : 'error',
            step: result.steps.safety,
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
          <PreferencesGroup title="Parafuso e classe de resistência ISO">
            <SelectRow<BoltSizeId>
              label="Bitola métrica (rosca grossa)"
              value={params.boltSize}
              options={Object.values(BOLT_SIZES).map((s) => ({
                value: s.id,
                label: `${s.id} × ${formatNumber(s.pitchMm, { maxDecimals: 2 })} (At = ${s.atMm2} mm²)`,
              }))}
              onChange={(boltSize) => onChange({ ...params, boltSize })}
            />
            <SelectRow<BoltClassId>
              label="Classe de propriedade ISO"
              value={params.boltClass}
              options={Object.values(BOLT_CLASSES).map((c) => ({
                value: c.id,
                label: c.label,
              }))}
              onChange={(boltClass) => onChange({ ...params, boltClass })}
            />
            <SwitchRow
              label="Junta permanente (F_{i} = 0,90·F_{p})"
              subtitle="Desligado usa junta reutilizável (F_{i} = 0,75·F_{p})"
              checked={params.permanentJoint}
              onChange={(permanentJoint) =>
                onChange({ ...params, permanentJoint })
              }
            />
            <SpinRow
              label="Coeficiente de torque (K)"
              subtitle="0,20 seco/padrão · 0,15 lubrificado"
              value={params.torqueCoeffK}
              step={0.01}
              min={0.08}
              max={0.4}
              decimals={2}
              onChange={(torqueCoeffK) => onChange({ ...params, torqueCoeffK })}
            />
          </PreferencesGroup>

          <PreferencesGroup title="Geometria da junta e carregamento">
            <SelectRow<MemberMaterialId>
              label="Material dos membros comprimidos"
              value={params.memberMaterial}
              options={Object.values(MEMBER_MATERIALS).map((m) => ({
                value: m.id,
                label: m.label,
              }))}
              onChange={(memberMaterial) =>
                onChange({ ...params, memberMaterial })
              }
            />
            <SpinRow
              label="Espessura apertada da junta (l)"
              unit="mm"
              value={params.gripLengthMm}
              step={2}
              min={6}
              decimals={1}
              onChange={(gripLengthMm) => onChange({ ...params, gripLengthMm })}
            />
            <SpinRow
              label="Comprimento nominal do parafuso (L)"
              unit="mm"
              value={params.boltLengthMm}
              step={5}
              min={10}
              decimals={1}
              onChange={(boltLengthMm) => onChange({ ...params, boltLengthMm })}
            />
            <SpinRow
              label="Carga externa de tração por parafuso (P)"
              unit="kN"
              value={params.externalLoadKn}
              step={1}
              min={0.5}
              decimals={2}
              onChange={(externalLoadKn) =>
                onChange({ ...params, externalLoadKn })
              }
            />
          </PreferencesGroup>
        </div>

        <div className="space-y-4 xl:col-span-7">
          <ValidationBanners messages={result.warnings} />

          <AnimationCardShell
            title="Junta Parafusada e Cone de Pressão (30°)"
            subtitle={`${params.boltSize} Classe ${params.boltClass} · l = ${formatNumber(params.gripLengthMm, { maxDecimals: 1 })} mm`}
            animState={animState}
            onAnimStateChange={onAnimStateChange}
          >
            <BoltedJointsAnim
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
