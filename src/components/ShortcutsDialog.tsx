import { useEffect } from 'react';
import { X } from 'lucide-react';

interface ShortcutsDialogProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { keys: '1 – 9', desc: 'Alternar entre os módulos de cálculo' },
  { keys: 'Espaço', desc: 'Pausar ou retomar a animação (fora de campos)' },
  { keys: 'Ctrl + P', desc: 'Imprimir ou salvar relatório em PDF' },
  { keys: 'Ctrl + D', desc: 'Alternar tema claro / escuro' },
  { keys: 'Esc', desc: 'Fechar diálogos e painéis abertos' },
];

export function ShortcutsDialog({ open, onClose }: ShortcutsDialogProps) {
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
      aria-labelledby="shortcuts-title"
    >
      <div
        className="w-full max-w-md rounded-[12px] border border-[var(--adw-border)] bg-[var(--adw-card-bg)] text-[var(--adw-text)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--adw-border-subtle)] px-5 py-3.5">
          <h2 id="shortcuts-title" className="text-base font-semibold">
            Atalhos de teclado
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar atalhos de teclado"
            className="flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--adw-text-muted)] transition-colors hover:bg-[var(--adw-control-hover)] hover:text-[var(--adw-text)] focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="divide-y divide-[var(--adw-border-subtle)] p-2">
          {SHORTCUTS.map((item) => (
            <div
              key={item.keys}
              className="flex items-center justify-between gap-4 px-3 py-2.5 text-sm"
            >
              <span className="text-[var(--adw-text)]">{item.desc}</span>
              <kbd className="shrink-0 rounded-[6px] border border-[var(--adw-border)] bg-[var(--adw-window-bg)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--adw-text-muted)]">
                {item.keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
