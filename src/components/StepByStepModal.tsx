import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { StepByStepInfo } from '../modules/types';
import { KaTeXBlock } from './KaTeXBlock';
import { MathText } from './MathText';

interface StepByStepModalProps {
  step: StepByStepInfo | null;
  onClose: () => void;
}

export function StepByStepModal({ step, onClose }: StepByStepModalProps) {
  useEffect(() => {
    if (!step) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [step, onClose]);

  if (!step) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="step-modal-title"
    >
      <div
        className="w-full max-w-xl rounded-[12px] border border-[var(--adw-border)] bg-[var(--adw-card-bg)] text-[var(--adw-text)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--adw-border-subtle)] px-5 py-3.5">
          <div>
            <p className="text-xs font-medium text-[var(--adw-text-muted)]">
              Passo a passo
            </p>
            <h2 id="step-modal-title" className="text-base font-semibold">
              <MathText text={step.title} />
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar passo a passo"
            className="flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--adw-text-muted)] transition-colors hover:bg-[var(--adw-control-hover)] hover:text-[var(--adw-text)] focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="overflow-x-auto rounded-[10px] border border-[var(--adw-border-subtle)] bg-[var(--adw-window-bg)] p-3.5">
            <p className="mb-1.5 text-xs font-medium text-[var(--adw-text-muted)]">
              1. Equação utilizada
            </p>
            <KaTeXBlock latex={step.equationLatex} />
          </div>

          <div className="overflow-x-auto rounded-[10px] border border-[var(--adw-border-subtle)] bg-[var(--adw-window-bg)] p-3.5">
            <p className="mb-1.5 text-xs font-medium text-[var(--adw-text-muted)]">
              2. Substituição numérica
            </p>
            <KaTeXBlock latex={step.substitutionLatex} />
          </div>

          <div className="overflow-x-auto rounded-[10px] border border-[var(--adw-accent)]/30 bg-[var(--adw-accent-soft)] p-3.5">
            <p className="mb-1.5 text-xs font-medium text-[var(--adw-accent)]">
              3. Resultado
            </p>
            <KaTeXBlock latex={step.resultLatex} />
          </div>

          {step.notes && (
            <p className="text-xs leading-relaxed text-[var(--adw-text-muted)]">
              <MathText text={step.notes} />
            </p>
          )}
        </div>

        <div className="flex justify-end border-t border-[var(--adw-border-subtle)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-[6px] bg-[var(--adw-accent)] px-4 py-1.5 text-sm font-medium text-[var(--adw-accent-fg)] transition-colors hover:bg-[var(--adw-accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--adw-accent)]"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
