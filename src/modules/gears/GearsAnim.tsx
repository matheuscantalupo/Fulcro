import { useEffect, useMemo, useRef, useState } from 'react';
import type { AnimationControlState } from '../types';
import type { GearParams, GearResult } from './calc';
import { formatNumber } from '../../utils/format';
import { MathText, SvgMathText } from '../../components/MathText';

interface GearsAnimProps {
  params: GearParams;
  result: GearResult;
  animState: AnimationControlState;
}

function buildInvoluteGearPath(
  z: number,
  rp: number,
  ra: number,
  rf: number,
  rb: number,
  phiRad: number,
  lowQuality: boolean
): string {
  const teeth = Math.max(6, Math.min(120, Math.round(z)));
  const invPhi = Math.tan(phiRad) - phiRad;
  const alphaB = Math.PI / (2 * teeth) + invPhi;
  const tMax = Math.sqrt(Math.max(0.001, (ra / rb) * (ra / rb) - 1));
  const tMin = rf > rb ? Math.sqrt((rf / rb) * (rf / rb) - 1) : 0;
  const steps = lowQuality || teeth > 55 ? 3 : 6;
  const dAngle = (Math.PI * 2) / teeth;

  const parts: string[] = [];

  for (let i = 0; i < teeth; i++) {
    const centerA = i * dAngle;
    const prevToothA = centerA - dAngle / 2;

    // Ponto inicial na raiz antes do flanco esquerdo
    const startAngle = centerA - alphaB - 0.14 * dAngle;
    const rootX0 = rf * Math.cos(Math.max(prevToothA, startAngle));
    const rootY0 = rf * Math.sin(Math.max(prevToothA, startAngle));
    if (i === 0) {
      parts.push(`M ${rootX0.toFixed(2)} ${rootY0.toFixed(2)}`);
    } else {
      parts.push(`L ${rootX0.toFixed(2)} ${rootY0.toFixed(2)}`);
    }

    // Flanco esquerdo (subindo da base até a cabeça)
    for (let s = 0; s <= steps; s++) {
      const t = tMin + ((tMax - tMin) * s) / steps;
      const r = Math.max(rf, rb * Math.sqrt(1 + t * t));
      const invT = t - Math.atan(t);
      const a = centerA - (alphaB - invT);
      parts.push(`L ${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`);
    }

    // Flanco direito (descendo da cabeça até a base)
    for (let s = steps; s >= 0; s--) {
      const t = tMin + ((tMax - tMin) * s) / steps;
      const r = Math.max(rf, rb * Math.sqrt(1 + t * t));
      const invT = t - Math.atan(t);
      const a = centerA + (alphaB - invT);
      parts.push(`L ${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`);
    }

    const endAngle = centerA + alphaB + 0.14 * dAngle;
    const nextToothA = centerA + dAngle / 2;
    const rootX1 = rf * Math.cos(Math.min(nextToothA, endAngle));
    const rootY1 = rf * Math.sin(Math.min(nextToothA, endAngle));
    parts.push(`L ${rootX1.toFixed(2)} ${rootY1.toFixed(2)}`);
  }

  parts.push('Z');
  return parts.join(' ');
}

export function GearsAnim({ params, result, animState }: GearsAnimProps) {
  const gear1GroupRef = useRef<SVGGElement>(null);
  const gear2GroupRef = useRef<SVGGElement>(null);
  const [showCircles, setShowCircles] = useState(true);
  const [showLineOfAction, setShowLineOfAction] = useState(true);

  const stateRef = useRef({ angle1: 0, lastTs: 0 });
  const propsRef = useRef({ params, result, animState });
  propsRef.current = { params, result, animState };

  const geometry = useMemo(() => {
    const z1 = Math.max(6, Math.round(params.z1));
    const z2 = Math.max(6, Math.round(params.z2));
    const m = Math.max(0.5, params.moduleMm);
    const phiRad = (params.phiDeg * Math.PI) / 180;

    const rp1Mm = (m * z1) / 2;
    const rp2Mm = (m * z2) / 2;
    const ra1Mm = (m * (z1 + 2)) / 2;
    const ra2Mm = (m * (z2 + 2)) / 2;
    const rf1Mm = Math.max(m * 0.5, (m * (z1 - 2.5)) / 2);
    const rf2Mm = Math.max(m * 0.5, (m * (z2 - 2.5)) / 2);
    const rb1Mm = rp1Mm * Math.cos(phiRad);
    const rb2Mm = rp2Mm * Math.cos(phiRad);

    const totalWidthMm = ra1Mm + rp1Mm + rp2Mm + ra2Mm;
    const maxH = Math.max(ra1Mm, ra2Mm) * 2;
    const scale = Math.min(355 / totalWidthMm, 210 / maxH);

    const rp1 = rp1Mm * scale;
    const rp2 = rp2Mm * scale;
    const ra1 = ra1Mm * scale;
    const ra2 = ra2Mm * scale;
    const rf1 = rf1Mm * scale;
    const rf2 = rf2Mm * scale;
    const rb1 = rb1Mm * scale;
    const rb2 = rb2Mm * scale;

    const aPx = rp1 + rp2;
    const leftEdge = 210 - (ra1Mm + rp1Mm + rp2Mm + ra2Mm) * scale * 0.5;
    const cx1 = leftEdge + ra1;
    const cx2 = cx1 + aPx;
    const cy = 132;
    const pitchX = cx1 + rp1;

    const path1 = buildInvoluteGearPath(
      z1,
      rp1,
      ra1,
      rf1,
      rb1,
      phiRad,
      Boolean(animState.lowQuality)
    );
    const path2 = buildInvoluteGearPath(
      z2,
      rp2,
      ra2,
      rf2,
      rb2,
      phiRad,
      Boolean(animState.lowQuality)
    );

    // Linha de ação passando pelo ponto primitivo (pitchX, cy) inclinada de φ
    const lineHalf = Math.min(95, (ra1 + ra2) * 0.55);
    const lx1 = pitchX - lineHalf * Math.sin(phiRad);
    const ly1 = cy - lineHalf * Math.cos(phiRad);
    const lx2 = pitchX + lineHalf * Math.sin(phiRad);
    const ly2 = cy + lineHalf * Math.cos(phiRad);

    return {
      z1,
      z2,
      phiRad,
      cx1,
      cx2,
      cy,
      pitchX,
      rp1,
      rp2,
      ra1,
      ra2,
      rf1,
      rf2,
      rb1,
      rb2,
      path1,
      path2,
      lx1,
      ly1,
      lx2,
      ly2,
    };
  }, [params.z1, params.z2, params.moduleMm, params.phiDeg, animState.lowQuality]);

  const baseAngle2Deg = 180 + 180 / geometry.z2;

  useEffect(() => {
    let rafId = 0;
    const tick = (ts: number) => {
      const s = stateRef.current;
      const { params: p, animState: anim } = propsRef.current;
      const dt = s.lastTs ? Math.min(0.05, (ts - s.lastTs) / 1000) : 0.016;
      s.lastTs = ts;

      if (!anim.paused && !anim.reducedMotion) {
        const degPerSec = Math.min(180, Math.max(18, (p.n1Rpm / 1200) * 48));
        s.angle1 = (s.angle1 + degPerSec * anim.speed * dt) % 360;
      }

      const a2 = -s.angle1 * (geometry.z1 / geometry.z2) + baseAngle2Deg;
      if (gear1GroupRef.current) {
        gear1GroupRef.current.setAttribute(
          'transform',
          `translate(${geometry.cx1} ${geometry.cy}) rotate(${s.angle1.toFixed(2)})`
        );
      }
      if (gear2GroupRef.current) {
        gear2GroupRef.current.setAttribute(
          'transform',
          `translate(${geometry.cx2} ${geometry.cy}) rotate(${a2.toFixed(2)})`
        );
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [geometry.cx1, geometry.cx2, geometry.cy, geometry.z1, geometry.z2, baseAngle2Deg]);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3 px-1 text-xs no-print">
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--adw-text-muted)]">
          <input
            type="checkbox"
            checked={showCircles}
            onChange={(e) => setShowCircles(e.target.checked)}
            className="accent-[var(--adw-accent)]"
          />
          Círculos primitivo / base / cabeça / raiz
        </label>
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--adw-text-muted)]">
          <input
            type="checkbox"
            checked={showLineOfAction}
            onChange={(e) => setShowLineOfAction(e.target.checked)}
            className="accent-[var(--adw-accent)]"
          />
          <MathText text="Linha de ação e forças W_{t} / W_{r}" />
        </label>
      </div>

      <svg
        viewBox="0 0 420 268"
        className="h-auto w-full select-none"
        role="img"
        aria-label="Animação em escala do par de engrenagens cilíndricas de dentes retos com perfil evolvente"
        data-testid="gears-svg"
      >
        {/* Pinhão (z1) */}
        <g
          ref={gear1GroupRef}
          transform={`translate(${geometry.cx1} ${geometry.cy}) rotate(0)`}
        >
          <path
            d={geometry.path1}
            fill="#3584e4"
            fillOpacity="0.22"
            stroke="#3584e4"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle
            cx="0"
            cy="0"
            r={Math.max(4, geometry.rf1 * 0.28)}
            fill="var(--adw-view-bg)"
            stroke="var(--adw-text-muted)"
            strokeWidth="1.4"
          />
          <line
            x1="0"
            y1="0"
            x2={Math.max(5, geometry.rf1 * 0.45)}
            y2="0"
            stroke="#3584e4"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>

        {/* Coroa (z2) */}
        <g
          ref={gear2GroupRef}
          transform={`translate(${geometry.cx2} ${geometry.cy}) rotate(${baseAngle2Deg})`}
        >
          <path
            d={geometry.path2}
            fill="#26a269"
            fillOpacity="0.2"
            stroke="#26a269"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle
            cx="0"
            cy="0"
            r={Math.max(4, geometry.rf2 * 0.25)}
            fill="var(--adw-view-bg)"
            stroke="var(--adw-text-muted)"
            strokeWidth="1.4"
          />
          <line
            x1="0"
            y1="0"
            x2={Math.max(5, geometry.rf2 * 0.42)}
            y2="0"
            stroke="#26a269"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>

        {/* Círculos de referência opcionais */}
        {showCircles && (
          <g fill="none" strokeDasharray="3 3" opacity="0.72">
            {/* Primitivos */}
            <circle
              cx={geometry.cx1}
              cy={geometry.cy}
              r={geometry.rp1}
              stroke="#e5a50a"
              strokeWidth="1.2"
            />
            <circle
              cx={geometry.cx2}
              cy={geometry.cy}
              r={geometry.rp2}
              stroke="#e5a50a"
              strokeWidth="1.2"
            />
            {/* Base */}
            <circle
              cx={geometry.cx1}
              cy={geometry.cy}
              r={geometry.rb1}
              stroke="var(--adw-text-muted)"
              strokeWidth="0.9"
            />
            <circle
              cx={geometry.cx2}
              cy={geometry.cy}
              r={geometry.rb2}
              stroke="var(--adw-text-muted)"
              strokeWidth="0.9"
            />
            {/* Cabeça e Raiz */}
            <circle
              cx={geometry.cx1}
              cy={geometry.cy}
              r={geometry.ra1}
              stroke="#3584e4"
              strokeWidth="0.7"
              opacity="0.45"
            />
            <circle
              cx={geometry.cx2}
              cy={geometry.cy}
              r={geometry.ra2}
              stroke="#26a269"
              strokeWidth="0.7"
              opacity="0.45"
            />
            <circle
              cx={geometry.cx1}
              cy={geometry.cy}
              r={geometry.rf1}
              stroke="var(--adw-text-muted)"
              strokeWidth="0.7"
              opacity="0.45"
            />
            <circle
              cx={geometry.cx2}
              cy={geometry.cy}
              r={geometry.rf2}
              stroke="var(--adw-text-muted)"
              strokeWidth="0.7"
              opacity="0.45"
            />
          </g>
        )}

        {/* Linha de ação, ponto de contato e vetores Wt e Wr */}
        {showLineOfAction && (
          <g>
            <line
              x1={geometry.lx1}
              y1={geometry.ly1}
              x2={geometry.lx2}
              y2={geometry.ly2}
              stroke="#e5a50a"
              strokeWidth="1.5"
              strokeDasharray="5 3"
            />
            <circle
              cx={geometry.pitchX}
              cy={geometry.cy}
              r="4.5"
              fill="#e01b24"
              stroke="#ffffff"
              strokeWidth="1.2"
            />

            <line
              x1={geometry.pitchX}
              y1={geometry.cy}
              x2={geometry.pitchX}
              y2={geometry.cy + 42}
              stroke="#e01b24"
              strokeWidth="2.2"
            />
            <polygon
              points={`${geometry.pitchX},${geometry.cy + 44} ${geometry.pitchX - 4},${geometry.cy + 36} ${geometry.pitchX + 4},${geometry.cy + 36}`}
              fill="#e01b24"
            />
            <text
              x={geometry.pitchX + 7}
              y={geometry.cy + 40}
              className="fill-[#e01b24] text-[10px] font-bold"
            >
              <SvgMathText text="W_{t}" />
            </text>

            <line
              x1={geometry.pitchX}
              y1={geometry.cy}
              x2={geometry.pitchX - 24}
              y2={geometry.cy}
              stroke="#3584e4"
              strokeWidth="2.2"
            />
            <polygon
              points={`${geometry.pitchX - 26},${geometry.cy} ${geometry.pitchX - 19},${geometry.cy - 4} ${geometry.pitchX - 19},${geometry.cy + 4}`}
              fill="#3584e4"
            />
            <text
              x={geometry.pitchX - 18}
              y={geometry.cy - 10}
              textAnchor="middle"
              className="fill-[#3584e4] text-[10px] font-bold"
            >
              <SvgMathText text="W_{r}" />
            </text>
          </g>
        )}

        {/* Legenda inferior */}
        <text
          x="210"
          y="256"
          textAnchor="middle"
          className="fill-[var(--adw-text)] text-[11px] font-medium tabular-nums"
        >
          <SvgMathText
            text={
              result.valid
                ? `Pinhão z_{1}=${params.z1} (${formatNumber(params.n1Rpm, { maxDecimals: 0 })} rpm) · Coroa z_{2}=${params.z2} (${formatNumber(result.n2Rpm, { maxDecimals: 1 })} rpm) · i=${formatNumber(result.ratioI, { maxDecimals: 2 })}`
                : 'Parâmetros inválidos'
            }
          />
        </text>
      </svg>
    </div>
  );
}
