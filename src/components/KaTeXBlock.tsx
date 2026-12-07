import { useMemo } from 'react';
import katex from 'katex';

interface KaTeXBlockProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

export function KaTeXBlock({
  latex,
  displayMode = true,
  className = '',
}: KaTeXBlockProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return latex;
    }
  }, [latex, displayMode]);

  return (
    <div
      className={`overflow-x-auto py-1 text-[var(--adw-text)] ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
