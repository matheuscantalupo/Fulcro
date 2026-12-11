import { useEffect, useMemo, useRef, useState } from 'react';
import type { AnimationControlState } from '../types';
import type { ClutchParams, ClutchResult } from './calc';
import { formatNumber } from '../../utils/format';
import { SvgMathText } from '../../components/MathText';

interface ClutchAnimProps {
  params: ClutchParams;
  result: ClutchResult;
  animState: AnimationControlState;
}

export function ClutchAnim({ params, result, animState }: ClutchAnimProps) {
  const drivePlateRef = useRef<SVGGElement>(null);
  const drivenPlateRef = useRef<SVGGElement>(null);
  const [engaged, setEngaged] = useState(true);
  const [showPressureProfile, setShowPressureProfile] = useState(true);

  const stateRef = useRef({ angleDrive: 0, angleDriven: 0, lastTs: 0 });
  const propsRef = useRef({ params, animState, engaged });
  propsRef.current = { params, animState, engaged };

  const geom = useMemo(() => {
    const ro = Math.max(20, params.roMm);
    const ri = Math.max(5, Math.min(ro - 2, params.riMm));
    const maxR = 76;
    const scale = maxR / ro;
    const roPx = ro * scale;
    const riPx = ri * scale;
    const rmPx = result.valid ? result.rmMm * scale : ((ro + ri) / 2) * scale;
    return { roPx, riPx, rmPx, riOverRo: ri / ro };
  }, [params.riMm, params.roMm, result.valid, result.rmMm]);

  useEffect(() => {
    let rafId = 0;
    const tick = (ts: number) => {
      const s = stateRef.current;
      const { params: p, animState: anim, engaged: isEngaged } = propsRef.current;
      const dt = s.lastTs ? Math.min(0.05, (ts - s.lastTs) / 1000) : 0.016;
      s.lastTs = ts;

      if (!anim.paused && !anim.reducedMotion) {
        const omegaDeg = Math.min(220, Math.max(24, (p.rpm / 1500) * 90));
        const dAng = omegaDeg * anim.speed * dt;
        s.angleDrive = (s.angleDrive + dAng) % 360;
        if (isEngaged) {
          s.angleDriven = s.angleDrive;
        } else {
          // Desacoplada: desacelera gradualmente
          s.angleDriven = (s.angleDriven + dAng * 0.22) % 360;
        }
      }

      if (drivePlateRef.current) {
        drivePlateRef.current.setAttribute(
          'transform',
          `translate(110 120) rotate(${s.angleDrive.toFixed(1)})`
        );
      }
      if (drivenPlateRef.current) {
        drivenPlateRef.current.setAttribute(
          'transform',
          `translate(110 120) rotate(${s.angleDriven.toFixed(1)})`
        );
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Perfil de pressão radial p(r) à direita (x: 225..395)
  const pressurePath = useMemo(() => {
    const x0 = 248;
    const w = 132;
    const yBase = 178;
    const hMax = 74;
    const ratio = geom.riOverRo;
    if (params.theory === 'uniform_wear') {
      // p(r) = p_máx * ri / r -> hiperbólico de r_i até r_o
      const pts: string[] = [];
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const rNorm = ratio + (1 - ratio) * t;
        const pNorm = ratio / rNorm; // 1.0 em ri, ratio em ro
        const x = x0 + t * w;
        const y = yBase - pNorm * hMax;
        pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
      }
      pts.push(`L ${(x0 + w).toFixed(1)} ${yBase} L ${x0} ${yBase} Z`);
      return pts.join(' ');
    }
    // Pressão uniforme: retangular
    return `M ${x0} ${yBase - hMax} L ${x0 + w} ${yBase - hMax} L ${x0 + w} ${yBase} L ${x0} ${yBase} Z`;
  }, [params.theory, geom.riOverRo]);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3 px-1 text-xs no-print">
        <button
          type="button"
          onClick={() => setEngaged((prev) => !prev)}
          className={`rounded-[6px] border px-2.5 py-1 font-medium transition-colors ${
            engaged
              ? 'border-[#26a269] bg-[#26a269]/15 text-[#1b7a4f] dark:text-[#57e389]'
              : 'border-[var(--adw-border)] bg-[var(--adw-window-bg)] text-[var(--adw-text-muted)]'
          }`}
        >
          {engaged ? 'Embreagem acoplada' : 'Embreagem desacoplada (patinando)'}
        </button>
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--adw-text-muted)]">
          <input
            type="checkbox"
            checked={showPressureProfile}
            onChange={(e) => setShowPressureProfile(e.target.checked)}
            className="accent-[var(--adw-accent)]"
          />
          Perfil radial p(r)
        </label>
      </div>

      <svg
        viewBox="0 0 420 252"
        className="h-auto w-full select-none"
        role="img"
        aria-label="Visualização da embreagem de disco com raio médio de atrito e distribuição de pressão"
        data-testid="clutch-svg"
      >
        {/* Disco motriz + anel de atrito */}
        <g ref={drivePlateRef} transform="translate(110 120)">
          <circle
            cx="0"
            cy="0"
            r={geom.roPx + 6}
            fill="none"
            stroke="var(--adw-border)"
            strokeWidth="1.5"
            strokeDasharray="6 4"
          />
          <circle
            cx="0"
            cy="0"
            r={geom.roPx}
            fill="#3584e4"
            fillOpacity={engaged ? 0.22 : 0.1}
            stroke="#3584e4"
            strokeWidth="1.8"
          />
          <circle
            cx="0"
            cy="0"
            r={geom.riPx}
            fill="var(--adw-view-bg)"
            stroke="#3584e4"
            strokeWidth="1.5"
          />
          {/* Ranhuras radiais de arrefecimento */}
          {[0, 60, 120, 180, 240, 300].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={(geom.riPx * Math.cos(rad)).toFixed(1)}
                y1={(geom.riPx * Math.sin(rad)).toFixed(1)}
                x2={(geom.roPx * Math.cos(rad)).toFixed(1)}
                y2={(geom.roPx * Math.sin(rad)).toFixed(1)}
                stroke="#3584e4"
                strokeOpacity="0.45"
                strokeWidth="1.4"
              />
            );
          })}
        </g>

        {/* Cubo / árvore movida */}
        <g ref={drivenPlateRef} transform="translate(110 120)">
          <circle
            cx="0"
            cy="0"
            r={Math.max(8, geom.riPx * 0.65)}
            fill={engaged ? '#26a269' : '#e5a50a'}
            fillOpacity="0.25"
            stroke={engaged ? '#26a269' : '#e5a50a'}
            strokeWidth="1.6"
          />
          <line
            x1="0"
            y1="0"
            x2={Math.max(10, geom.riPx * 0.62)}
            y2="0"
            stroke={engaged ? '#26a269' : '#e5a50a'}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="0" cy="0" r="3" fill="var(--adw-text)" />
        </g>

        {/* Círculo de raio médio rm */}
        <circle
          cx="110"
          cy="120"
          r={geom.rmPx}
          fill="none"
          stroke="#e5a50a"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <text
          x="110"
          y={Math.max(16, 120 - geom.roPx - 12)}
          textAnchor="middle"
          className="fill-[var(--adw-text-muted)] text-[10px] font-medium"
        >
          Disco de atrito (N = {params.facesN} {params.facesN === 1 ? 'face' : 'faces'})
        </text>

        {/* Perfil de pressão / Esquema axial */}
        {showPressureProfile ? (
          <g>
            <text
              x="314"
              y="72"
              textAnchor="middle"
              className="fill-[var(--adw-text)] text-[11px] font-semibold"
            >
              {params.theory === 'uniform_wear'
                ? 'Desgaste uniforme: p·r = cte'
                : 'Pressão uniforme: p(r) = cte'}
            </text>
            <path
              d={pressurePath}
              fill="#3584e4"
              fillOpacity="0.22"
              stroke="#3584e4"
              strokeWidth="1.8"
            />
            <line
              x1="242"
              y1="178"
              x2="388"
              y2="178"
              stroke="var(--adw-text-muted)"
              strokeWidth="1.2"
            />
            <line
              x1="248"
              y1="96"
              x2="248"
              y2="182"
              stroke="var(--adw-text-muted)"
              strokeWidth="1.2"
            />
            <text x="248" y="194" textAnchor="middle" className="fill-[var(--adw-text-muted)] text-[10px]">
              <SvgMathText text={`r_{i} (${formatNumber(params.riMm, { maxDecimals: 0 })})`} />
            </text>
            <text x="380" y="194" textAnchor="middle" className="fill-[var(--adw-text-muted)] text-[10px]">
              <SvgMathText text={`r_{o} (${formatNumber(params.roMm, { maxDecimals: 0 })})`} />
            </text>
            <text x="243" y="106" textAnchor="end" className="fill-[#3584e4] text-[10px] font-semibold">
              <SvgMathText text="p_{máx}" />
            </text>
          </g>
        ) : (
          <g>
            <text
              x="314"
              y="115"
              textAnchor="middle"
              className="fill-[var(--adw-text)] text-[11px] font-semibold"
            >
              Força axial necessária
            </text>
            <text
              x="314"
              y="136"
              textAnchor="middle"
              className="fill-[#3584e4] text-[14px] font-bold tabular-nums"
            >
              {result.valid ? `${formatNumber(result.forceReqN, { maxDecimals: 1 })} N` : '—'}
            </text>
          </g>
        )}

        <text
          x="210"
          y="238"
          textAnchor="middle"
          className="fill-[var(--adw-text)] text-[11px] font-medium tabular-nums"
        >
          <SvgMathText
            text={
              result.valid
                ? `r_{m} = ${formatNumber(result.rmMm, { maxDecimals: 1 })} mm · T_{cap} = ${formatNumber(result.torqueCapNm, { maxDecimals: 1 })} N·m · FS = ${formatNumber(result.safetyFactor, { maxDecimals: 2 })}`
                : 'Parâmetros inválidos'
            }
          />
        </text>
      </svg>
    </div>
  );
}
