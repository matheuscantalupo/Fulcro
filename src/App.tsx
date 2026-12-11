import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isTauri } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Heart,
  Info,
  Keyboard,
  Maximize2,
  Menu,
  Minimize2,
  Minus,
  Moon,
  Printer,
  RotateCcw,
  Sun,
  X,
} from 'lucide-react';
import { APP_NAME } from './config/app';
import {
  ACTIVE_MODULES,
  MODULE_CATEGORIES,
  MODULE_REGISTRY,
} from './modules/registry';
import type {
  AnimationControlState,
  RegisteredModule,
  StepByStepInfo,
} from './modules/types';
import { FulcroIcon } from './components/FulcroIcon';
import { MathText } from './components/MathText';
import { StepByStepModal } from './components/StepByStepModal';
import { AboutDialog } from './components/AboutDialog';
import { SupportModal } from './components/SupportModal';
import { ShortcutsDialog } from './components/ShortcutsDialog';

type ThemeMode = 'light' | 'dark';
type ResizeDirection =
  | 'East'
  | 'North'
  | 'NorthEast'
  | 'NorthWest'
  | 'South'
  | 'SouthEast'
  | 'SouthWest'
  | 'West';

const RESIZE_EDGES: Array<{
  dir: ResizeDirection;
  className: string;
}> = [
  { dir: 'North', className: 'top-0 right-2 left-2 h-1 cursor-n-resize' },
  { dir: 'South', className: 'right-2 bottom-0 left-2 h-1 cursor-s-resize' },
  { dir: 'West', className: 'top-2 bottom-2 left-0 w-1 cursor-w-resize' },
  { dir: 'East', className: 'top-2 right-0 bottom-2 w-1 cursor-e-resize' },
  { dir: 'NorthWest', className: 'top-0 left-0 h-2.5 w-2.5 cursor-nw-resize' },
  { dir: 'NorthEast', className: 'top-0 right-0 h-2.5 w-2.5 cursor-ne-resize' },
  { dir: 'SouthWest', className: 'bottom-0 left-0 h-2.5 w-2.5 cursor-sw-resize' },
  { dir: 'SouthEast', className: 'right-0 bottom-0 h-2.5 w-2.5 cursor-se-resize' },
];

function detectInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem('fulcro:theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

function loadModuleParams(mod: RegisteredModule): Record<string, any> {
  try {
    const raw = localStorage.getItem(mod.storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return { ...mod.defaultParams, ...parsed };
      }
    }
  } catch {
    // ignore parse/storage errors
  }
  return { ...mod.defaultParams };
}

export default function App() {
  const inTauri = useMemo(() => {
    try {
      return isTauri();
    } catch {
      return false;
    }
  }, []);

  const [isMaximized, setIsMaximized] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(detectInitialTheme);
  const [activeModuleId, setActiveModuleId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('fulcro:active-module');
      if (saved && MODULE_REGISTRY.some((m) => m.id === saved)) return saved;
    } catch {
      // ignore
    }
    return ACTIVE_MODULES[0].id;
  });

  // Navegação empilhada em telas estreitas (< 1024px)
  const [mobileShowDetail, setMobileShowDetail] = useState(true);

  // Estado dos parâmetros de todos os módulos ativos carregado do localStorage
  const [paramsByModule, setParamsByModule] = useState<
    Record<string, Record<string, any>>
  >(() => {
    const init: Record<string, Record<string, any>> = {};
    for (const mod of ACTIVE_MODULES) {
      init[mod.id] = loadModuleParams(mod);
    }
    return init;
  });

  // Preferência de redução de movimento e hardware limitado
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
      : false
  );
  const [lowQuality] = useState<boolean>(() =>
    typeof navigator !== 'undefined' &&
    typeof navigator.hardwareConcurrency === 'number' &&
    navigator.hardwareConcurrency <= 2
  );

  const [animState, setAnimState] = useState<AnimationControlState>({
    paused: false,
    speed: 1,
    brakeApplied: true,
    reducedMotion: false,
    lowQuality,
  });

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeStep, setActiveStep] = useState<StepByStepInfo | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2400);
  }, []);

  // Integração com a janela nativa do Tauri v2 (maximizar/minimizar/fechar e redimensionamento)
  useEffect(() => {
    if (!inTauri) return;
    let active = true;
    let unlisten: (() => void) | undefined;

    const appWindow = getCurrentWindow();
    const syncMax = async () => {
      try {
        const maximized = await appWindow.isMaximized();
        if (active) setIsMaximized(maximized);
      } catch {
        // ignore
      }
    };
    syncMax();
    appWindow
      .onResized(() => {
        syncMax();
      })
      .then((fn) => {
        if (active) unlisten = fn;
        else fn();
      })
      .catch(() => {
        // ignore
      });

    return () => {
      active = false;
      unlisten?.();
    };
  }, [inTauri]);

  const handleHeaderMouseDown = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (!inTauri || e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, input, select, a, [role="menu"]')) return;
      if (e.detail === 2) {
        getCurrentWindow().toggleMaximize().catch(() => {});
      } else {
        getCurrentWindow().startDragging().catch(() => {});
      }
    },
    [inTauri]
  );

  // Sincroniza classe .dark no <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('fulcro:theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Monitora prefers-reduced-motion
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    setAnimState((prev) => ({
      ...prev,
      reducedMotion,
      paused: reducedMotion ? true : prev.paused,
    }));
  }, [reducedMotion]);

  // Fecha menu "☰" ao clicar fora
  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const activeModule = useMemo(
    () =>
      MODULE_REGISTRY.find((m) => m.id === activeModuleId) ?? ACTIVE_MODULES[0],
    [activeModuleId]
  );

  const groupedModules = useMemo(
    () =>
      MODULE_CATEGORIES.map((category) => ({
        category,
        modules: ACTIVE_MODULES.filter((m) => m.category === category),
      })).filter((g) => g.modules.length > 0),
    []
  );

  const selectModule = useCallback((id: string) => {
    setActiveModuleId(id);
    setMobileShowDetail(true);
    try {
      localStorage.setItem('fulcro:active-module', id);
    } catch {
      // ignore
    }
  }, []);

  const updateModuleParams = useCallback(
    (mod: RegisteredModule, nextParams: Record<string, any>) => {
      setParamsByModule((prev) => ({ ...prev, [mod.id]: nextParams }));
      try {
        localStorage.setItem(mod.storageKey, JSON.stringify(nextParams));
      } catch {
        // ignore
      }
    },
    []
  );

  const resetActiveModule = useCallback(() => {
    const defaults = { ...activeModule.defaultParams };
    updateModuleParams(activeModule, defaults);
    showToast('Valores de exemplo restaurados.');
  }, [activeModule, updateModuleParams, showToast]);

  const copyActiveResults = useCallback(async () => {
    if (!activeModule.buildSummaryText) return;
    const params =
      paramsByModule[activeModule.id] ?? activeModule.defaultParams;
    const text = activeModule.buildSummaryText(params);
    try {
      await navigator.clipboard.writeText(text);
      showToast('Resultados copiados!');
    } catch {
      showToast('Não foi possível copiar os resultados.');
    }
  }, [activeModule, paramsByModule, showToast]);

  // Atalhos globais de teclado
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'SELECT' ||
        target?.tagName === 'TEXTAREA';

      if (e.ctrlKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
        return;
      }

      if (inInput) return;

      if (e.key >= '1' && e.key <= '9') {
        const idx = Number(e.key) - 1;
        const targetMod = ACTIVE_MODULES[idx];
        if (targetMod) selectModule(targetMod.id);
      } else if (e.key === ' ') {
        e.preventDefault();
        setAnimState((prev) => ({ ...prev, paused: !prev.paused }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectModule]);

  const ActiveComponent = activeModule.Component;
  const activeParams =
    paramsByModule[activeModule.id] ?? activeModule.defaultParams;

  return (
    <div className="relative flex h-screen flex-col overflow-hidden bg-[var(--adw-window-bg)] text-[var(--adw-text)]">
      {/* Alças invisíveis de redimensionamento da janela sem moldura no Tauri (Linux AppImage) */}
      {inTauri &&
        !isMaximized &&
        RESIZE_EDGES.map((edge) => (
          <div
            key={edge.dir}
            aria-hidden="true"
            onMouseDown={(e) => {
              if (e.button === 0) {
                getCurrentWindow().startResizeDragging(edge.dir).catch(() => {});
              }
            }}
            className={`fixed z-50 select-none ${edge.className}`}
          />
        ))}

      {/* AdwNavigationSplitView */}
      <div className="flex min-h-0 flex-1">
        {/* Sidebar esquerda */}
        <aside
          aria-label="Módulos de elementos de máquinas"
          className={`no-print flex w-full shrink-0 flex-col border-r border-[var(--adw-border)] bg-[var(--adw-sidebar-bg)] lg:w-72 ${
            mobileShowDetail ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Header da sidebar (arrastável no Tauri) */}
          <div
            data-tauri-drag-region={inTauri ? true : undefined}
            onMouseDown={handleHeaderMouseDown}
            className="flex h-12 shrink-0 select-none items-center justify-between border-b border-[var(--adw-border)] bg-[var(--adw-header-bg)] px-4"
          >
            <div className="flex items-center gap-2.5">
              <FulcroIcon className="h-6 w-6" />
              <span className="text-sm font-bold tracking-tight">
                {APP_NAME}
              </span>
            </div>
            <span className="text-xs text-[var(--adw-text-muted)]">
              {ACTIVE_MODULES.length} módulos
            </span>
          </div>

          {/* Lista de módulos agrupada por categoria */}
          <nav className="flex-1 space-y-4 overflow-y-auto p-2.5">
            {groupedModules.map((group) => (
              <div key={group.category}>
                <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-wide text-[var(--adw-text-muted)] uppercase">
                  {group.category}
                </p>
                <ul className="space-y-0.5">
                  {group.modules.map((mod) => {
                    const Icon = mod.icon;
                    const active = mod.id === activeModule.id;
                    return (
                      <li key={mod.id}>
                        <button
                          type="button"
                          onClick={() => selectModule(mod.id)}
                          aria-current={active ? 'page' : undefined}
                          className={`flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)] ${
                            active
                              ? 'bg-[var(--adw-accent-soft)] font-semibold text-[var(--adw-accent)]'
                              : 'text-[var(--adw-text)] hover:bg-[var(--adw-control-hover)]'
                          }`}
                        >
                          <Icon
                            className="h-4 w-4 shrink-0"
                            strokeWidth={1.75}
                          />
                          <span className="min-w-0 flex-1 truncate">
                            <MathText text={mod.shortName} />
                          </span>
                          <ChevronRight
                            className="h-3.5 w-3.5 shrink-0 opacity-40 lg:hidden"
                            strokeWidth={1.75}
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          {/* Atalho discreto no rodapé da sidebar para apoiar o projeto */}
          <div className="border-t border-[var(--adw-border)] p-2.5">
            <button
              type="button"
              onClick={() => setSupportOpen(true)}
              className="flex w-full items-center justify-center gap-2 rounded-[6px] border border-[var(--adw-border)] bg-[var(--adw-card-bg)] px-3 py-2 text-xs font-semibold text-[var(--adw-text)] transition-colors hover:bg-[var(--adw-control-hover)] focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)]"
            >
              <Heart
                className="h-3.5 w-3.5 text-[var(--adw-accent)]"
                strokeWidth={1.85}
              />
              Apoiar o {APP_NAME}
            </button>
          </div>
        </aside>

        {/* Área principal (HeaderBar + conteúdo) */}
        <div
          className={`flex min-w-0 flex-1 flex-col ${
            mobileShowDetail ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* AdwHeaderBar */}
          <header
            data-tauri-drag-region={inTauri ? true : undefined}
            onMouseDown={handleHeaderMouseDown}
            className="no-print flex h-12 shrink-0 select-none items-center justify-between gap-3 border-b border-[var(--adw-border)] bg-[var(--adw-header-bg)] px-3 sm:px-4"
          >
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileShowDetail(false)}
                aria-label="Voltar para a lista de módulos"
                className="inline-flex h-8 items-center gap-1 rounded-[6px] px-2 text-xs font-medium text-[var(--adw-text)] hover:bg-[var(--adw-control-hover)] focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)] lg:hidden"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
                Módulos
              </button>
            </div>

            {/* Título do módulo ao centro */}
            <h1 className="pointer-events-none min-w-0 flex-1 truncate px-1 text-center text-sm font-bold text-[var(--adw-text)] sm:text-base">
              <MathText text={activeModule.name} />
            </h1>

            {/* Controles à direita: tema + menu ☰ + controles de janela GNOME (no Tauri) */}
            <div className="relative flex shrink-0 items-center gap-1.5" ref={menuRef}>
              <button
                type="button"
                onClick={() =>
                  setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
                }
                aria-label={
                  theme === 'dark'
                    ? 'Alternar para tema claro'
                    : 'Alternar para tema escuro'
                }
                title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
                className="flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--adw-text)] transition-colors hover:bg-[var(--adw-control-hover)] focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)]"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4" strokeWidth={1.75} />
                ) : (
                  <Moon className="h-4 w-4" strokeWidth={1.75} />
                )}
              </button>

              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="Menu principal"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--adw-text)] transition-colors hover:bg-[var(--adw-control-hover)] focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)]"
              >
                <Menu className="h-4 w-4" strokeWidth={1.75} />
              </button>

              {inTauri && (
                <div className="ml-1 flex items-center gap-1.5 border-l border-[var(--adw-border)] pl-2.5">
                  <button
                    type="button"
                    onClick={() => getCurrentWindow().minimize().catch(() => {})}
                    aria-label="Minimizar janela"
                    title="Minimizar"
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--adw-control-bg)] text-[var(--adw-text)] transition-colors hover:bg-[var(--adw-control-hover)] focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)]"
                  >
                    <Minus className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      getCurrentWindow().toggleMaximize().catch(() => {})
                    }
                    aria-label={
                      isMaximized ? 'Restaurar janela' : 'Maximizar janela'
                    }
                    title={isMaximized ? 'Restaurar' : 'Maximizar'}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--adw-control-bg)] text-[var(--adw-text)] transition-colors hover:bg-[var(--adw-control-hover)] focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)]"
                  >
                    {isMaximized ? (
                      <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.9} />
                    ) : (
                      <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.9} />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => getCurrentWindow().close().catch(() => {})}
                    aria-label="Fechar janela"
                    title="Fechar"
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--adw-control-bg)] text-[var(--adw-text)] transition-colors hover:bg-[#e01b24] hover:text-white focus-visible:outline-2 focus-visible:outline-[var(--adw-accent)]"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                </div>
              )}

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute top-10 right-0 z-40 w-60 rounded-[12px] border border-[var(--adw-border)] bg-[var(--adw-card-bg)] p-1.5 shadow-xl"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      resetActiveModule();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[6px] px-3 py-2 text-left text-sm text-[var(--adw-text)] hover:bg-[var(--adw-control-hover)]"
                  >
                    <RotateCcw className="h-4 w-4 text-[var(--adw-text-muted)]" strokeWidth={1.75} />
                    Redefinir valores de exemplo
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      copyActiveResults();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[6px] px-3 py-2 text-left text-sm text-[var(--adw-text)] hover:bg-[var(--adw-control-hover)]"
                  >
                    <Copy className="h-4 w-4 text-[var(--adw-text-muted)]" strokeWidth={1.75} />
                    Copiar resultados
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      window.print();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[6px] px-3 py-2 text-left text-sm text-[var(--adw-text)] hover:bg-[var(--adw-control-hover)]"
                  >
                    <Printer className="h-4 w-4 text-[var(--adw-text-muted)]" strokeWidth={1.75} />
                    Imprimir / salvar PDF
                  </button>

                  <div className="my-1 border-t border-[var(--adw-border-subtle)]" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setShortcutsOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[6px] px-3 py-2 text-left text-sm text-[var(--adw-text)] hover:bg-[var(--adw-control-hover)]"
                  >
                    <Keyboard className="h-4 w-4 text-[var(--adw-text-muted)]" strokeWidth={1.75} />
                    Atalhos de teclado
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setAboutOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[6px] px-3 py-2 text-left text-sm text-[var(--adw-text)] hover:bg-[var(--adw-control-hover)]"
                  >
                    <Info className="h-4 w-4 text-[var(--adw-text-muted)]" strokeWidth={1.75} />
                    Sobre o {APP_NAME}
                  </button>
                </div>
              )}
            </div>
          </header>

          {/* Conteúdo rolável do módulo */}
          <main className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="mx-auto max-w-[1260px]">
              {ActiveComponent && (
                <ActiveComponent
                  params={activeParams}
                  onChange={(next) => updateModuleParams(activeModule, next)}
                  onResetExample={resetActiveModule}
                  onOpenStepByStep={(step) => setActiveStep(step)}
                  animState={animState}
                  onAnimStateChange={(patch) =>
                    setAnimState((prev) => ({ ...prev, ...patch }))
                  }
                />
              )}
            </div>
          </main>
        </div>
      </div>

      {/* Diálogos */}
      <StepByStepModal step={activeStep} onClose={() => setActiveStep(null)} />
      <AboutDialog
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        onOpenSupport={() => setSupportOpen(true)}
      />
      <SupportModal
        open={supportOpen}
        onClose={() => setSupportOpen(false)}
        onToast={showToast}
      />
      <ShortcutsDialog
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />

      {/* Adwaita Toast */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-[10px] bg-[#1e1e1e] px-4 py-2 text-sm font-medium text-white shadow-lg dark:bg-[#383838]"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
