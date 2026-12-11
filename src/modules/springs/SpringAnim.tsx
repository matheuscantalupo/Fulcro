import { useEffect, useRef, useState } from 'react';
import type { AnimationControlState } from '../types';
import type {
  DynamicSpringResult,
  SpringFatigueCriterion,
  SpringParams,
  SpringResult,
} from './calc';
import { formatNumber } from '../../utils/format';
import { SvgMathText } from '../../components/MathText';

interface SpringAnimProps {
  params: SpringParams;
  result: SpringResult;
  dynamicResult?: DynamicSpringResult | null;
  animState: AnimationControlState;
}

export function SpringAnim({
  params,
  result,
  dynamicResult,
  animState,
}: SpringAnimProps) {
  const [phase, setPhase] = useState(0);
  const stateRef = useRef({ phase: 0, lastTs: 0, lastUiSync: 0 });
  const animRef = useRef(animState);
  animRef.current = animState;

  useEffect(() => {
    let rafId = 0;
    const tick = (ts: number) => {
      const s = stateRef.current;
      const dt = s.lastTs ? Math.min(0.05, (ts - s.lastTs) / 1000) : 0.016;
      s.lastTs = ts;

      if (!animRef.current.paused && !animRef.current.reducedMotion) {
        s.phase = (s.phase + dt * animRef.current.speed * 2.4) % (Math.PI * 2);
        if (ts - s.lastUiSync >= 40) {
          s.lastUiSync = ts;
          setPhase(s.phase);
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Oscila entre Fmin e Fmax
  const osc = 0.5 - 0.5 * Math.cos(phase);
  const l0 = result.valid ? result.l0Mm : 36;
  const ls = result.valid ? result.lsMm : 29;
  const yIni = result.valid ? result.yIniMm : 1;
  const yWork = params.yMm;

  const currentDeflection = yIni + osc * yWork;
  const currentLength = Math.max(ls, l0 - currentDeflection);
  const currentForce = params.fMinN + osc * (params.fMaxN - params.fMinN);

  // Cor conforme tau / Ssy
  const stressAtForce = result.valid
    ? (result.tauSolidMpa * currentForce) / Math.max(1, result.fsN)
    : 0;
  const ratioStress = result.valid
    ? Math.min(1, Math.max(0, stressAtForce / Math.max(1, result.ssyMpa)))
    : 0.2;
  const wireR = Math.round(53 + ratioStress * (224 - 53));
  const wireG = Math.round(132 - ratioStress * (132 - 27));
  const wireB = Math.round(228 - ratioStress * (228 - 36));
  const wireColor = `rgb(${wireR}, ${wireG}, ${wireB})`;

  // Geometria SVG da mola (lado esquerdo: 0..225)
  const cx = 105;
  const baseY = 230;
  const maxSpringHeightPx = 155;
  const pxPerMm = maxSpringHeightPx / Math.max(l0, 10);
  const currentHeightPx = Math.max(24, currentLength * pxPerMm);
  const topY = baseY - currentHeightPx;
  const coilRadiusPx = Math.min(
    46,
    Math.max(18, (result.valid ? result.dMeanMm : 16) * 2.1)
  );
  const wireStrokePx = Math.min(
    9,
    Math.max(2.5, params.dMm * 1.15)
  );
  const ntDisplay = result.valid
    ? Math.min(18, Math.max(3, result.nt))
    : 7.25;

  const isBuckling = result.valid && !result.bucklingSafe;
  const buckleAmp = isBuckling ? 14 * (0.4 + 0.6 * osc) : 0;

  // Gera hélice com pontos amostrados
  const samplesPerTurn = animState.lowQuality ? 10 : 18;
  const totalSamples = Math.max(24, Math.round(ntDisplay * samplesPerTurn));
  const backSegments: string[] = [];
  const frontSegments: string[] = [];

  for (let i = 0; i < totalSamples; i++) {
    const t0 = i / totalSamples;
    const t1 = (i + 1) / totalSamples;
    const a0 = t0 * ntDisplay * Math.PI * 2;
    const a1 = t1 * ntDisplay * Math.PI * 2;
    const bow0 = buckleAmp * Math.sin(Math.PI * t0);
    const bow1 = buckleAmp * Math.sin(Math.PI * t1);

    const x0 = cx + bow0 + coilRadiusPx * Math.cos(a0);
    const x1 = cx + bow1 + coilRadiusPx * Math.cos(a1);
    const y0 = baseY - t0 * currentHeightPx;
    const y1 = baseY - t1 * currentHeightPx;

    const seg = `M ${x0.toFixed(1)} ${y0.toFixed(1)} L ${x1.toFixed(1)} ${y1.toFixed(1)}`;
    const midSin = Math.sin((a0 + a1) / 2);
    if (midSin < 0) {
      backSegments.push(seg);
    } else {
      frontSegments.push(seg);
    }
  }

  // Extremidades retificadas / esquadradas
  const showFlatTop =
    params.endType === 'retificada' || params.endType === 'esquadrada_retificada';

  // Gráfico à direita (x: 258..398, y: 56..210)
  const gx0 = 258;
  const gx1 = 398;
  const gy0 = 210;
  const gy1 = 56;
  const maxDeflGraph = Math.max(0.1, l0 - ls);
  const maxForceGraph = Math.max(10, result.valid ? result.fsN * 1.08 : 900);

  const mapX = (yVal: number) =>
    gx0 + (Math.min(maxDeflGraph, Math.max(0, yVal)) / maxDeflGraph) * (gx1 - gx0);
  const mapY = (fVal: number) =>
    gy0 - (Math.min(maxForceGraph, Math.max(0, fVal)) / maxForceGraph) * (gy0 - gy1);

  const dotX = mapX(currentDeflection);
  const dotY = mapY(currentForce);

  // Coordenadas do diagrama de fadiga (quando dynamicResult é válido)
  const showFatigue = Boolean(dynamicResult && dynamicResult.valid);
  const criterion: SpringFatigueCriterion = params.fatigueCriterion ?? 'goodman';
  const maxMpaAxis = showFatigue && dynamicResult
    ? Math.max(
        dynamicResult.ssuMpa * 1.08,
        dynamicResult.tauMMpa * 1.25,
        dynamicResult.base.ssyMpa * 1.08,
        100
      )
    : 1000;
  const mapTauX = (val: number) =>
    gx0 + (Math.min(maxMpaAxis, Math.max(0, val)) / maxMpaAxis) * (gx1 - gx0);
  const mapTauY = (val: number) =>
    gy0 - (Math.min(maxMpaAxis, Math.max(0, val)) / maxMpaAxis) * (gy0 - gy1);

  const gerberPoints =
    showFatigue && dynamicResult
      ? Array.from({ length: 16 }, (_, idx) => {
          const tm = (idx / 15) * dynamicResult.ssuMpa;
          const ta =
            dynamicResult.sseMpa *
            (1 - Math.pow(tm / dynamicResult.ssuMpa, 2));
          return `${mapTauX(tm).toFixed(1)},${mapTauY(Math.max(0, ta)).toFixed(1)}`;
        }).join(' ')
      : '';

  return (
    <svg
      viewBox="0 0 420 265"
      className="h-auto w-full select-none"
      role="img"
      aria-label="Animação da mola helicoidal e gráfico força versus deflexão"
      data-testid="spring-svg"
    >
      {/* Placa base fixa */}
      <rect
        x={cx - 60}
        y={baseY}
        width="120"
        height="8"
        rx="2"
        fill="var(--adw-text-muted)"
      />

      {/* Hélice atrás */}
      <path
        d={backSegments.join(' ')}
        fill="none"
        stroke={wireColor}
        strokeWidth={wireStrokePx}
        strokeLinecap="round"
        opacity="0.45"
      />
      {/* Hélice frente */}
      <path
        d={frontSegments.join(' ')}
        fill="none"
        stroke={wireColor}
        strokeWidth={wireStrokePx}
        strokeLinecap="round"
      />

      {/* Linhas de extremidade retificada */}
      {showFlatTop && (
        <>
          <line
            x1={cx - coilRadiusPx}
            y1={topY}
            x2={cx + coilRadiusPx}
            y2={topY}
            stroke={wireColor}
            strokeWidth={Math.max(2, wireStrokePx * 0.7)}
          />
          <line
            x1={cx - coilRadiusPx}
            y1={baseY}
            x2={cx + coilRadiusPx}
            y2={baseY}
            stroke={wireColor}
            strokeWidth={Math.max(2, wireStrokePx * 0.7)}
          />
        </>
      )}

      {/* Bloco de carga móvel em cima */}
      <rect
        x={cx - coilRadiusPx - 8}
        y={topY - 22}
        width={(coilRadiusPx + 8) * 2}
        height="20"
        rx="4"
        fill="var(--adw-card-bg)"
        stroke="var(--adw-border)"
        strokeWidth="1.5"
      />
      <text
        x={cx}
        y={topY - 9}
        textAnchor="middle"
        className="fill-[var(--adw-text)] text-[10px] font-semibold tabular-nums"
      >
        {formatNumber(currentForce, { maxDecimals: 1 })} N
      </text>

      {/* Cota L0 (linha pontilhada) e L atual */}
      <line
        x1={22}
        y1={baseY - l0 * pxPerMm}
        x2={cx - coilRadiusPx - 12}
        y2={baseY - l0 * pxPerMm}
        stroke="var(--adw-text-muted)"
        strokeDasharray="3 3"
      />
      <line
        x1={26}
        y1={baseY - l0 * pxPerMm}
        x2={26}
        y2={baseY}
        stroke="var(--adw-text-muted)"
        strokeWidth="1.2"
      />
      <text
        x="22"
        y={baseY - (l0 * pxPerMm) / 2}
        textAnchor="middle"
        transform={`rotate(-90 22 ${baseY - (l0 * pxPerMm) / 2})`}
        className="fill-[var(--adw-text-muted)] text-[9.5px] tabular-nums"
      >
        <SvgMathText text={`L_{0}=${formatNumber(l0, { maxDecimals: 1 })}`} />
      </text>

      {/* Cota Ls */}
      <line
        x1={cx + coilRadiusPx + 14}
        y1={baseY - ls * pxPerMm}
        x2={cx + coilRadiusPx + 36}
        y2={baseY - ls * pxPerMm}
        stroke="#e5a50a"
        strokeDasharray="2 2"
      />
      <text
        x={cx + coilRadiusPx + 16}
        y={baseY - ls * pxPerMm - 4}
        className="fill-[#e5a50a] text-[9.5px] font-medium tabular-nums"
      >
        <SvgMathText text={`L_{s}=${formatNumber(ls, { maxDecimals: 1 })}`} />
      </text>

      {isBuckling && (
        <text
          x={cx}
          y="252"
          textAnchor="middle"
          className="fill-[#e01b24] text-[10.5px] font-semibold"
        >
          <SvgMathText text="Flambagem lateral (L_{0} ≥ limite)" />
        </text>
      )}

      {/* Gráfico à direita: F × y (estático) ou Diagrama de Fadiga τm × τa (dinâmico) */}
      {showFatigue && dynamicResult ? (
        <g>
          <text
            x={(gx0 + gx1) / 2}
            y="26"
            textAnchor="middle"
            className="fill-[var(--adw-text)] text-[11px] font-semibold"
          >
            <SvgMathText text="Diagrama de Fadiga (τ_{m} × τ_{a})" />
          </text>
          <line
            x1={gx0}
            y1={gy1}
            x2={gx0}
            y2={gy0}
            stroke="var(--adw-text-muted)"
            strokeWidth="1.4"
          />
          <line
            x1={gx0}
            y1={gy0}
            x2={gx1}
            y2={gy0}
            stroke="var(--adw-text-muted)"
            strokeWidth="1.4"
          />
          {/* Linha de escoamento de Langer (Ssy) */}
          <line
            x1={gx0}
            y1={mapTauY(dynamicResult.base.ssyMpa)}
            x2={mapTauX(dynamicResult.base.ssyMpa)}
            y2={gy0}
            stroke="#e5a50a"
            strokeWidth="1.4"
            strokeDasharray="3 3"
          />
          {/* Critério de fadiga */}
          {criterion === 'gerber' ? (
            <polyline
              points={gerberPoints}
              fill="none"
              stroke="#3584e4"
              strokeWidth="2"
            />
          ) : criterion === 'sines' ? (
            <line
              x1={gx0}
              y1={mapTauY(dynamicResult.ssaMpa)}
              x2={mapTauX(dynamicResult.base.ssyMpa)}
              y2={mapTauY(dynamicResult.ssaMpa)}
              stroke="#3584e4"
              strokeWidth="2"
            />
          ) : (
            <line
              x1={gx0}
              y1={mapTauY(dynamicResult.sseMpa)}
              x2={mapTauX(dynamicResult.ssuMpa)}
              y2={gy0}
              stroke="#3584e4"
              strokeWidth="2"
            />
          )}
          {/* Linha de carga (0,0) -> (tau_m, tau_a) */}
          <line
            x1={gx0}
            y1={gy0}
            x2={mapTauX(dynamicResult.tauMMpa * 1.25)}
            y2={mapTauY(dynamicResult.tauAMpa * 1.25)}
            stroke="var(--adw-text-muted)"
            strokeDasharray="2 2"
          />
          {/* Ponto de operação (τm, τa) */}
          <circle
            cx={mapTauX(dynamicResult.tauMMpa)}
            cy={mapTauY(dynamicResult.tauAMpa)}
            r="5"
            fill={dynamicResult.nf >= 1.5 ? '#26a269' : '#e01b24'}
            stroke="#ffffff"
            strokeWidth="1.5"
          />
          <text
            x={(gx0 + gx1) / 2}
            y="228"
            textAnchor="middle"
            className="fill-[var(--adw-text-muted)] text-[10px]"
          >
            <SvgMathText text="τ_{m} (MPa)" />
          </text>
          <text
            x={gx0 + 6}
            y={gy1 + 8}
            className="fill-[var(--adw-text-muted)] text-[10px]"
          >
            <SvgMathText text="τ_{a} (MPa)" />
          </text>
          <text
            x={(gx0 + gx1) / 2}
            y="252"
            textAnchor="middle"
            className="fill-[var(--adw-text-muted)] text-[10.5px] tabular-nums"
          >
            <SvgMathText
              text={`n_{f} = ${formatNumber(dynamicResult.nf, { maxDecimals: 2 })} · f_{n}/f_{op} = ${formatNumber(dynamicResult.surgeRatio, { maxDecimals: 1 })}×`}
            />
          </text>
        </g>
      ) : (
        <g>
          <text
            x={(gx0 + gx1) / 2}
            y="26"
            textAnchor="middle"
            className="fill-[var(--adw-text)] text-[11px] font-semibold"
          >
            Curva Força × Deflexão
          </text>
          {/* Eixos */}
          <line
            x1={gx0}
            y1={gy1}
            x2={gx0}
            y2={gy0}
            stroke="var(--adw-text-muted)"
            strokeWidth="1.4"
          />
          <line
            x1={gx0}
            y1={gy0}
            x2={gx1}
            y2={gy0}
            stroke="var(--adw-text-muted)"
            strokeWidth="1.4"
          />
          {/* Reta da mola até Fs */}
          <line
            x1={gx0}
            y1={gy0}
            x2={mapX(maxDeflGraph)}
            y2={mapY(result.valid ? result.fsN : 800)}
            stroke="#3584e4"
            strokeWidth="2"
          />
          {/* Faixa de trabalho */}
          <line
            x1={mapX(yIni)}
            y1={gy0}
            x2={mapX(yIni)}
            y2={mapY(params.fMinN)}
            stroke="var(--adw-text-muted)"
            strokeDasharray="2 2"
          />
          <line
            x1={mapX(yIni + yWork)}
            y1={gy0}
            x2={mapX(yIni + yWork)}
            y2={mapY(params.fMaxN)}
            stroke="var(--adw-text-muted)"
            strokeDasharray="2 2"
          />
          {/* Ponto móvel */}
          <circle
            cx={dotX}
            cy={dotY}
            r="5"
            fill={wireColor}
            stroke="#ffffff"
            strokeWidth="1.5"
          />
          <text
            x={(gx0 + gx1) / 2}
            y="228"
            textAnchor="middle"
            className="fill-[var(--adw-text-muted)] text-[10px]"
          >
            Deflexão δ (mm)
          </text>
          <text
            x={gx0 + 6}
            y={gy1 + 8}
            className="fill-[var(--adw-text-muted)] text-[10px]"
          >
            F (N)
          </text>
          <text
            x={(gx0 + gx1) / 2}
            y="252"
            textAnchor="middle"
            className="fill-[var(--adw-text-muted)] text-[10.5px] tabular-nums"
          >
            <SvgMathText
              text={`τ/S_{sy} = ${formatNumber(ratioStress * 100, { maxDecimals: 0 })}%`}
            />
          </text>
        </g>
      )}
    </svg>
  );
}
