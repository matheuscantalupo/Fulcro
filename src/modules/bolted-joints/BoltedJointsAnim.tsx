import { useEffect, useRef, useState } from 'react';
import type { AnimationControlState } from '../types';
import { BOLT_SIZES, type BoltedJointParams, type BoltedJointResult } from './calc';
import { formatNumber } from '../../utils/format';
import { SvgMathText } from '../../components/MathText';

interface BoltedJointsAnimProps {
  params: BoltedJointParams;
  result: BoltedJointResult;
  animState: AnimationControlState;
}

export function BoltedJointsAnim({
  params,
  result,
  animState,
}: BoltedJointsAnimProps) {
  const [pulse, setPulse] = useState(0); // 0..1 ciclo de carga externa P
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
        s.t = (s.t + 1.8 * anim.speed * dt) % (Math.PI * 2);
        s.uiAccum += dt;
        if (s.uiAccum >= 0.04) {
          s.uiAccum = 0;
          setPulse(0.5 - 0.5 * Math.cos(s.t));
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const size = BOLT_SIZES[params.boltSize] ?? BOLT_SIZES.M12;
  const cx = 135;
  const gripH = Math.min(96, Math.max(46, params.gripLengthMm * 1.6));
  const topY = 120 - gripH / 2;
  const midY = 120;
  const botY = 120 + gripH / 2;
  const boltHalfW = Math.min(14, Math.max(6, size.dMm * 0.65));
  const coneSpread = Math.tan(Math.PI / 6) * (gripH / 2);
  const gapPx = result.separated ? 2.5 * pulse : 0;

  return (
    <svg
      viewBox="0 0 420 248"
      className="h-auto w-full select-none"
      role="img"
      aria-label="Animação em corte da junta parafusada com cone de pressão de 30 graus e divisão de carga Fb/Fm"
      data-testid="bolted-joints-svg"
    >
      {/* Placa superior e inferior */}
      <rect
        x="48"
        y={topY - gapPx}
        width="174"
        height={gripH / 2}
        rx="2"
        fill="var(--adw-border)"
        fillOpacity="0.45"
        stroke="var(--adw-text-muted)"
        strokeWidth="1.2"
      />
      <rect
        x="48"
        y={midY + gapPx}
        width="174"
        height={gripH / 2}
        rx="2"
        fill="var(--adw-border)"
        fillOpacity="0.32"
        stroke="var(--adw-text-muted)"
        strokeWidth="1.2"
      />

      {/* Cone de pressão de 30° (troncos de cone simétricos) */}
      <polygon
        points={`${cx - boltHalfW * 1.55},${topY - gapPx} ${cx + boltHalfW * 1.55},${topY - gapPx} ${cx + boltHalfW * 1.55 + coneSpread},${midY} ${cx - boltHalfW * 1.55 - coneSpread},${midY}`}
        fill="#3584e4"
        fillOpacity="0.16"
        stroke="#3584e4"
        strokeWidth="1.1"
        strokeDasharray="3 2"
      />
      <polygon
        points={`${cx - boltHalfW * 1.55 - coneSpread},${midY} ${cx + boltHalfW * 1.55 + coneSpread},${midY} ${cx + boltHalfW * 1.55},${botY + gapPx} ${cx - boltHalfW * 1.55},${botY + gapPx}`}
        fill="#3584e4"
        fillOpacity="0.16"
        stroke="#3584e4"
        strokeWidth="1.1"
        strokeDasharray="3 2"
      />

      {/* Parafuso: cabeça + haste + porca */}
      <rect
        x={cx - boltHalfW * 1.65}
        y={topY - 14 - gapPx}
        width={boltHalfW * 3.3}
        height="14"
        rx="2"
        fill="#3584e4"
        fillOpacity="0.45"
        stroke="#3584e4"
        strokeWidth="1.5"
      />
      <rect
        x={cx - boltHalfW}
        y={topY - gapPx}
        width={boltHalfW * 2}
        height={gripH + 22 + gapPx * 2}
        fill="#3584e4"
        fillOpacity="0.28"
        stroke="#3584e4"
        strokeWidth="1.5"
      />
      <rect
        x={cx - boltHalfW * 1.65}
        y={botY + gapPx}
        width={boltHalfW * 3.3}
        height="14"
        rx="2"
        fill="#26a269"
        fillOpacity="0.4"
        stroke="#26a269"
        strokeWidth="1.5"
      />

      {/* Vetores externos de tração P (pulsando com a animação) */}
      <g opacity={0.45 + 0.55 * pulse}>
        <line x1="62" y1={topY - 4} x2="62" y2={topY - 26} stroke="#e01b24" strokeWidth="2.4" />
        <polygon points={`62,${topY - 30} 58,${topY - 22} 66,${topY - 22}`} fill="#e01b24" />
        <line x1="62" y1={botY + 4} x2="62" y2={botY + 26} stroke="#e01b24" strokeWidth="2.4" />
        <polygon points={`62,${botY + 30} 58,${botY + 22} 66,${botY + 22}`} fill="#e01b24" />
        <text x="68" y={topY - 18} className="fill-[#e01b24] text-[10px] font-bold">
          P = {formatNumber(params.externalLoadKn * pulse, { maxDecimals: 1 })} kN
        </text>
      </g>

      {/* Painel direito: Divisão da rigidez C e forças instantâneas */}
      <g transform="translate(244 42)">
        <rect
          x="0"
          y="0"
          width="156"
          height="156"
          rx="10"
          fill="var(--adw-card-bg)"
          stroke="var(--adw-border)"
        />
        <text x="14" y="24" className="fill-[var(--adw-text)] text-[11px] font-semibold">
          {params.boltSize} · Classe {params.boltClass}
        </text>
        <text x="14" y="42" className="fill-[var(--adw-text-muted)] text-[10px]">
          Constante de rigidez C
        </text>
        <text x="14" y="59" className="fill-[#3584e4] text-[13px] font-bold tabular-nums">
          {result.valid ? formatNumber(result.stiffnessC, { maxDecimals: 3 }) : '—'}
        </text>

        <text x="14" y="82" className="fill-[var(--adw-text-muted)] text-[10px]">
          <SvgMathText text="Carga no parafuso (F_{b})" />
        </text>
        <text x="14" y="99" className="fill-[var(--adw-text)] text-[12px] font-bold tabular-nums">
          {result.valid
            ? `${formatNumber(result.fiKn + result.stiffnessC * params.externalLoadKn * pulse, { maxDecimals: 2 })} kN`
            : '—'}
        </text>

        <text x="14" y="120" className="fill-[var(--adw-text-muted)] text-[10px]">
          Status da junta
        </text>
        <text
          x="14"
          y="138"
          fill={result.separated ? '#e01b24' : '#26a269'}
          className="text-[11px] font-bold"
        >
          <SvgMathText
            text={
              result.separated
                ? 'Junta separada (F_{m} ≥ 0)'
                : `Comprimida (n_{0} = ${formatNumber(result.n0Separation, { maxDecimals: 2 })})`
            }
          />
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
              ? `F_{i} = ${formatNumber(result.fiKn, { maxDecimals: 2 })} kN · Torque ≈ ${formatNumber(result.torqueNm, { maxDecimals: 1 })} N·m · n_{p} = ${formatNumber(result.npYield, { maxDecimals: 2 })}`
              : 'Parâmetros inválidos'
          }
        />
      </text>
    </svg>
  );
}
