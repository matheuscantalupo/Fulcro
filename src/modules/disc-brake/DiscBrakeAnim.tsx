import { useEffect, useRef, useState } from 'react';
import type { AnimationControlState } from '../types';
import type { DiscBrakeResult } from './calc';
import { formatNumber } from '../../utils/format';
import { SvgMathText } from '../../components/MathText';

interface DiscBrakeAnimProps {
  result: DiscBrakeResult;
  brakeApplied: boolean;
  animState: AnimationControlState;
}

export function DiscBrakeAnim({
  result,
  brakeApplied,
  animState,
}: DiscBrakeAnimProps) {
  const rotorGroupRef = useRef<SVGGElement>(null);
  const [visual, setVisual] = useState({
    clamp: brakeApplied ? 1 : 0,
    heat: brakeApplied ? 0.65 : 0,
    diRatio:
      result.valid && result.doAdoptedMm > 0
        ? Math.min(0.92, Math.max(0.25, result.diAdoptedMm / result.doAdoptedMm))
        : 0.577,
  });

  const stateRef = useRef({
    angle: 0,
    clamp: brakeApplied ? 1 : 0,
    heat: 0,
    omega: 2.2,
    diRatio:
      result.valid && result.doAdoptedMm > 0
        ? Math.min(0.92, Math.max(0.25, result.diAdoptedMm / result.doAdoptedMm))
        : 0.577,
    lastTs: 0,
    lastUiSync: 0,
  });

  const propsRef = useRef({ result, brakeApplied, animState });
  propsRef.current = { result, brakeApplied, animState };

  const cx = 135;
  const cy = 140;

  useEffect(() => {
    let rafId = 0;

    const tick = (ts: number) => {
      const s = stateRef.current;
      const { result: res, brakeApplied: applied, animState: anim } =
        propsRef.current;

      const dt = s.lastTs ? Math.min(0.05, (ts - s.lastTs) / 1000) : 0.016;
      s.lastTs = ts;

      const targetRatio =
        res.valid && res.doAdoptedMm > 0
          ? Math.min(0.92, Math.max(0.25, res.diAdoptedMm / res.doAdoptedMm))
          : 0.577;
      s.diRatio += (targetRatio - s.diRatio) * Math.min(1, dt * 10);

      const targetClamp = applied ? 1 : 0;
      s.clamp += (targetClamp - s.clamp) * Math.min(1, dt * 8);

      const targetOmega = applied ? 0.25 : 2.4;
      s.omega += (targetOmega - s.omega) * Math.min(1, dt * 3.2);

      const targetHeat = applied ? 1 : 0;
      s.heat += (targetHeat - s.heat) * Math.min(1, dt * 0.9);

      if (!anim.paused && !anim.reducedMotion) {
        s.angle = (s.angle + s.omega * anim.speed * dt * 60) % 360;
        if (rotorGroupRef.current) {
          rotorGroupRef.current.setAttribute(
            'transform',
            `rotate(${s.angle.toFixed(2)} ${cx} ${cy})`
          );
        }
      }

      // Só atualiza estado React quando clamp/heat/ratio estão em transição (~20Hz)
      const needsUiSync =
        Math.abs(targetClamp - s.clamp) > 0.005 ||
        Math.abs(targetHeat - s.heat) > 0.005 ||
        Math.abs(targetRatio - s.diRatio) > 0.002;

      if (needsUiSync && ts - s.lastUiSync >= 45) {
        s.lastUiSync = ts;
        setVisual({
          clamp: s.clamp,
          heat: s.heat,
          diRatio: s.diRatio,
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const roPx = 82;
  const riPx = roPx * visual.diRatio;
  const padWidthPx = roPx - riPx;
  const rMidPx = (roPx + riPx) / 2;

  // Cor térmica do disco: cinza metálico -> laranja aquecido
  const h = visual.heat;
  const discR = Math.round(145 + h * 95);
  const discG = Math.round(153 - h * 50);
  const discB = Math.round(163 - h * 125);
  const discColor = `rgb(${discR}, ${discG}, ${discB})`;

  const sideX = 335;
  const padOffset = (1 - visual.clamp) * 14;

  return (
    <div className="space-y-2">
      <svg
        viewBox="0 0 420 264"
        className="h-auto w-full select-none"
        role="img"
        aria-label="Animação em escala do freio a disco"
        data-testid="disc-brake-svg"
      >
        <defs>
          <radialGradient id="disc-pressure-grad" cx="50%" cy="50%" r="50%">
            <stop
              offset={`${Math.round(visual.diRatio * 100)}%`}
              stopColor="#e5a50a"
              stopOpacity="0.85"
            />
            <stop offset="100%" stopColor="#3584e4" stopOpacity="0.35" />
          </radialGradient>
        </defs>

        {/* Rótulos das vistas (bem separados da pinça) */}
        <text
          x={cx}
          y="18"
          textAnchor="middle"
          className="fill-[var(--adw-text-muted)] text-[11px] font-medium"
        >
          <SvgMathText
            text={`Vista frontal (D_{i}/D_{o} = ${formatNumber(visual.diRatio, { maxDecimals: 3 })})`}
          />
        </text>
        <text
          x={sideX}
          y="18"
          textAnchor="middle"
          className="fill-[var(--adw-text-muted)] text-[11px] font-medium"
        >
          Corte axial ({result.valid ? result.facesUsed : 2} faces)
        </text>

        {/* Disco anular girando via ref */}
        <g ref={rotorGroupRef} transform={`rotate(0 ${cx} ${cy})`}>
          <circle
            cx={cx}
            cy={cy}
            r={roPx}
            fill={discColor}
            stroke="var(--adw-border)"
            strokeWidth="1.5"
          />
          <circle
            cx={cx}
            cy={cy}
            r={rMidPx}
            fill="none"
            stroke="url(#disc-pressure-grad)"
            strokeWidth={Math.max(4, padWidthPx)}
            opacity={0.18 + visual.clamp * 0.62}
          />
          {!animState.lowQuality &&
            [0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const hx = cx + rMidPx * Math.cos(rad);
              const hy = cy + rMidPx * Math.sin(rad);
              return (
                <circle
                  key={deg}
                  cx={hx}
                  cy={hy}
                  r={Math.max(2, Math.min(4, padWidthPx * 0.14))}
                  fill="var(--adw-view-bg)"
                  opacity="0.7"
                />
              );
            })}
          <circle
            cx={cx}
            cy={cy}
            r={riPx}
            fill="var(--adw-view-bg)"
            stroke="var(--adw-border)"
            strokeWidth="1.5"
          />
          <circle
            cx={cx}
            cy={cy}
            r={Math.max(8, riPx * 0.35)}
            fill="var(--adw-card-bg)"
            stroke="var(--adw-text-muted)"
            strokeWidth="1.5"
          />
          <line
            x1={cx}
            y1={cy}
            x2={cx + Math.max(8, riPx * 0.35)}
            y2={cy}
            stroke="var(--adw-accent)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>

        {/* Pinça / Pastilha */}
        <g>
          <path
            d={`M ${cx - 26} ${cy - roPx - 7} L ${cx + 26} ${cy - roPx - 7} L ${cx + 22} ${cy - riPx + 2} L ${cx - 22} ${cy - riPx + 2} Z`}
            fill="#3584e4"
            fillOpacity={0.22 + visual.clamp * 0.38}
            stroke="#3584e4"
            strokeWidth="2"
          />
          <text
            x={cx}
            y={cy - roPx - 13}
            textAnchor="middle"
            className="fill-[var(--adw-accent)] text-[10px] font-semibold"
          >
            Pinça
          </text>
        </g>

        {/* Cotas Di e Do na vista frontal */}
        <text
          x={cx}
          y={cy + roPx + 22}
          textAnchor="middle"
          className="fill-[var(--adw-text)] text-[11px] font-medium tabular-nums"
        >
          <SvgMathText
            text={
              result.valid
                ? `D_{i} = ${result.diAdoptedMm} mm · D_{o} = ${result.doAdoptedMm} mm`
                : 'Parâmetros inválidos'
            }
          />
        </text>

        <line
          x1="258"
          y1="26"
          x2="258"
          y2="244"
          stroke="var(--adw-border-subtle)"
          strokeDasharray="4 4"
        />

        {/* Vista de corte axial */}
        <g>
          <rect
            x={sideX - 24}
            y={cy - 12}
            width="48"
            height="24"
            rx="3"
            fill="var(--adw-control-bg)"
            stroke="var(--adw-text-muted)"
            strokeWidth="1.2"
          />
          <rect
            x={sideX - 5}
            y={cy - roPx}
            width="10"
            height={roPx - riPx}
            rx="2"
            fill={discColor}
            stroke="var(--adw-text-muted)"
            strokeWidth="1.2"
          />
          <rect
            x={sideX - 5}
            y={cy + riPx}
            width="10"
            height={roPx - riPx}
            rx="2"
            fill={discColor}
            stroke="var(--adw-text-muted)"
            strokeWidth="1.2"
          />
          <rect
            x={sideX - 16 - padOffset}
            y={cy - roPx + 4}
            width="10"
            height={Math.max(10, padWidthPx - 8)}
            rx="2"
            fill="#3584e4"
          />
          <rect
            x={sideX + 6 + padOffset}
            y={cy - roPx + 4}
            width="10"
            height={Math.max(10, padWidthPx - 8)}
            rx="2"
            fill="#3584e4"
          />

          <g opacity={0.35 + visual.clamp * 0.65}>
            <line
              x1={sideX - 44 - padOffset}
              y1={cy - rMidPx}
              x2={sideX - 18 - padOffset}
              y2={cy - rMidPx}
              stroke="#e01b24"
              strokeWidth="2.2"
            />
            <polygon
              points={`${sideX - 17 - padOffset},${cy - rMidPx} ${sideX - 24 - padOffset},${cy - rMidPx - 4} ${sideX - 24 - padOffset},${cy - rMidPx + 4}`}
              fill="#e01b24"
            />
            <line
              x1={sideX + 44 + padOffset}
              y1={cy - rMidPx}
              x2={sideX + 18 + padOffset}
              y2={cy - rMidPx}
              stroke="#e01b24"
              strokeWidth="2.2"
            />
            <polygon
              points={`${sideX + 17 + padOffset},${cy - rMidPx} ${sideX + 24 + padOffset},${cy - rMidPx - 4} ${sideX + 24 + padOffset},${cy - rMidPx + 4}`}
              fill="#e01b24"
            />
            <text
              x={sideX - 46 - padOffset}
              y={cy - rMidPx - 7}
              textAnchor="middle"
              className="fill-[#e01b24] text-[10px] font-bold"
            >
              F
            </text>
            <text
              x={sideX + 46 + padOffset}
              y={cy - rMidPx - 7}
              textAnchor="middle"
              className="fill-[#e01b24] text-[10px] font-bold"
            >
              F
            </text>
          </g>

          <text
            x={sideX}
            y={cy + roPx + 22}
            textAnchor="middle"
            className="fill-[var(--adw-text-muted)] text-[11px] tabular-nums"
          >
            {result.valid
              ? `F = ${formatNumber(result.forceKn, { maxDecimals: 4 })} kN`
              : ''}
          </text>
        </g>
      </svg>
    </div>
  );
}
