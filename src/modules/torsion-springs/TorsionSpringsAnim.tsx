import { useEffect, useRef, useState } from 'react';
import type { AnimationControlState } from '../types';
import type { TorsionSpringParams, TorsionSpringResult } from './calc';
import { formatNumber } from '../../utils/format';
import { SvgMathText } from '../../components/MathText';

interface TorsionSpringsAnimProps {
  params: TorsionSpringParams;
  result: TorsionSpringResult;
  animState: AnimationControlState;
}

export function TorsionSpringsAnim({
  params,
  result,
  animState,
}: TorsionSpringsAnimProps) {
  const [phase, setPhase] = useState(0); // 0..1 entre M_min e M_max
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
        s.t = (s.t + 2.0 * anim.speed * dt) % (Math.PI * 2);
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

  const cx = 140;
  const cy = 122;
  const outerR = 46;
  const mandrelR = result.valid
    ? Math.min(outerR - 6, Math.max(10, (params.mandrelDiamMm / Math.max(1, result.dMeanMm)) * outerR))
    : 28;
  const thetaMin = result.valid ? result.thetaMinDeg : 10;
  const thetaMax = result.valid ? Math.min(130, result.thetaMaxDeg) : 45;
  const currentDeg = thetaMin + (thetaMax - thetaMin) * phase;
  const armLen = Math.min(72, Math.max(42, params.arm1Mm * 2.1));

  const mandrelTight = result.valid && result.mandrelClearanceMm <= 0;

  return (
    <svg
      viewBox="0 0 420 248"
      className="h-auto w-full select-none"
      role="img"
      aria-label="Animação da mola de torção com mandril interno, braços e deflexão angular"
      data-testid="torsion-springs-svg"
    >
      {/* Mandril interno */}
      <circle
        cx={cx}
        cy={cy}
        r={mandrelR}
        fill="var(--adw-border)"
        fillOpacity="0.45"
        stroke={mandrelTight ? '#e01b24' : 'var(--adw-text-muted)'}
        strokeWidth="1.5"
      />
      <text
        x={cx}
        y={cy + 4}
        textAnchor="middle"
        className="fill-[var(--adw-text-muted)] text-[10px]"
      >
        Mandril
      </text>

      {/* Espiras concêntricas (efeito visual de aperto radial sob carga) */}
      {[0, 1, 2].map((ring) => {
        const r = outerR - ring * 4 - phase * 3.5;
        return (
          <circle
            key={ring}
            cx={cx}
            cy={cy}
            r={Math.max(mandrelR + 2, r)}
            fill="none"
            stroke="#3584e4"
            strokeWidth="3"
            strokeOpacity={0.85 - ring * 0.2}
          />
        );
      })}

      {/* Braço fixo inferior tangente (l2) */}
      <line
        x1={cx - outerR + 1}
        y1={cy}
        x2={cx - outerR + 1}
        y2={cy + 66}
        stroke="#26a269"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <rect x={cx - outerR - 14} y={cy + 62} width="28" height="7" rx="2" fill="var(--adw-text-muted)" />

      {/* Referência inicial (θ = 0°) */}
      <line
        x1={cx}
        y1={cy - outerR + 1}
        x2={cx + armLen * 0.85}
        y2={cy - outerR + 1}
        stroke="var(--adw-text-muted)"
        strokeWidth="1.2"
        strokeDasharray="3 3"
      />

      {/* Braço móvel tangente rotacionando com θ */}
      <g transform={`translate(${cx} ${cy}) rotate(${currentDeg.toFixed(1)})`}>
        <line
          x1="0"
          y1={-outerR + 1}
          x2={armLen}
          y2={-outerR + 1}
          stroke="#3584e4"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx={armLen} cy={-outerR + 1} r="4.5" fill="#e01b24" />
      </g>

      {/* Painel direito */}
      <g transform="translate(234 44)">
        <rect
          x="0"
          y="0"
          width="168"
          height="150"
          rx="10"
          fill="var(--adw-card-bg)"
          stroke="var(--adw-border)"
        />
        <text x="14" y="24" className="fill-[var(--adw-text-muted)] text-[10px]">
          Deflexão angular (θ)
        </text>
        <text x="14" y="43" className="fill-[#3584e4] text-[14px] font-bold tabular-nums">
          {formatNumber(currentDeg, { maxDecimals: 1 })}°
        </text>

        <text x="14" y="68" className="fill-[var(--adw-text-muted)] text-[10px]">
          Tensão máx. fibra interna
        </text>
        <text x="14" y="85" className="fill-[var(--adw-text)] text-[12px] font-bold tabular-nums">
          {result.valid ? `${formatNumber(result.sigmaMaxMpa, { maxDecimals: 1 })} MPa` : '—'}
        </text>

        <text x="14" y="108" className="fill-[var(--adw-text-muted)] text-[10px]">
          <SvgMathText text="Folga no mandril (D_{i}' − D_{m})" />
        </text>
        <text
          x="14"
          y="126"
          fill={mandrelTight ? '#e01b24' : '#26a269'}
          className="text-[12px] font-bold tabular-nums"
        >
          {result.valid ? `${formatNumber(result.mandrelClearanceMm, { maxDecimals: 2 })} mm` : '—'}
        </text>
      </g>

      <text
        x="210"
        y="236"
        textAnchor="middle"
        className="fill-[var(--adw-text)] text-[11px] font-medium tabular-nums"
      >
        <SvgMathText
          text={
            result.valid
              ? `k' = ${formatNumber(result.kNmmPerTurn, { maxDecimals: 1 })} N·mm/volta · θ_{máx} = ${formatNumber(result.thetaMaxDeg, { maxDecimals: 1 })}° · n = ${formatNumber(result.nSafety, { maxDecimals: 2 })}`
              : 'Parâmetros inválidos'
          }
        />
      </text>
    </svg>
  );
}
