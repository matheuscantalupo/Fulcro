import { useEffect, useRef, useState } from 'react';
import type { AnimationControlState } from '../types';
import type { ExtensionSpringParams, ExtensionSpringResult } from './calc';
import { formatNumber } from '../../utils/format';
import { SvgMathText } from '../../components/MathText';

interface ExtensionSpringsAnimProps {
  params: ExtensionSpringParams;
  result: ExtensionSpringResult;
  animState: AnimationControlState;
}

export function ExtensionSpringsAnim({
  params,
  result,
  animState,
}: ExtensionSpringsAnimProps) {
  const [phase, setPhase] = useState(0); // 0..1 ciclo entre Fmin e Fmax
  const stateRef = useRef({ t: 0, lastTs: 0, uiAccum: 0 });
  const propsRef = useRef({ animState });
  propsRef.current = { animState };

  useEffect(() => {
    let rafId = 0;
    const tick = (ts: number) => {
      const s = stateRef.current;
      const { animState: anim } = propsRef.current;
      const dt = s.lastTs ? Math.min(0.05, (ts - s.lastTs) / 1000) : 0.016;
      s.lastTs = ts;

      if (!anim.paused && !anim.reducedMotion) {
        s.t = (s.t + 2.1 * anim.speed * dt) % (Math.PI * 2);
        s.uiAccum += dt;
        if (s.uiAccum >= 0.04) {
          s.uiAccum = 0;
          setPhase(0.5 - 0.5 * Math.cos(s.t));
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const fCurrent = params.fMinN + (params.fMaxN - params.fMinN) * phase;
  const openRatio =
    result.valid && result.kNmm > 0
      ? Math.min(1, Math.max(0, (fCurrent - result.fiN) / Math.max(1, params.fMaxN - result.fiN)))
      : phase;
  const stretchPx = openRatio * 30;

  const cx = 140;
  const topHookY = 40;
  const bodyTop = 64;
  const bodyH = 66 + stretchPx;
  const coils = Math.min(16, Math.max(6, Math.round(params.naCoils * 0.7)));
  const halfW = Math.min(34, Math.max(18, params.cIndex * 2.6));

  const coilPath: string[] = [];
  for (let i = 0; i <= coils; i++) {
    const y0 = bodyTop + (i / coils) * bodyH;
    const yMid = bodyTop + ((i + 0.5) / coils) * bodyH;
    if (i === 0) {
      coilPath.push(`M ${cx - halfW} ${y0.toFixed(1)}`);
    }
    if (i < coils) {
      coilPath.push(
        `L ${cx + halfW} ${yMid.toFixed(1)} L ${cx - halfW} ${(bodyTop + ((i + 1) / coils) * bodyH).toFixed(1)}`
      );
    }
  }

  return (
    <svg
      viewBox="0 0 420 250"
      className="h-auto w-full select-none"
      role="img"
      aria-label="Animação da mola helicoidal de tração com ganchos, pré-tensão inicial Fi e tensões críticas"
      data-testid="extension-springs-svg"
    >
      {/* Suporte fixo superior */}
      <rect x="92" y="20" width="112" height="8" rx="2" fill="var(--adw-border)" />
      <circle cx={cx} cy="28" r="3.5" fill="var(--adw-text)" />

      {/* Gancho superior */}
      <path
        d={`M ${cx} 28 A 14 14 0 1 1 ${cx - halfW} ${bodyTop}`}
        fill="none"
        stroke="#3584e4"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx={cx} cy={topHookY + 11} r="4.5" fill="none" stroke="#e01b24" strokeWidth="1.4" />
      <text x={cx - 18} y={topHookY + 10} textAnchor="end" className="fill-[#e01b24] text-[10px] font-semibold">
        Seção A (flexão)
      </text>

      {/* Corpo de espiras */}
      <path
        d={coilPath.join(' ')}
        fill="none"
        stroke="#3584e4"
        strokeWidth="3.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* Gancho inferior e vetor de força F */}
      <path
        d={`M ${cx - halfW} ${(bodyTop + bodyH).toFixed(1)} A 14 14 0 1 0 ${cx} ${(bodyTop + bodyH + 26).toFixed(1)}`}
        fill="none"
        stroke="#3584e4"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <line
        x1={cx}
        y1={bodyTop + bodyH + 26}
        x2={cx}
        y2={bodyTop + bodyH + 46}
        stroke="#e01b24"
        strokeWidth="2.4"
      />
      <polygon
        points={`${cx},${bodyTop + bodyH + 50} ${cx - 4.5},${bodyTop + bodyH + 42} ${cx + 4.5},${bodyTop + bodyH + 42}`}
        fill="#e01b24"
      />
      <text
        x={cx + 10}
        y={bodyTop + bodyH + 44}
        className="fill-[#e01b24] text-[10px] font-bold tabular-nums"
      >
        F = {formatNumber(fCurrent, { maxDecimals: 0 })} N
      </text>

      {/* Painel direito: pré-tensão Fi e coeficientes de segurança */}
      <g transform="translate(236 44)">
        <rect
          x="0"
          y="0"
          width="166"
          height="152"
          rx="10"
          fill="var(--adw-card-bg)"
          stroke="var(--adw-border)"
        />
        <text x="14" y="24" className="fill-[var(--adw-text-muted)] text-[10px]">
          <SvgMathText text="Pré-tensão inicial (F_{i})" />
        </text>
        <text x="14" y="42" className="fill-[#3584e4] text-[13px] font-bold tabular-nums">
          {result.valid ? `${formatNumber(result.fiN, { maxDecimals: 1 })} N` : '—'}
        </text>

        <text x="14" y="66" className="fill-[var(--adw-text-muted)] text-[10px]">
          <SvgMathText text="Segurança no corpo (n_{corpo})" />
        </text>
        <text x="14" y="83" className="fill-[var(--adw-text)] text-[12px] font-bold tabular-nums">
          {result.valid ? formatNumber(result.nBody, { maxDecimals: 2 }) : '—'}
        </text>

        <text x="14" y="106" className="fill-[var(--adw-text-muted)] text-[10px]">
          <SvgMathText text="Gancho flexão (n_{A}) / torção (n_{B})" />
        </text>
        <text
          x="14"
          y="124"
          fill={
            result.valid && Math.min(result.nHookBending, result.nHookTorsion) >= 1.2
              ? '#26a269'
              : '#e5a50a'
          }
          className="text-[12px] font-bold tabular-nums"
        >
          {result.valid
            ? `${formatNumber(result.nHookBending, { maxDecimals: 2 })} / ${formatNumber(result.nHookTorsion, { maxDecimals: 2 })}`
            : '—'}
        </text>
      </g>

      <text
        x="210"
        y="238"
        textAnchor="middle"
        className="fill-[var(--adw-text)] text-[11px] font-medium tabular-nums"
      >
        <SvgMathText
          text={
            result.valid
              ? `k = ${formatNumber(result.kNmm, { maxDecimals: 2 })} N/mm · L_{0} = ${formatNumber(result.freeLengthMm, { maxDecimals: 1 })} mm · y_{máx} = ${formatNumber(result.yMaxMm, { maxDecimals: 1 })} mm`
              : 'Parâmetros inválidos'
          }
        />
      </text>
    </svg>
  );
}
