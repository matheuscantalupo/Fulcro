import { useEffect } from 'react';
import { ExternalLink, Heart, X } from 'lucide-react';
import {
  APP_ACKNOWLEDGEMENTS,
  APP_AUTHOR,
  APP_LICENSE,
  APP_NAME,
  APP_REPO_URL,
  APP_TAGLINE,
  APP_VERSION,
} from '../config/app';
import { FulcroIcon } from './FulcroIcon';

interface AboutDialogProps {
  open: boolean;
  onClose: () => void;
  onOpenSupport: () => void;
}

export function AboutDialog({ open, onClose, onOpenSupport }: AboutDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-dialog-title"
    >
      <div
        className="w-full max-w-md rounded-[12px] border border-[var(--adw-border)] bg-[var(--adw-card-bg)] text-[var(--adw-text)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 pt-3">
          <span className="text-xs font-medium text-[var(--adw-text-muted)]">
            Sobre o {APP_NAME}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Fechar Sobre o ${APP_NAME}`}
            className="flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--adw-text-muted)] transition-colors hover:bg-[var(--adw-control-hover)] hover:text-[var(--adw-text)] focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex flex-col items-center px-6 pt-2 pb-5 text-center">
          <FulcroIcon className="mb-3 h-16 w-16 shadow-sm" />
          <h2 id="about-dialog-title" className="text-xl font-bold">
            {APP_NAME}
          </h2>
          <p className="mt-1 max-w-xs text-sm text-[var(--adw-text-muted)]">
            {APP_TAGLINE}
          </p>
          <span className="mt-2 text-xs font-medium text-[var(--adw-text-muted)] tabular-nums">
            Versão {APP_VERSION}
          </span>

          <div className="mt-5 w-full divide-y divide-[var(--adw-border-subtle)] rounded-[12px] border border-[var(--adw-border)] bg-[var(--adw-window-bg)] text-left text-sm">
            <div className="flex items-center justify-between gap-4 px-4 py-2.5">
              <span className="text-[var(--adw-text-muted)]">Desenvolvedor</span>
              <span className="text-right font-medium">{APP_AUTHOR}</span>
            </div>
            <div className="flex items-center justify-between gap-4 px-4 py-2.5">
              <span className="text-[var(--adw-text-muted)]">Licença</span>
              <span className="font-medium">{APP_LICENSE}</span>
            </div>
            <div className="flex items-center justify-between gap-4 px-4 py-2.5">
              <span className="text-[var(--adw-text-muted)]">Código-fonte</span>
              <a
                href={APP_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[var(--adw-accent)] hover:underline"
              >
                GitHub
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
              </a>
            </div>
            <div className="px-4 py-2.5">
              <p className="text-xs font-medium text-[var(--adw-text-muted)]">
                Agradecimentos
              </p>
              <ul className="mt-1 space-y-0.5 text-xs text-[var(--adw-text)]">
                {APP_ACKNOWLEDGEMENTS.map((item) => (
                  <li key={item}>· {item}</li>
                ))}
              </ul>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSupport();
            }}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-[6px] bg-[var(--adw-accent)] px-4 py-2.5 text-sm font-semibold text-[var(--adw-accent-fg)] transition-colors hover:bg-[var(--adw-accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--adw-accent)]"
          >
            <Heart className="h-4 w-4" strokeWidth={1.75} />
            Apoiar o desenvolvedor
          </button>
        </div>
      </div>
    </div>
  );
}
