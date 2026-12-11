import { useEffect, useRef, useState } from 'react';
import type { AnimationControlState } from '../types';
import type { ShaftParams, ShaftResult } from './calc';
import { formatNumber } from '../../utils/format';
import { SvgMathText } from '../../components/MathText';

interface ShaftsAnimProps {
  params: ShaftParams;
  result: ShaftResult;
  animState: AnimationControlState;
}

export function ShaftsAnim({ params, result, animState }: ShaftsAnimProps) {
  const [rotPhase, setRotPhase] = useState(0);
  const stateRef = useRef({ theta: 0, lastTs: 0, uiAccum: 0 });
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
        s.theta = (s.theta + 2.4 * anim.speed * dt) % (Math.PI * 2);
        s.uiAccum += dt;
        if (s.uiAccum >= 0.04) {
          s.uiAccum = 0;
          setRotPhase(s.theta);
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const dEval = result.valid ? result.dEvaluatedMm : params.adoptedDiamMm;
  const rSmall = Math.min(34, Math.max(12, (dEval / 45) * 26));
  const rStep = Math.min(48, rSmall * 1.42);
  const cy = 118;

  // Ponto na superfície em rotação mostrando alternância flexional +σ / -σ
  const fiberOffset = Math.sin(rotPhase) * rSmall * 0.85;
  const stressColor =
    fiberOffset >= 0 ? '#e01b24' : '#3584e4';
  const yieldSafe = result.valid && result.nYield >= 1.2 && result.nGoodman >= 1;

  return (
    <svg
      viewBox="0 0 420 245"
      className="h-auto w-full select-none"
      role="img"
      aria-label="Animação do eixo escalonado sob flexo-torção alternada e concentração de tensão no adoçamento"
      data-testid="shafts-svg"
    >
      {/* Mancais A e B */}
      <g>
        <polygon points="46,162 34,182 58,182" fill="var(--adw-border)" stroke="var(--adw-text-muted)" strokeWidth="1.2" />
        <polygon points="374,162 362,182 386,182" fill="var(--adw-border)" stroke="var(--adw-text-muted)" strokeWidth="1.2" />
        <text x="46" y="196" textAnchor="middle" className="fill-[var(--adw-text-muted)] text-[10px]">
          Mancal A
        </text>
        <text x="374" y="196" textAnchor="middle" className="fill-[var(--adw-text-muted)] text-[10px]">
          Mancal B
        </text>
      </g>

      {/* Linha de centro */}
      <line
        x1="28"
        y1={cy}
        x2="392"
        y2={cy}
        stroke="var(--adw-text-muted)"
        strokeWidth="1"
        strokeDasharray="8 4 2 4"
      />

      {/* Eixo escalonado */}
      <rect
        x="42"
        y={cy - rSmall}
        width="102"
        height={rSmall * 2}
        rx="2"
        fill="#3584e4"
        fillOpacity="0.18"
        stroke="#3584e4"
        strokeWidth="1.6"
      />
      <rect
        x="144"
        y={cy - rStep}
        width="132"
        height={rStep * 2}
        rx="3"
        fill="#3584e4"
        fillOpacity="0.24"
        stroke="#3584e4"
        strokeWidth="1.8"
      />
      <rect
        x="276"
        y={cy - rSmall}
        width="102"
        height={rSmall * 2}
        rx="2"
        fill="#3584e4"
        fillOpacity="0.18"
        stroke="#3584e4"
        strokeWidth="1.6"
      />

      {/* Marcador de rotação e concentração de tensão no ombro crítico */}
      <circle
        cx="144"
        cy={cy - rSmall}
        r="5.5"
        fill="none"
        stroke="#e5a50a"
        strokeWidth="1.8"
      />
      <circle
        cx="144"
        cy={cy + rSmall}
        r="5.5"
        fill="none"
        stroke="#e5a50a"
        strokeWidth="1.8"
      />
      <text
        x="144"
        y={cy - rStep - 12}
        textAnchor="middle"
        className="fill-[#b58300] dark:fill-[#f8e45c] text-[10px] font-semibold"
      >
        <SvgMathText text={`Ombro crítico (K_{f} = ${formatNumber(params.kf, { maxDecimals: 2 })})`} />
      </text>

      {/* Fibra girante na seção crítica */}
      <line
        x1="70"
        y1={cy + fiberOffset}
        x2="138"
        y2={cy + fiberOffset}
        stroke={stressColor}
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.85"
      />
      <circle cx="104" cy={cy + fiberOffset} r="3.5" fill={stressColor} />

      {/* Momento fletor M */}
      <path
        d={`M 192 ${cy - rStep - 24} L 210 ${cy - rStep - 6} L 228 ${cy - rStep - 24}`}
        fill="none"
        stroke="#e01b24"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <text
        x="210"
        y={cy - rStep - 30}
        textAnchor="middle"
        className="fill-[#e01b24] text-[10px] font-bold tabular-nums"
      >
        <SvgMathText text={`M_{a} = ${formatNumber(params.maNm, { maxDecimals: 0 })} N·m · T_{m} = ${formatNumber(params.tmNm, { maxDecimals: 0 })} N·m`} />
      </text>

      {/* Cota do diâmetro avaliado */}
      <line
        x1="316"
        y1={cy - rSmall}
        x2="316"
        y2={cy + rSmall}
        stroke="var(--adw-text)"
        strokeWidth="1.4"
      />
      <text
        x="324"
        y={cy - rSmall - 9}
        textAnchor="middle"
        className="fill-[var(--adw-text)] text-[11px] font-bold tabular-nums"
      >
        d = {result.valid ? `${formatNumber(dEval, { maxDecimals: 1 })} mm` : '—'}
      </text>

      <text
        x="210"
        y="232"
        textAnchor="middle"
        fill={yieldSafe ? 'var(--adw-text)' : '#e01b24'}
        className="text-[11px] font-medium tabular-nums"
      >
        <SvgMathText
          text={
            result.valid
              ? `DE-Goodman: d = ${formatNumber(result.dGoodmanMm, { maxDecimals: 2 })} mm (n = ${formatNumber(result.nGoodman, { maxDecimals: 2 })}) · Escoamento n_{y} = ${formatNumber(result.nYield, { maxDecimals: 2 })}`
              : 'Parâmetros inválidos'
          }
        />
      </text>
    </svg>
  );
}
