import { useEffect, useRef, useState } from 'react';
import type { AnimationControlState } from '../types';
import type { PowerScrewParams, PowerScrewResult } from './calc';
import { formatNumber } from '../../utils/format';
import { SvgMathText } from '../../components/MathText';

interface PowerScrewsAnimProps {
  params: PowerScrewParams;
  result: PowerScrewResult;
  animState: AnimationControlState;
}

export function PowerScrewsAnim({
  params,
  result,
  animState,
}: PowerScrewsAnimProps) {
  const [phase, setPhase] = useState(0); // 0..1 ciclo de subida/descida
  const stateRef = useRef({ t: 0.25, dir: 1, lastTs: 0, uiAccum: 0 });
  const propsRef = useRef({ params, animState });
  propsRef.current = { params, animState };

  useEffect(() => {
    let rafId = 0;
    const tick = (ts: number) => {
      const s = stateRef.current;
      const { params: p, animState: anim } = propsRef.current;
      const dt = s.lastTs ? Math.min(0.05, (ts - s.lastTs) / 1000) : 0.016;
      s.lastTs = ts;

      if (!anim.paused && !anim.reducedMotion) {
        const rate = Math.min(0.8, Math.max(0.15, (p.rpm / 60) * 0.3)) * anim.speed;
        s.t += s.dir * rate * dt;
        if (s.t >= 1) {
          s.t = 1;
          s.dir = -1;
        } else if (s.t <= 0) {
          s.t = 0;
          s.dir = 1;
        }
        s.uiAccum += dt;
        if (s.uiAccum >= 0.04) {
          s.uiAccum = 0;
          setPhase(s.t);
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const screwCx = 148;
  const nutY = 148 - phase * 42;
  const threadSlope = params.threadType === 'square' ? 0 : params.threadType === 'acme' ? 2.5 : 2.7;

  return (
    <svg
      viewBox="0 0 420 248"
      className="h-auto w-full select-none"
      role="img"
      aria-label="Animação do parafuso de potência com deslocamento axial da porca e carga F"
      data-testid="power-screws-svg"
    >
      {/* Base / colar de escora */}
      <rect
        x="88"
        y="192"
        width="120"
        height="14"
        rx="3"
        fill="var(--adw-border)"
      />
      {/* Colarinho */}
      <rect
        x={screwCx - 30}
        y="178"
        width="60"
        height="14"
        rx="2"
        fill="#e5a50a"
        fillOpacity="0.28"
        stroke="#e5a50a"
        strokeWidth="1.5"
      />

      {/* Haste roscada do fuso */}
      <rect
        x={screwCx - 16}
        y="52"
        width="32"
        height="126"
        rx="2"
        fill="#3584e4"
        fillOpacity="0.16"
        stroke="#3584e4"
        strokeWidth="1.5"
      />

      {/* Filetes da rosca */}
      {Array.from({ length: 12 }, (_, i) => {
        const y = 60 + i * 10;
        const offset = (phase * 14) % 10;
        const yy = y + offset * 0.4;
        return (
          <path
            key={i}
            d={`M ${screwCx - 20} ${yy - threadSlope} L ${screwCx + 20} ${yy + 3 + threadSlope}`}
            stroke="#3584e4"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        );
      })}

      {/* Porca + mesa da carga F */}
      <g transform={`translate(0 ${nutY - 128})`}>
        <rect
          x={screwCx - 34}
          y="108"
          width="68"
          height="32"
          rx="4"
          fill="#26a269"
          fillOpacity="0.24"
          stroke="#26a269"
          strokeWidth="1.8"
        />
        {/* Bloco de carga */}
        <rect
          x={screwCx - 44}
          y="78"
          width="88"
          height="24"
          rx="5"
          fill="var(--adw-card-bg)"
          stroke="var(--adw-text-muted)"
          strokeWidth="1.4"
        />
        <text
          x={screwCx}
          y="94"
          textAnchor="middle"
          className="fill-[var(--adw-text)] text-[11px] font-bold tabular-nums"
        >
          F = {formatNumber(params.loadKn, { maxDecimals: 2 })} kN
        </text>
        {/* Seta da carga */}
        <line
          x1={screwCx}
          y1="44"
          x2={screwCx}
          y2="72"
          stroke="#e01b24"
          strokeWidth="2.4"
        />
        <polygon points={`${screwCx},76 ${screwCx - 4.5},68 ${screwCx + 4.5},68`} fill="#e01b24" />
      </g>

      {/* Painel direito: Autotravamento + eficiência + torques */}
      <g transform="translate(236 46)">
        <rect
          x="0"
          y="0"
          width="166"
          height="148"
          rx="10"
          fill="var(--adw-card-bg)"
          stroke="var(--adw-border)"
        />
        <text x="14" y="24" className="fill-[var(--adw-text-muted)] text-[10px] font-semibold">
          Autotravamento
        </text>
        <rect
          x="14"
          y="32"
          width="138"
          height="24"
          rx="6"
          fill={result.selfLocking ? '#26a269' : '#e5a50a'}
          fillOpacity="0.16"
        />
        <text
          x="83"
          y="48"
          textAnchor="middle"
          fill={result.selfLocking ? '#26a269' : '#b58300'}
          className="text-[11px] font-bold"
        >
          <SvgMathText
            text={result.selfLocking ? 'Autotravante (T_{L} > 0)' : 'Retrocedente (não trava)'}
          />
        </text>

        <text x="14" y="78" className="fill-[var(--adw-text-muted)] text-[10px]">
          <SvgMathText text="Torque levantar (T_{R})" />
        </text>
        <text x="14" y="95" className="fill-[#3584e4] text-[13px] font-bold tabular-nums">
          {result.valid ? `${formatNumber(result.trNm, { maxDecimals: 2 })} N·m` : '—'}
        </text>

        <text x="14" y="116" className="fill-[var(--adw-text-muted)] text-[10px]">
          Eficiência mecânica (e)
        </text>
        <text x="14" y="133" className="fill-[var(--adw-text)] text-[13px] font-bold tabular-nums">
          {result.valid ? `${formatNumber(result.efficiencyPct, { maxDecimals: 1 })}%` : '—'}
        </text>
      </g>

      <text
        x="210"
        y="234"
        textAnchor="middle"
        className="fill-[var(--adw-text)] text-[11px] font-medium tabular-nums"
      >
        <SvgMathText
          text={
            result.valid
              ? `d_{m} = ${formatNumber(result.dmMm, { maxDecimals: 1 })} mm · Avanço l = ${formatNumber(result.leadMm, { maxDecimals: 1 })} mm · λ = ${formatNumber(result.helixAngleDeg, { maxDecimals: 2 })}°`
              : 'Parâmetros inválidos'
          }
        />
      </text>
    </svg>
  );
}
