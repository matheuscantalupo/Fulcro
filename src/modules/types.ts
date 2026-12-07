import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';

export type ValidationSeverity = 'warning' | 'error' | 'info';

export interface ValidationMessage {
  id: string;
  severity: ValidationSeverity;
  title: string;
  description?: string;
}

export interface StepByStepInfo {
  title: string;
  equationLatex: string;
  substitutionLatex: string;
  resultLatex: string;
  notes?: string;
}

export interface ResultRowData {
  id: string;
  label: string;
  value: string;
  unit?: string;
  status?: 'default' | 'success' | 'warning' | 'error';
  step?: StepByStepInfo;
}

export interface ResultGroupData {
  id: string;
  title: string;
  rows: ResultRowData[];
}

export interface AnimationControlState {
  paused: boolean;
  speed: number;
  brakeApplied?: boolean;
  reducedMotion: boolean;
  lowQuality?: boolean;
}

export interface ModuleComponentProps<TParams = Record<string, unknown>> {
  params: TParams;
  onChange: (next: TParams) => void;
  onResetExample: () => void;
  onOpenStepByStep: (step: StepByStepInfo) => void;
  animState: AnimationControlState;
  onAnimStateChange: (patch: Partial<AnimationControlState>) => void;
}

export interface RegisteredModule<TParams = any> {
  id: string;
  name: string;
  shortName: string;
  category: string;
  icon: LucideIcon;
  comingSoon?: boolean;
  defaultParams: TParams;
  storageKey: string;
  buildSummaryText?: (params: TParams) => string;
  Component?: ComponentType<ModuleComponentProps<TParams>>;
}
