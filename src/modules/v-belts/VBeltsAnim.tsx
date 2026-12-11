import { useEffect, useMemo, useRef } from 'react';
import type { AnimationControlState } from '../types';
import type { VBeltParams, VBeltResult } from './calc';
import { formatNumber } from '../../utils/format';
import { SvgMathText } from '../../components/MathText';

interface VBeltsAnimProps {
  params: VBeltParams;
  result: VBeltResult;
  animState: AnimationControlState;
}

export function VBeltsAnim({ params, result, animState }: VBeltsAnimProps) {
  const beltRef = useRef<SVGPathElement>(null);
  const pulley1Ref = useRef<SVGGElement>(null);
  const pulley2Ref = useRef<SVGGElement>(null);

  const stateRef = useRef({ dashOffset: 0, a1: 0, lastTs: 0 });
  const propsRef = useRef({ params, result, animState });
  propsRef.current = { params, result, animState };

  const geom = useMemo(() => {
    const d1 = Math.max(20, params.d1Mm);
    const d2 = Math.max(20, params.d2Mm);
    const c = Math.max((d1 + d2) * 0.55, params.centerDistMm);
    const totalW = d1 / 2 + c + d2 / 2;
    const maxD = Math.max(d1, d2);
    const scale = Math.min(325 / totalW, 138 / maxD);
    const r1 = (d1 / 2) * scale;
    const r2 = (d2 / 2) * scale;
    const cPx = c * scale;
    const leftEdge = 210 - totalW * scale * 0.5;
    const cx1 = leftEdge + r1;
    const cx2 = cx1 + cPx;
    const cy = 118;

    const sinA = Math.min(0.95, Math.max(-0.95, (r2 - r1) / cPx));
    const cosA = Math.sqrt(1 - sinA * sinA);

    // Tangentes externas
    const t1x = cx1 - r1 * sinA;
    const t1y = cy - r1 * cosA;
    const t2x = cx2 - r2 * sinA;
    const t2y = cy - r2 * cosA;

    const b1x = cx1 - r1 * sinA;
    const b1y = cy + r1 * cosA;
    const b2x = cx2 - r2 * sinA;
    const b2y = cy + r2 * cosA;

    const beltPath = [
      `M ${t1x.toFixed(1)} ${t1y.toFixed(1)}`,
      `L ${t2x.toFixed(1)} ${t2y.toFixed(1)}`,
      `A ${r2.toFixed(1)} ${r2.toFixed(1)} 0 ${r2 >= r1 ? 1 : 0} 1 ${b2x.toFixed(1)} ${b2y.toFixed(1)}`,
      `L ${b1x.toFixed(1)} ${b1y.toFixed(1)}`,
      `A ${r1.toFixed(1)} ${r1.toFixed(1)} 0 ${r1 > r2 ? 1 : 0} 1 ${t1x.toFixed(1)} ${t1y.toFixed(1)}`,
      'Z',
    ].join(' ');

    return { cx1, cx2, cy, r1, r2, beltPath, t1x, t1y, t2x, t2y, b1x, b1y, b2x, b2y };
  }, [params.d1Mm, params.d2Mm, params.centerDistMm]);

  useEffect(() => {
    let rafId = 0;
    const tick = (ts: number) => {
      const s = stateRef.current;
      const { params: p, animState: anim } = propsRef.current;
      const dt = s.lastTs ? Math.min(0.05, (ts - s.lastTs) / 1000) : 0.016;
      s.lastTs = ts;

      if (!anim.paused && !anim.reducedMotion) {
        const degPerSec = Math.min(240, Math.max(24, (p.rpm1 / 1750) * 110));
        s.a1 = (s.a1 + degPerSec * anim.speed * dt) % 360;
        s.dashOffset = (s.dashOffset - 45 * anim.speed * dt) % 1000;
      }

      const ratio = p.d1Mm / Math.max(1, p.d2Mm);
      const a2 = s.a1 * ratio;

      if (pulley1Ref.current) {
        pulley1Ref.current.setAttribute(
          'transform',
          `translate(${geom.cx1} ${geom.cy}) rotate(${s.a1.toFixed(1)})`
        );
      }
      if (pulley2Ref.current) {
        pulley2Ref.current.setAttribute(
          'transform',
          `translate(${geom.cx2} ${geom.cy}) rotate(${a2.toFixed(1)})`
        );
      }
      if (beltRef.current) {
        beltRef.current.setAttribute('stroke-dashoffset', s.dashOffset.toFixed(1));
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [geom.cx1, geom.cx2, geom.cy]);

  return (
    <svg
      viewBox="0 0 420 245"
      className="h-auto w-full select-none"
      role="img"
      aria-label="Animação em escala da transmissão por correias em V com ramos tenso F1 e frouxo F2"
      data-testid="v-belts-svg"
    >
      {/* Polia 1 (motora) */}
      <g ref={pulley1Ref} transform={`translate(${geom.cx1} ${geom.cy})`}>
        <circle
          cx="0"
          cy="0"
          r={geom.r1}
          fill="#3584e4"
          fillOpacity="0.18"
          stroke="#3584e4"
          strokeWidth="1.6"
        />
        <line
          x1={-geom.r1 * 0.72}
          y1="0"
          x2={geom.r1 * 0.72}
          y2="0"
          stroke="#3584e4"
          strokeWidth="1.8"
        />
        <line
          x1="0"
          y1={-geom.r1 * 0.72}
          x2="0"
          y2={geom.r1 * 0.72}
          stroke="#3584e4"
          strokeWidth="1.8"
        />
        <circle cx="0" cy="0" r="4" fill="var(--adw-text)" />
      </g>

      {/* Polia 2 (movida) */}
      <g ref={pulley2Ref} transform={`translate(${geom.cx2} ${geom.cy})`}>
        <circle
          cx="0"
          cy="0"
          r={geom.r2}
          fill="#26a269"
          fillOpacity="0.18"
          stroke="#26a269"
          strokeWidth="1.6"
        />
        <line
          x1={-geom.r2 * 0.75}
          y1="0"
          x2={geom.r2 * 0.75}
          y2="0"
          stroke="#26a269"
          strokeWidth="1.8"
        />
        <line
          x1="0"
          y1={-geom.r2 * 0.75}
          x2="0"
          y2={geom.r2 * 0.75}
          stroke="#26a269"
          strokeWidth="1.8"
        />
        <circle cx="0" cy="0" r="4.5" fill="var(--adw-text)" />
      </g>

      {/* Correia base e marcadores animados */}
      <path
        d={geom.beltPath}
        fill="none"
        stroke="var(--adw-text)"
        strokeWidth="4.5"
        strokeLinejoin="round"
        strokeOpacity="0.82"
      />
      <path
        ref={beltRef}
        d={geom.beltPath}
        fill="none"
        stroke="#e5a50a"
        strokeWidth="2.5"
        strokeDasharray="6 10"
        strokeLinejoin="round"
      />

      {/* Ramo tenso F1 (inferior) e frouxo F2 (superior) */}
      <text
        x={(geom.t1x + geom.t2x) / 2}
        y={Math.min(geom.t1y, geom.t2y) - 10}
        textAnchor="middle"
        className="fill-[var(--adw-text-muted)] text-[10px] font-semibold tabular-nums"
      >
        <SvgMathText
          text={`Ramo frouxo F_{2} = ${result.valid ? `${formatNumber(result.f2N, { maxDecimals: 0 })} N` : '—'}`}
        />
      </text>
      <text
        x={(geom.b1x + geom.b2x) / 2}
        y={Math.max(geom.b1y, geom.b2y) + 16}
        textAnchor="middle"
        className="fill-[#e01b24] text-[10px] font-bold tabular-nums"
      >
        <SvgMathText
          text={`Ramo tenso F_{1} = ${result.valid ? `${formatNumber(result.f1N, { maxDecimals: 0 })} N` : '—'}`}
        />
      </text>

      <text
        x="210"
        y="232"
        textAnchor="middle"
        className="fill-[var(--adw-text)] text-[11px] font-medium tabular-nums"
      >
        <SvgMathText
          text={
            result.valid
              ? `Seção ${params.section} (${params.numBelts}×) · v = ${formatNumber(result.vMs, { maxDecimals: 1 })} m/s · θ_{1} = ${formatNumber(result.theta1Deg, { maxDecimals: 1 })}° · L_{p} = ${formatNumber(result.beltLengthMm, { maxDecimals: 0 })} mm`
              : 'Parâmetros inválidos'
          }
        />
      </text>
    </svg>
  );
}
