/**
 * Formata números usando vírgula como separador decimal (pt-BR).
 */
export function formatPtBr(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '—';
  const fixed = value.toFixed(decimals);
  // Remove trailing zeros only if decimals > 2? Wait: consistent precision or clean trailing zeros?
  // Let's keep clean display: use pt-BR locale with minimum/maximum fraction digits when needed, or fixed.
  const [intPart, decPart] = fixed.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return decPart !== undefined ? `${formattedInt},${decPart}` : formattedInt;
}

export function formatNumber(
  value: number,
  options: { maxDecimals?: number; minDecimals?: number } = {}
): string {
  if (!Number.isFinite(value)) return '—';
  const maxDecimals = options.maxDecimals ?? 4;
  const minDecimals = options.minDecimals ?? 0;
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: minDecimals,
    maximumFractionDigits: maxDecimals,
  }).format(value);
}

export function formatLatexNum(value: number, decimals = 4): string {
  if (!Number.isFinite(value)) return '\\text{—}';
  const rounded = Number(value.toFixed(decimals));
  return rounded.toString().replace('.', '{,}');
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
