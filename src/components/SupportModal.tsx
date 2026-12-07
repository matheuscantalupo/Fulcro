import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Heart, X } from 'lucide-react';
import { buildPixPayload, DONATION_CONFIG } from '../config/donation';

interface SupportModalProps {
  open: boolean;
  onClose: () => void;
  onToast: (message: string) => void;
}

export function SupportModal({ open, onClose, onToast }: SupportModalProps) {
  const pixPayload = useMemo(() => buildPixPayload(), []);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (!open) return;
    let active = true;
    QRCode.toDataURL(pixPayload, {
      width: 220,
      margin: 2,
      color: {
        dark: '#111111',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [open, pixPayload]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast('Copiado!');
    } catch {
      onToast('Não foi possível copiar automaticamente.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-modal-title"
    >
      <div
        className="w-full max-w-xl rounded-[12px] border border-[var(--adw-border)] bg-[var(--adw-card-bg)] text-[var(--adw-text)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-[var(--adw-border-subtle)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Heart className="h-4 w-4 text-[var(--adw-accent)]" strokeWidth={1.75} />
            <h2
              id="support-modal-title"
              className="text-sm font-bold tracking-wide"
            >
              {DONATION_CONFIG.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de apoio"
            className="flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--adw-text-muted)] transition-colors hover:bg-[var(--adw-control-hover)] hover:text-[var(--adw-text)] focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="space-y-2 text-sm leading-relaxed text-[var(--adw-text-muted)]">
            <p>{DONATION_CONFIG.introPrimary}</p>
            <p>{DONATION_CONFIG.introSecondary}</p>
          </div>

          {/* Cartão interno com QR Code e dados Pix */}
          <div className="flex flex-col items-center gap-5 rounded-[12px] border border-[var(--adw-border)] bg-[var(--adw-window-bg)] p-4 sm:flex-row sm:items-stretch">
            <div className="flex shrink-0 items-center justify-center rounded-[10px] bg-white p-2.5 shadow-sm">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="QR Code Pix para apoio ao Fulcro"
                  className="h-40 w-40 rounded-[6px]"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-40 w-40 items-center justify-center rounded-[6px] bg-neutral-100 text-xs text-neutral-600">
                  Gerando QR...
                </div>
              )}
            </div>

            <div className="flex min-w-0 flex-1 flex-col justify-center space-y-3 text-sm">
              <div>
                <p className="text-xs font-medium text-[var(--adw-text-muted)]">
                  Recebedor
                </p>
                <p className="font-semibold break-words">
                  {DONATION_CONFIG.receiverFull}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[var(--adw-text-muted)]">
                  Chave Pix
                </p>
                <p className="font-mono text-xs break-all text-[var(--adw-text)] select-all">
                  {DONATION_CONFIG.pixKey}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[var(--adw-text-muted)]">
                  Cidade
                </p>
                <p className="font-medium">{DONATION_CONFIG.city}</p>
              </div>
            </div>
          </div>

          {/* Botões lado a lado */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => copyText(DONATION_CONFIG.pixKey)}
              className="inline-flex items-center justify-center gap-2 rounded-[6px] border border-[var(--adw-border)] bg-[var(--adw-control-bg)] px-4 py-2 text-sm font-medium text-[var(--adw-text)] transition-colors hover:bg-[var(--adw-control-hover)] focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)]"
            >
              <Copy className="h-4 w-4" strokeWidth={1.75} />
              Copiar chave Pix
            </button>
            <button
              type="button"
              onClick={() => copyText(pixPayload)}
              className="inline-flex items-center justify-center gap-2 rounded-[6px] bg-[var(--adw-accent)] px-4 py-2 text-sm font-semibold text-[var(--adw-accent-fg)] transition-colors hover:bg-[var(--adw-accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--adw-accent)]"
            >
              <Copy className="h-4 w-4" strokeWidth={1.75} />
              Copiar Pix copia e cola
            </button>
          </div>

          <p className="border-t border-[var(--adw-border-subtle)] pt-3 text-center text-xs leading-relaxed text-[var(--adw-text-muted)]">
            {DONATION_CONFIG.footer}
          </p>
        </div>
      </div>
    </div>
  );
}
