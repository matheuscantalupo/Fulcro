import React, { useEffect, useId, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Gauge,
  Info,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { APP_DISCLAIMER } from '../config/app';
import { MathText, stripMathMarkup } from './MathText';
import type {
  AnimationControlState,
  ResultGroupData,
  StepByStepInfo,
  ValidationMessage,
} from '../modules/types';

export function PreferencesGroup({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2">
      <div className="px-1">
        <h3 className="text-sm font-semibold text-[var(--adw-text)]">
          <MathText text={title} />
        </h3>
        {description && (
          <p className="text-xs text-[var(--adw-text-muted)]">
            <MathText text={description} />
          </p>
        )}
      </div>
      <div className="divide-y divide-[var(--adw-border-subtle)] overflow-hidden rounded-[12px] border border-[var(--adw-border)] bg-[var(--adw-card-bg)]">
        {children}
      </div>
    </section>
  );
}

interface SpinRowProps {
  label: string;
  subtitle?: string;
  unit?: string;
  value: number;
  step?: number;
  min?: number;
  max?: number;
  decimals?: number;
  onChange: (next: number) => void;
}

export function SpinRow({
  label,
  subtitle,
  unit,
  value,
  step = 1,
  min = -Infinity,
  max = Infinity,
  decimals = 3,
  onChange,
}: SpinRowProps) {
  const inputId = useId();
  const formatVal = (n: number) => {
    if (!Number.isFinite(n)) return '';
    const rounded = Number(n.toFixed(decimals));
    return rounded.toString().replace('.', ',');
  };

  const [draft, setDraft] = useState<string>(formatVal(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(formatVal(value));
    }
  }, [value, focused]);

  const commit = (raw: string) => {
    const normalized = raw.trim().replace(/\./g, '').replace(',', '.');
    // Also support direct dot decimal input like "0.577" if there is only one dot
    const dotNormalized = raw.trim().replace(',', '.');
    const parsed = Number(
      raw.includes(',') ? normalized : dotNormalized
    );
    if (Number.isFinite(parsed)) {
      const clamped = Math.min(Math.max(parsed, min), max);
      onChange(clamped);
    }
  };

  const handleStep = (delta: number) => {
    const base = Number.isFinite(value) ? value : 0;
    const next = Number((base + delta).toFixed(6));
    const clamped = Math.min(Math.max(next, min), max);
    onChange(clamped);
    setDraft(formatVal(clamped));
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
      <label htmlFor={inputId} className="min-w-0 flex-1 cursor-pointer">
        <span className="block text-sm font-medium text-[var(--adw-text)]">
          <MathText text={label} />
        </span>
        {subtitle && (
          <span className="block text-xs text-[var(--adw-text-muted)]">
            <MathText text={subtitle} />
          </span>
        )}
      </label>

      <div className="flex shrink-0 items-center gap-1.5">
        <div className="flex items-center overflow-hidden rounded-[6px] border border-[var(--adw-border)] bg-[var(--adw-window-bg)]">
          <button
            type="button"
            onClick={() => handleStep(-step)}
            aria-label={`Diminuir ${stripMathMarkup(label)}`}
            className="flex h-8 w-8 items-center justify-center text-[var(--adw-text-muted)] transition-colors hover:bg-[var(--adw-control-hover)] hover:text-[var(--adw-text)] focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)]"
          >
            <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
          <input
            id={inputId}
            type="text"
            inputMode="decimal"
            value={draft}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
              commit(draft);
              setDraft(formatVal(value));
            }}
            onChange={(e) => {
              const nextRaw = e.target.value;
              setDraft(nextRaw);
              const parsed = Number(nextRaw.trim().replace(',', '.'));
              if (nextRaw.trim() !== '' && Number.isFinite(parsed)) {
                onChange(Math.min(Math.max(parsed, min), max));
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                handleStep(step);
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                handleStep(-step);
              }
            }}
            className="h-8 w-20 bg-transparent px-1.5 text-right text-sm font-medium text-[var(--adw-text)] tabular-nums focus:outline-none"
          />
          <button
            type="button"
            onClick={() => handleStep(step)}
            aria-label={`Aumentar ${stripMathMarkup(label)}`}
            className="flex h-8 w-8 items-center justify-center text-[var(--adw-text-muted)] transition-colors hover:bg-[var(--adw-control-hover)] hover:text-[var(--adw-text)] focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
        <span className="w-11 shrink-0 text-xs font-medium text-[var(--adw-text-muted)]">
          {unit ? <MathText text={unit} /> : ''}
        </span>
      </div>
    </div>
  );
}

interface SelectRowProps<T extends string> {
  label: string;
  subtitle?: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (next: T) => void;
}

export function SelectRow<T extends string>({
  label,
  subtitle,
  value,
  options,
  onChange,
}: SelectRowProps<T>) {
  const selectId = useId();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
      <label htmlFor={selectId} className="min-w-0 flex-1 cursor-pointer">
        <span className="block text-sm font-medium text-[var(--adw-text)]">
          <MathText text={label} />
        </span>
        {subtitle && (
          <span className="block text-xs text-[var(--adw-text-muted)]">
            <MathText text={subtitle} />
          </span>
        )}
      </label>
      <select
        id={selectId}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="h-9 max-w-[230px] rounded-[6px] border border-[var(--adw-border)] bg-[var(--adw-window-bg)] px-2.5 text-sm font-medium text-[var(--adw-text)] focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)]"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {stripMathMarkup(opt.label)}
          </option>
        ))}
      </select>
    </div>
  );
}

interface SwitchRowProps {
  label: string;
  subtitle?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

export function SwitchRow({
  label,
  subtitle,
  checked,
  onChange,
}: SwitchRowProps) {
  const switchId = useId();
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5">
      <label htmlFor={switchId} className="min-w-0 flex-1 cursor-pointer">
        <span className="block text-sm font-medium text-[var(--adw-text)]">
          <MathText text={label} />
        </span>
        {subtitle && (
          <span className="block text-xs text-[var(--adw-text-muted)]">
            <MathText text={subtitle} />
          </span>
        )}
      </label>
      <button
        id={switchId}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--adw-accent)] ${
          checked
            ? 'border-[var(--adw-accent)] bg-[var(--adw-accent)]'
            : 'border-[var(--adw-border)] bg-[var(--adw-control-bg)]'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5.5' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export function SegmentedRow<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (next: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
      <span className="text-sm font-medium text-[var(--adw-text)]">
        <MathText text={label} />
      </span>
      <div
        role="group"
        aria-label={stripMathMarkup(label)}
        className="inline-flex rounded-[6px] border border-[var(--adw-border)] bg-[var(--adw-window-bg)] p-0.5"
      >
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`rounded-[5px] px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)] ${
                active
                  ? 'bg-[var(--adw-card-bg)] text-[var(--adw-text)] shadow-xs'
                  : 'text-[var(--adw-text-muted)] hover:text-[var(--adw-text)]'
              }`}
            >
              <MathText text={opt.label} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ValidationBanners({
  messages,
}: {
  messages: ValidationMessage[];
}) {
  if (messages.length === 0) return null;

  return (
    <div className="space-y-2" aria-live="polite">
      {messages.map((msg) => {
        const isError = msg.severity === 'error';
        const isWarn = msg.severity === 'warning';
        const borderCls = isError
          ? 'border-[#e01b24]/40 bg-[#e01b24]/10 text-[#b5121b] dark:text-[#ff9c94]'
          : isWarn
            ? 'border-[#e5a50a]/50 bg-[#e5a50a]/12 text-[#855a00] dark:text-[#f8e45c]'
            : 'border-[var(--adw-accent)]/35 bg-[var(--adw-accent-soft)] text-[var(--adw-text)]';
        const Icon = isError ? XCircle : isWarn ? AlertTriangle : Info;

        return (
          <div
            key={msg.id}
            className={`flex items-start gap-2.5 rounded-[10px] border px-3.5 py-2.5 text-sm ${borderCls}`}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-snug">
                <MathText text={msg.title} />
              </p>
              {msg.description && (
                <p className="mt-0.5 text-xs opacity-90">
                  <MathText text={msg.description} />
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ResultGroups({
  groups,
  onOpenStep,
}: {
  groups: ResultGroupData[];
  onOpenStep: (step: StepByStepInfo) => void;
}) {
  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <section key={group.id} className="space-y-2">
          <h3 className="px-1 text-sm font-semibold text-[var(--adw-text)]">
            <MathText text={group.title} />
          </h3>
          <div className="divide-y divide-[var(--adw-border-subtle)] overflow-hidden rounded-[12px] border border-[var(--adw-border)] bg-[var(--adw-card-bg)]">
            {group.rows.map((row) => {
              const statusColor =
                row.status === 'success'
                  ? 'text-[var(--adw-success)]'
                  : row.status === 'warning'
                    ? 'text-[var(--adw-warning)]'
                    : row.status === 'error'
                      ? 'text-[var(--adw-error)]'
                      : 'text-[var(--adw-text)]';

              return (
                <div
                  key={row.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5"
                >
                  <span className="min-w-0 flex-1 text-sm text-[var(--adw-text-muted)]">
                    <MathText text={row.label} />
                  </span>

                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`text-sm font-semibold tabular-nums ${statusColor}`}
                    >
                      {row.status === 'success' && (
                        <CheckCircle2
                          className="mr-1 inline h-3.5 w-3.5 align-text-bottom"
                          strokeWidth={2}
                        />
                      )}
                      <MathText text={row.value} />
                      {row.unit && (
                        <span className="ml-1 font-normal text-[var(--adw-text-muted)]">
                          <MathText text={row.unit} />
                        </span>
                      )}
                    </span>

                    {row.step && (
                      <button
                        type="button"
                        onClick={() => onOpenStep(row.step!)}
                        aria-label={`Passo a passo: ${stripMathMarkup(row.label)}`}
                        title="Ver passo a passo em KaTeX"
                        className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--adw-text-muted)] transition-colors hover:bg-[var(--adw-accent-soft)] hover:text-[var(--adw-accent)] focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)]"
                      >
                        <Info className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

const SPEED_OPTIONS = [0.25, 0.5, 1, 2, 4];

export function AnimationCardShell({
  title,
  subtitle,
  animState,
  onAnimStateChange,
  extraControls,
  children,
}: {
  title: string;
  subtitle?: string;
  animState: AnimationControlState;
  onAnimStateChange: (patch: Partial<AnimationControlState>) => void;
  extraControls?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-[12px] border border-[var(--adw-border)] bg-[var(--adw-card-bg)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--adw-border-subtle)] px-4 py-2.5">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-[var(--adw-text)]">
            <MathText text={title} />
          </h3>
          {subtitle && (
            <p className="text-xs text-[var(--adw-text-muted)]">
              <MathText text={subtitle} />
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 no-print">
          {extraControls}

          <button
            type="button"
            onClick={() => onAnimStateChange({ paused: !animState.paused })}
            aria-label={
              animState.paused ? 'Retomar animação' : 'Pausar animação'
            }
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--adw-border)] bg-[var(--adw-window-bg)] px-2.5 text-xs font-medium text-[var(--adw-text)] transition-colors hover:bg-[var(--adw-control-hover)] focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)]"
          >
            {animState.paused ? (
              <>
                <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                Retomar
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5" strokeWidth={1.75} />
                Pausar
              </>
            )}
          </button>

          <label className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--adw-border)] bg-[var(--adw-window-bg)] px-2 text-xs text-[var(--adw-text-muted)]">
            <Gauge className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="sr-only">Velocidade da animação</span>
            <select
              aria-label="Velocidade da animação"
              value={animState.speed}
              onChange={(e) =>
                onAnimStateChange({ speed: Number(e.target.value) })
              }
              className="bg-transparent font-medium text-[var(--adw-text)] focus:outline-none"
            >
              {SPEED_OPTIONS.map((spd) => (
                <option key={spd} value={spd}>
                  {spd.toString().replace('.', ',')}×
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="relative bg-[var(--adw-view-bg)] p-3">{children}</div>
    </div>
  );
}

export function ModuleTopActions({
  onResetExample,
  children,
}: {
  onResetExample: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 no-print">
      <button
        type="button"
        onClick={onResetExample}
        className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--adw-border)] bg-[var(--adw-card-bg)] px-3 py-1.5 text-xs font-medium text-[var(--adw-text)] transition-colors hover:bg-[var(--adw-control-hover)] focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)]"
      >
        <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
        Valores de exemplo
      </button>
      {children}
    </div>
  );
}

export function ModuleFooter() {
  return (
    <footer className="pt-2 text-center text-xs text-[var(--adw-text-muted)]">
      {APP_DISCLAIMER}
    </footer>
  );
}
