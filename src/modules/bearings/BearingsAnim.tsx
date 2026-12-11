import { useEffect, useMemo, useRef } from 'react';
import type { AnimationControlState } from '../types';
import type { BearingsParams, BearingsResult } from './calc';
import { formatNumber } from '../../utils/format';
import { SvgMathText } from '../../components/MathText';

interface BearingsAnimProps {
  params: BearingsParams;
  result: BearingsResult;
  animState: AnimationControlState;
}

export function BearingsAnim({ params, result, animState }: BearingsAnimProps) {
  const cageGroupRef = useRef<SVGGElement>(null);
  const stateRef = useRef({ angle: 0, lastTs: 0 });
  const propsRef = useRef({ params, animState });
  propsRef.current = { params, animState };

  const numElements = params.bearingType === 'ball' ? 10 : 14;
  const elements = useMemo(
    () => Array.from({ length: numElements }, (_, i) => (i * 360) / numElements),
    [numElements]
  );

  useEffect(() => {
    let rafId = 0;
    const tick = (ts: number) => {
      const s = stateRef.current;
      const { params: p, animState: anim } = propsRef.current;
      const dt = s.lastTs ? Math.min(0.05, (ts - s.lastTs) / 1000) : 0.016;
      s.lastTs = ts;

      if (!anim.paused && !anim.reducedMotion) {
        // Gaiola gira a aproximadamente metade da rotação do anel interno
        const degPerSec = Math.min(200, Math.max(20, (p.rpm / 1200) * 65));
        s.angle = (s.angle + degPerSec * anim.speed * dt) % 360;
      }

      if (cageGroupRef.current) {
        cageGroupRef.current.setAttribute(
          'transform',
          `translate(145 120) rotate(${s.angle.toFixed(1)})`
        );
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const lifeRatio = result.valid
    ? Math.min(1.5, result.lnaHours / Math.max(1, params.desiredHours))
    : 0;
  const barWidth = Math.min(120, Math.max(8, (lifeRatio / 1.5) * 120));
  const barColor =
    !result.valid
      ? '#9a9996'
      : result.lnaHours >= params.desiredHours
        ? '#26a269'
        : '#e5a50a';

  return (
    <svg
      viewBox="0 0 420 250"
      className="h-auto w-full select-none"
      role="img"
      aria-label="Animação do rolamento com esferas ou rolos, carga radial e axial e barra de vida Lna"
      data-testid="bearings-svg"
    >
      {/* Zona carregada inferior */}
      <path
        d="M 88 164 A 72 72 0 0 0 202 164"
        fill="none"
        stroke="#e01b24"
        strokeOpacity="0.25"
        strokeWidth="12"
        strokeLinecap="round"
      />

      {/* Anel externo fixo */}
      <circle
        cx="145"
        cy="120"
        r="80"
        fill="none"
        stroke="var(--adw-text-muted)"
        strokeWidth="10"
        strokeOpacity="0.35"
      />
      <circle
        cx="145"
        cy="120"
        r="85"
        fill="none"
        stroke="var(--adw-text)"
        strokeWidth="1.5"
      />

      {/* Anel interno */}
      <circle
        cx="145"
        cy="120"
        r="40"
        fill="none"
        stroke="#3584e4"
        strokeWidth="9"
        strokeOpacity="0.35"
      />
      <circle
        cx="145"
        cy="120"
        r="35"
        fill="var(--adw-view-bg)"
        stroke="#3584e4"
        strokeWidth="1.6"
      />

      {/* Gaiola + elementos rolantes */}
      <g ref={cageGroupRef} transform="translate(145 120)">
        <circle
          cx="0"
          cy="0"
          r="60"
          fill="none"
          stroke="#e5a50a"
          strokeWidth="2"
          strokeDasharray="4 4"
        />
        {elements.map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x = 60 * Math.cos(rad);
          const y = 60 * Math.sin(rad);
          return params.bearingType === 'ball' ? (
            <circle
              key={deg}
              cx={x}
              cy={y}
              r="11.5"
              fill="#3584e4"
              fillOpacity="0.26"
              stroke="#3584e4"
              strokeWidth="1.6"
            />
          ) : (
            <rect
              key={deg}
              x={x - 7}
              y={y - 10}
              width="14"
              height="20"
              rx="3"
              transform={`rotate(${deg} ${x} ${y})`}
              fill="#26a269"
              fillOpacity="0.26"
              stroke="#26a269"
              strokeWidth="1.6"
            />
          );
        })}
        {/* Marcador no anel interno */}
        <line
          x1="0"
          y1="0"
          x2="33"
          y2="0"
          stroke="#3584e4"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </g>

      {/* Vetor Fr (radial) */}
      <line
        x1="145"
        y1="14"
        x2="145"
        y2="34"
        stroke="#e01b24"
        strokeWidth="2.4"
      />
      <polygon points="145,38 141,30 149,30" fill="#e01b24" />
      <text x="154" y="26" className="fill-[#e01b24] text-[10px] font-bold">
        <SvgMathText text={`F_{r} = ${formatNumber(params.frKn, { maxDecimals: 2 })} kN`} />
      </text>

      {/* Vetor Fa (axial) */}
      {params.faKn > 0 && (
        <g>
          <line
            x1="28"
            y1="120"
            x2="58"
            y2="120"
            stroke="#e5a50a"
            strokeWidth="2.4"
          />
          <polygon points="62,120 54,116 54,124" fill="#e5a50a" />
          <text x="16" y="110" className="fill-[#b58300] dark:fill-[#f8e45c] text-[10px] font-bold">
            <SvgMathText text={`F_{a} ${formatNumber(params.faKn, { maxDecimals: 1 })} kN`} />
          </text>
        </g>
      )}

      {/* Painel direito: Comparativo C vs Creq e Lna vs Meta */}
      <g transform="translate(252 62)">
        <rect
          x="0"
          y="0"
          width="146"
          height="122"
          rx="10"
          fill="var(--adw-card-bg)"
          stroke="var(--adw-border)"
        />
        <text x="14" y="24" className="fill-[var(--adw-text)] text-[11px] font-semibold">
          Vida ajustada (R = {formatNumber(params.reliabilityPct, { maxDecimals: 0 })}%)
        </text>
        <text
          x="14"
          y="46"
          className="text-[15px] font-bold tabular-nums"
          fill={barColor}
        >
          {result.valid ? `${formatNumber(result.lnaHours, { maxDecimals: 0 })} h` : '—'}
        </text>
        <text x="14" y="63" className="fill-[var(--adw-text-muted)] text-[10px]">
          Meta: {formatNumber(params.desiredHours, { maxDecimals: 0 })} h
        </text>

        <rect
          x="14"
          y="74"
          width="118"
          height="9"
          rx="4.5"
          fill="var(--adw-window-bg)"
          stroke="var(--adw-border)"
        />
        <rect
          x="14"
          y="74"
          width={Math.min(118, barWidth)}
          height="9"
          rx="4.5"
          fill={barColor}
        />

        <text x="14" y="106" className="fill-[var(--adw-text-muted)] text-[10px] tabular-nums">
          <SvgMathText
            text={`C_{cat} = ${formatNumber(params.cCatalogKn, { maxDecimals: 1 })} kN · C_{req} = ${result.valid ? formatNumber(result.cReqKn, { maxDecimals: 1 }) : '—'} kN`}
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
              ? `P = ${formatNumber(result.pEquivKn, { maxDecimals: 2 })} kN · L_{10h} = ${formatNumber(result.l10Hours, { maxDecimals: 0 })} h · a_{1} = ${formatNumber(result.a1Reliability, { maxDecimals: 3 })}`
              : 'Parâmetros inválidos'
          }
        />
      </text>
    </svg>
  );
}
