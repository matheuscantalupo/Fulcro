import { useEffect, useMemo, useRef, useState } from 'react';
import type { AnimationControlState } from '../types';
import type { ChainParams, ChainResult } from './calc';
import { formatNumber } from '../../utils/format';
import { SvgMathText } from '../../components/MathText';

interface ChainsAnimProps {
  params: ChainParams;
  result: ChainResult;
  animState: AnimationControlState;
}

function buildSprocketPolygon(
  z: number,
  rPitch: number,
  pitchPx: number
): string {
  const teeth = Math.max(6, Math.min(90, Math.round(z)));
  const rOuter = rPitch + pitchPx * 0.28;
  const rRoot = Math.max(4, rPitch - pitchPx * 0.32);
  const pts: string[] = [];

  for (let i = 0; i < teeth; i++) {
    const aCenter = (i * 2 * Math.PI) / teeth;
    const dStep = (2 * Math.PI) / teeth;
    const a0 = aCenter - dStep * 0.32;
    const a1 = aCenter - dStep * 0.13;
    const a2 = aCenter + dStep * 0.13;
    const a3 = aCenter + dStep * 0.32;

    pts.push(
      `${(rRoot * Math.cos(a0)).toFixed(2)},${(rRoot * Math.sin(a0)).toFixed(2)}`
    );
    pts.push(
      `${(rOuter * Math.cos(a1)).toFixed(2)},${(rOuter * Math.sin(a1)).toFixed(2)}`
    );
    pts.push(
      `${(rOuter * Math.cos(a2)).toFixed(2)},${(rOuter * Math.sin(a2)).toFixed(2)}`
    );
    pts.push(
      `${(rRoot * Math.cos(a3)).toFixed(2)},${(rRoot * Math.sin(a3)).toFixed(2)}`
    );
  }
  return `M ${pts.join(' L ')} Z`;
}

export function ChainsAnim({ params, result, animState }: ChainsAnimProps) {
  const [travelPx, setTravelPx] = useState(0);
  const stateRef = useRef({ travel: 0, lastTs: 0, lastUiSync: 0 });
  const propsRef = useRef({ params, result, animState });
  propsRef.current = { params, result, animState };

  useEffect(() => {
    let rafId = 0;
    const tick = (ts: number) => {
      const s = stateRef.current;
      const { params: p, animState: anim } = propsRef.current;
      const dt = s.lastTs ? Math.min(0.05, (ts - s.lastTs) / 1000) : 0.016;
      s.lastTs = ts;

      if (!anim.paused && !anim.reducedMotion) {
        const pxPerSec = Math.min(180, Math.max(20, (p.n1Rpm / 900) * 65));
        s.travel += pxPerSec * anim.speed * dt;
        if (ts - s.lastUiSync >= 40) {
          s.lastUiSync = ts;
          setTravelPx(s.travel);
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const layout = useMemo(() => {
    const z1 = Math.max(6, params.z1);
    const z2 = Math.max(6, params.z2);
    const pMm = result.pitchMm;
    const d1Mm = result.valid ? result.d1Mm : pMm / Math.sin(Math.PI / z1);
    const d2Mm = result.valid ? result.d2Mm : pMm / Math.sin(Math.PI / z2);
    const cMm = result.valid
      ? Math.max((d1Mm + d2Mm) * 0.55, result.cAdjustedMm)
      : params.centerDistMm;

    const r1Mm = d1Mm / 2;
    const r2Mm = d2Mm / 2;
    const totalW = r1Mm + cMm + r2Mm + pMm * 1.4;
    const totalH = Math.max(r1Mm, r2Mm) * 2 + pMm * 1.4;
    const scale = Math.min(368 / totalW, 195 / totalH);

    const r1 = r1Mm * scale;
    const r2 = r2Mm * scale;
    const cPx = Math.max(r1 + r2 + 8, cMm * scale);
    const pitchPx = pMm * scale;

    const leftBound = 210 - (r1 + cPx + r2) * 0.5;
    const cx1 = leftBound + r1;
    const cx2 = cx1 + cPx;
    const cy = 128;

    const sinBeta = Math.min(0.94, Math.max(-0.94, (r2 - r1) / cPx));
    const cosBeta = Math.sqrt(1 - sinBeta * sinBeta);

    const nxTop = -sinBeta;
    const nyTop = -cosBeta;
    const nxBot = -sinBeta;
    const nyBot = cosBeta;

    const p1Top = { x: cx1 + r1 * nxTop, y: cy + r1 * nyTop };
    const p2Top = { x: cx2 + r2 * nxTop, y: cy + r2 * nyTop };
    const p2Bot = { x: cx2 + r2 * nxBot, y: cy + r2 * nyBot };
    const p1Bot = { x: cx1 + r1 * nxBot, y: cy + r1 * nyBot };

    const topLen = Math.hypot(p2Top.x - p1Top.x, p2Top.y - p1Top.y);
    const botLen = topLen;

    const aTop = Math.atan2(nyTop, nxTop); // (-π, 0)
    const aBot = Math.atan2(nyBot, nxBot); // (0, π)
    const sweep2 = aBot - aTop; // > 0, passa por 0 (direita)
    const sweep1 = aTop + 2 * Math.PI - aBot; // > 0, passa por π (esquerda)

    const arc2Len = r2 * sweep2;
    const arc1Len = r1 * sweep1;
    const perimeter = topLen + arc2Len + botLen + arc1Len;

    const poly1 = buildSprocketPolygon(z1, r1, pitchPx);
    const poly2 = buildSprocketPolygon(z2, r2, pitchPx);

    const lPitches = result.valid ? result.lAdoptedPitches : 60;
    const visualStep = animState.lowQuality
      ? Math.max(2, Math.ceil(lPitches / 45))
      : lPitches > 95
        ? Math.ceil(lPitches / 90)
        : 1;

    return {
      cx1,
      cx2,
      cy,
      r1,
      r2,
      pitchPx,
      p1Top,
      p2Top,
      p2Bot,
      p1Bot,
      topLen,
      arc2Len,
      botLen,
      arc1Len,
      perimeter,
      aTop,
      aBot,
      sweep2,
      sweep1,
      poly1,
      poly2,
      lPitches,
      visualStep,
    };
  }, [
    params.z1,
    params.z2,
    params.centerDistMm,
    result.valid,
    result.pitchMm,
    result.d1Mm,
    result.d2Mm,
    result.cAdjustedMm,
    result.lAdoptedPitches,
    animState.lowQuality,
  ]);

  const sampleChainPoint = (sRaw: number) => {
    const {
      perimeter,
      topLen,
      arc2Len,
      botLen,
      p1Top,
      p2Top,
      p2Bot,
      p1Bot,
      cx1,
      cx2,
      cy,
      r1,
      r2,
      aTop,
      aBot,
      sweep2,
      sweep1,
    } = layout;

    const s = ((sRaw % perimeter) + perimeter) % perimeter;
    if (s < topLen) {
      const u = s / topLen;
      return {
        x: p1Top.x + (p2Top.x - p1Top.x) * u,
        y: p1Top.y + (p2Top.y - p1Top.y) * u,
      };
    }
    const s2 = s - topLen;
    if (s2 < arc2Len) {
      const u = s2 / arc2Len;
      const ang = aTop + u * sweep2;
      return { x: cx2 + r2 * Math.cos(ang), y: cy + r2 * Math.sin(ang) };
    }
    const s3 = s2 - arc2Len;
    if (s3 < botLen) {
      const u = s3 / botLen;
      return {
        x: p2Bot.x + (p1Bot.x - p2Bot.x) * u,
        y: p2Bot.y + (p1Bot.y - p2Bot.y) * u,
      };
    }
    const s4 = s3 - botLen;
    const u = s4 / Math.max(0.001, layout.arc1Len);
    const ang = aBot + u * sweep1;
    return { x: cx1 + r1 * Math.cos(ang), y: cy + r1 * Math.sin(ang) };
  };

  // Posição dos elos ao longo da trajetória fechada
  const chainPoints: Array<{ x: number; y: number }> = [];
  const count = Math.max(6, Math.floor(layout.lPitches / layout.visualStep));
  for (let i = 0; i < count; i++) {
    const sPos = (i / count) * layout.perimeter + travelPx;
    chainPoints.push(sampleChainPoint(sPos));
  }

  const deg1 = ((travelPx / Math.max(1, layout.r1)) * 180) / Math.PI;
  const deg2 = ((travelPx / Math.max(1, layout.r2)) * 180) / Math.PI;
  const rollerR = Math.max(1.8, Math.min(4.8, layout.pitchPx * 0.24));

  return (
    <svg
      viewBox="0 0 420 260"
      className="h-auto w-full select-none"
      role="img"
      aria-label="Animação em escala das rodas dentadas e corrente de rolos"
      data-testid="chains-svg"
    >
      {/* Linha de centros */}
      <line
        x1={layout.cx1}
        y1={layout.cy}
        x2={layout.cx2}
        y2={layout.cy}
        stroke="var(--adw-border)"
        strokeDasharray="4 4"
      />

      {/* Roda motora z1 */}
      <g transform={`translate(${layout.cx1} ${layout.cy}) rotate(${deg1})`}>
        <path
          d={layout.poly1}
          fill="#3584e4"
          fillOpacity="0.22"
          stroke="#3584e4"
          strokeWidth="1.4"
        />
        <circle
          cx="0"
          cy="0"
          r={Math.max(4, layout.r1 * 0.28)}
          fill="var(--adw-view-bg)"
          stroke="var(--adw-text-muted)"
          strokeWidth="1.2"
        />
        <line
          x1="0"
          y1="0"
          x2={Math.max(5, layout.r1 * 0.48)}
          y2="0"
          stroke="#3584e4"
          strokeWidth="2"
        />
      </g>

      {/* Roda movida z2 */}
      <g transform={`translate(${layout.cx2} ${layout.cy}) rotate(${deg2})`}>
        <path
          d={layout.poly2}
          fill="#26a269"
          fillOpacity="0.2"
          stroke="#26a269"
          strokeWidth="1.4"
        />
        <circle
          cx="0"
          cy="0"
          r={Math.max(4, layout.r2 * 0.24)}
          fill="var(--adw-view-bg)"
          stroke="var(--adw-text-muted)"
          strokeWidth="1.2"
        />
        <line
          x1="0"
          y1="0"
          x2={Math.max(5, layout.r2 * 0.42)}
          y2="0"
          stroke="#26a269"
          strokeWidth="2"
        />
      </g>

      {/* Corrente de elos e rolos */}
      <g>
        {chainPoints.map((pt, idx) => {
          const next = chainPoints[(idx + 1) % chainPoints.length];
          return (
            <line
              key={`link-${idx}`}
              x1={pt.x}
              y1={pt.y}
              x2={next.x}
              y2={next.y}
              stroke="#e5a50a"
              strokeWidth={Math.max(2.2, rollerR * 1.15)}
              strokeLinecap="round"
              opacity="0.85"
            />
          );
        })}
        {chainPoints.map((pt, idx) => (
          <circle
            key={`roller-${idx}`}
            cx={pt.x}
            cy={pt.y}
            r={rollerR}
            fill="var(--adw-card-bg)"
            stroke="var(--adw-text)"
            strokeWidth="1"
          />
        ))}
      </g>

      {/* Seta de velocidade v no trecho superior */}
      <g>
        <line
          x1={(layout.p1Top.x + layout.p2Top.x) / 2 - 22}
          y1={Math.min(layout.p1Top.y, layout.p2Top.y) - 14}
          x2={(layout.p1Top.x + layout.p2Top.x) / 2 + 22}
          y2={Math.min(layout.p1Top.y, layout.p2Top.y) - 14}
          stroke="var(--adw-accent)"
          strokeWidth="2"
        />
        <polygon
          points={`${(layout.p1Top.x + layout.p2Top.x) / 2 + 25},${Math.min(layout.p1Top.y, layout.p2Top.y) - 14} ${(layout.p1Top.x + layout.p2Top.x) / 2 + 17},${Math.min(layout.p1Top.y, layout.p2Top.y) - 18} ${(layout.p1Top.x + layout.p2Top.x) / 2 + 17},${Math.min(layout.p1Top.y, layout.p2Top.y) - 10}`}
          fill="var(--adw-accent)"
        />
        <text
          x={(layout.p1Top.x + layout.p2Top.x) / 2}
          y={Math.min(layout.p1Top.y, layout.p2Top.y) - 20}
          textAnchor="middle"
          className="fill-[var(--adw-accent)] text-[10px] font-semibold tabular-nums"
        >
          v = {result.valid ? formatNumber(result.vMs, { maxDecimals: 2 }) : '—'} m/s
        </text>
      </g>

      {/* Legenda inferior */}
      <text
        x="210"
        y="246"
        textAnchor="middle"
        className="fill-[var(--adw-text)] text-[11px] font-medium tabular-nums"
      >
        <SvgMathText
          text={
            result.valid
              ? `L = ${result.lAdoptedPitches} passos · C_{aj} = ${formatNumber(result.cAdjustedMm, { maxDecimals: 1 })} mm · ${params.strands} carreira(s)`
              : 'Parâmetros inválidos'
          }
        />
      </text>
    </svg>
  );
}
