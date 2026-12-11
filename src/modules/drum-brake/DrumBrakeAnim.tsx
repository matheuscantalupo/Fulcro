import { useEffect, useRef, useState } from 'react';
import type { AnimationControlState } from '../types';
import type { DrumBrakeParams, DrumBrakeResult } from './calc';
import { formatNumber } from '../../utils/format';
import { SvgMathText } from '../../components/MathText';

interface DrumBrakeAnimProps {
  params: DrumBrakeParams;
  result: DrumBrakeResult;
  brakeApplied: boolean;
  animState: AnimationControlState;
}

export function DrumBrakeAnim({
  params,
  result,
  brakeApplied,
  animState,
}: DrumBrakeAnimProps) {
  const drumGroupRef = useRef<SVGGElement>(null);
  const [clamp, setClamp] = useState(brakeApplied ? 1 : 0);

  const stateRef = useRef({
    angle: 0,
    clamp: brakeApplied ? 1 : 0,
    omega: 2.2,
    lastTs: 0,
    lastUiSync: 0,
  });

  const propsRef = useRef({ brakeApplied, animState });
  propsRef.current = { brakeApplied, animState };

  const cx = 210;
  const cy = 144;

  useEffect(() => {
    let rafId = 0;
    const tick = (ts: number) => {
      const s = stateRef.current;
      const { brakeApplied: applied, animState: anim } = propsRef.current;
      const dt = s.lastTs ? Math.min(0.05, (ts - s.lastTs) / 1000) : 0.016;
      s.lastTs = ts;

      const targetClamp = applied ? 1 : 0;
      s.clamp += (targetClamp - s.clamp) * Math.min(1, dt * 8);
      const targetOmega = applied ? 0.25 : 2.1;
      s.omega += (targetOmega - s.omega) * Math.min(1, dt * 3);

      if (!anim.paused && !anim.reducedMotion) {
        s.angle = (s.angle + s.omega * anim.speed * dt * 60) % 360;
        if (drumGroupRef.current) {
          drumGroupRef.current.setAttribute(
            'transform',
            `rotate(${s.angle.toFixed(2)} ${cx} ${cy})`
          );
        }
      }

      if (Math.abs(targetClamp - s.clamp) > 0.005 && ts - s.lastUiSync >= 45) {
        s.lastUiSync = ts;
        setClamp(s.clamp);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const maxRef = Math.max(params.rMm * 1.4, params.cMm * 1.05, 65);
  const scale = 112 / maxRef;
  const rPx = Math.max(46, Math.min(96, params.rMm * scale));

  const bxPx = Math.min(rPx * 0.85, Math.max(12, Math.abs(params.bxMm) * scale));
  const byPx = Math.min(rPx * 0.85, Math.max(8, params.byMm * scale));

  const t1 = (Math.max(0, Math.min(175, params.theta1Deg)) * Math.PI) / 180;
  const t2 = (Math.max(params.theta1Deg + 5, Math.min(180, params.theta2Deg)) * Math.PI) / 180;

  const shoeGap = (1 - clamp) * 7;

  const buildShoeArc = (side: 1 | -1, offsetPx: number) => {
    const steps = animState.lowQuality ? 12 : 24;
    const outerR = rPx - 3 - offsetPx;
    const innerR = outerR - 9;
    const ptsOuter: string[] = [];
    const ptsInner: string[] = [];

    for (let i = 0; i <= steps; i++) {
      const theta = t1 + ((t2 - t1) * i) / steps;
      const x = cx + side * outerR * Math.sin(theta);
      const y = cy + outerR * Math.cos(theta);
      ptsOuter.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    for (let i = steps; i >= 0; i--) {
      const theta = t1 + ((t2 - t1) * i) / steps;
      const x = cx + side * innerR * Math.sin(theta);
      const y = cy + innerR * Math.cos(theta);
      ptsInner.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return `M ${ptsOuter.join(' L ')} L ${ptsInner.join(' L ')} Z`;
  };

  const buildPressureProfile = () => {
    const steps = animState.lowQuality ? 12 : 24;
    const baseR = rPx - 13 - shoeGap;
    const sinTa = result.valid && result.sinThetaA > 0 ? result.sinThetaA : 1;
    const pts: string[] = [];

    for (let i = 0; i <= steps; i++) {
      const theta = t1 + ((t2 - t1) * i) / steps;
      const pNorm = Math.max(0, Math.sin(theta) / sinTa);
      const rProf = baseR - pNorm * 16 * (0.25 + clamp * 0.75);
      const x = cx + rProf * Math.sin(theta);
      const y = cy + rProf * Math.cos(theta);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    for (let i = steps; i >= 0; i--) {
      const theta = t1 + ((t2 - t1) * i) / steps;
      const x = cx + baseR * Math.sin(theta);
      const y = cy + baseR * Math.cos(theta);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return `M ${pts.join(' L ')} Z`;
  };

  return (
    <svg
      viewBox="0 0 420 280"
      className="h-auto w-full select-none"
      role="img"
      aria-label="Animação em escala do freio a tambor com duas sapatas internas"
      data-testid="drum-brake-svg"
    >
      <text
        x="82"
        y="22"
        textAnchor="middle"
        className="fill-[var(--adw-text-muted)] text-[11px] font-medium"
      >
        <SvgMathText text="Autodesenergizante (T_{2})" />
      </text>
      <text
        x="338"
        y="22"
        textAnchor="middle"
        className="fill-[var(--adw-accent)] text-[11px] font-semibold"
      >
        <SvgMathText text="Autoenergizante (T_{1})" />
      </text>

      <g ref={drumGroupRef} transform={`rotate(0 ${cx} ${cy})`}>
        <circle
          cx={cx}
          cy={cy}
          r={rPx + 10}
          fill="var(--adw-control-bg)"
          stroke="var(--adw-text-muted)"
          strokeWidth="2"
        />
        <circle
          cx={cx}
          cy={cy}
          r={rPx}
          fill="var(--adw-view-bg)"
          stroke="var(--adw-border)"
          strokeWidth="1.5"
        />
        {[0, 60, 120, 180, 240, 300].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return (
            <line
              key={deg}
              x1={cx + (rPx + 2) * Math.cos(rad)}
              y1={cy + (rPx + 2) * Math.sin(rad)}
              x2={cx + (rPx + 8) * Math.cos(rad)}
              y2={cy + (rPx + 8) * Math.sin(rad)}
              stroke="var(--adw-accent)"
              strokeWidth="2"
              opacity="0.65"
            />
          );
        })}
      </g>

      <path
        d={`M ${cx - 26} ${cy - rPx - 20} A ${rPx + 20} ${rPx + 20} 0 0 1 ${cx + 26} ${cy - rPx - 20}`}
        fill="none"
        stroke="var(--adw-text-muted)"
        strokeWidth="1.6"
      />
      <polygon
        points={`${cx + 28},${cy - rPx - 19} ${cx + 20},${cy - rPx - 24} ${cx + 21},${cy - rPx - 16}`}
        fill="var(--adw-text-muted)"
      />

      <path
        d={buildShoeArc(-1, shoeGap)}
        fill="#78aeed"
        fillOpacity={0.35 + clamp * 0.25}
        stroke="#3584e4"
        strokeWidth="1.8"
      />
      <path
        d={buildShoeArc(1, shoeGap)}
        fill="#e5a50a"
        fillOpacity={0.35 + clamp * 0.4}
        stroke="#e5a50a"
        strokeWidth="1.8"
      />

      <path
        d={buildPressureProfile()}
        fill="#e01b24"
        fillOpacity={0.18 + clamp * 0.35}
        stroke="#e01b24"
        strokeWidth="1"
        strokeDasharray="3 2"
      />

      <circle
        cx={cx + bxPx}
        cy={cy + byPx}
        r="5"
        fill="var(--adw-card-bg)"
        stroke="var(--adw-text)"
        strokeWidth="2"
      />
      <circle
        cx={cx - bxPx}
        cy={cy + byPx}
        r="5"
        fill="var(--adw-card-bg)"
        stroke="var(--adw-text)"
        strokeWidth="2"
      />
      <line
        x1={cx}
        y1={cy}
        x2={cx + bxPx}
        y2={cy + byPx}
        stroke="var(--adw-text-muted)"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      <circle cx={cx} cy={cy} r="4" fill="var(--adw-text-muted)" />

      <g opacity={0.45 + clamp * 0.55}>
        <line
          x1={cx - 8}
          y1={cy - rPx + 22}
          x2={cx - 32}
          y2={cy - rPx + 22}
          stroke="#e01b24"
          strokeWidth="2.2"
        />
        <polygon
          points={`${cx - 34},${cy - rPx + 22} ${cx - 27},${cy - rPx + 18} ${cx - 27},${cy - rPx + 26}`}
          fill="#e01b24"
        />
        <line
          x1={cx + 8}
          y1={cy - rPx + 22}
          x2={cx + 32}
          y2={cy - rPx + 22}
          stroke="#e01b24"
          strokeWidth="2.2"
        />
        <polygon
          points={`${cx + 34},${cy - rPx + 22} ${cx + 27},${cy - rPx + 18} ${cx + 27},${cy - rPx + 26}`}
          fill="#e01b24"
        />
        <text
          x={cx}
          y={cy - rPx + 26}
          textAnchor="middle"
          className="fill-[#e01b24] text-[10px] font-bold"
        >
          <SvgMathText text="F_{a}" />
        </text>
      </g>

      <text
        x={cx}
        y="265"
        textAnchor="middle"
        className="fill-[var(--adw-text)] text-[11px] font-medium tabular-nums"
      >
        <SvgMathText
          text={
            result.valid
              ? `M_{n} = ${formatNumber(result.mnNm, { maxDecimals: 3 })} N·m  ·  M_{f} = ${formatNumber(result.mfNm, { maxDecimals: 3 })} N·m  ·  T_{total} = ${formatNumber(result.tTotalNm, { maxDecimals: 2 })} N·m`
              : 'Parâmetros inválidos'
          }
        />
      </text>
    </svg>
  );
}
