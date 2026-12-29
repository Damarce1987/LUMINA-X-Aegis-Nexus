'use client';

import React, { useMemo, useState } from 'react';
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { Activity, Clock, Pause, Play } from 'lucide-react';

export interface TemporalTelemetryPoint {
  timeLabel: string;
  fullTimestamp: string;
  spectralRate: number;
  rawSpectralRate?: number;
  neuralCoherence: number;
  ionicTemp: number;
  psionicDensity: number;
}

interface SpectralCoherenceChartProps {
  data: TemporalTelemetryPoint[];
  dataSourceLabel: string;
  isLiveStreaming: boolean;
  isAuthenticated: boolean;
  showRawOverlay?: boolean;
  onToggleStream: () => void;
  onSignIn?: () => void;
  onOpenHistory24h?: () => void;
}

interface TooltipPayloadEntry {
  dataKey?: string;
  value?: number;
  payload?: TemporalTelemetryPoint;
}

function CustomTemporalTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
}) {
  if (!active || !payload || payload.length === 0) return null;

  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="bg-[#07090e]/95 border border-white/15 rounded-md px-3 py-2.5 shadow-xl text-xs font-mono tabular-nums backdrop-blur-sm">
      <div className="text-white/60 border-b border-white/10 pb-1.5 mb-2 flex items-center justify-between gap-4">
        <span>Registro Temporal</span>
        <span className="text-white/90">{point.fullTimestamp}</span>
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-2 text-[#00f0ff]">
            <span className="w-2 h-0.5 bg-[#00f0ff] inline-block" aria-hidden="true" />
            Tasa Espectral
          </span>
          <span className="text-white font-semibold">
            {point.spectralRate.toFixed(2)} <span className="text-white/50 text-[10px]">Hz</span>
          </span>
        </div>
        {point.rawSpectralRate !== undefined &&
          Math.abs(point.rawSpectralRate - point.spectralRate) > 0.05 && (
            <div className="flex items-center justify-between gap-6">
              <span className="flex items-center gap-2 text-amber-300">
                <span
                  className="w-2 h-0.5 border-t border-dotted border-amber-300 inline-block"
                  aria-hidden="true"
                />
                Señal Cruda
              </span>
              <span className="text-amber-200">
                {point.rawSpectralRate.toFixed(2)}{' '}
                <span className="text-white/50 text-[10px]">Hz</span>
              </span>
            </div>
          )}
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-2 text-emerald-400">
            <span className="w-2 h-0.5 bg-emerald-400 inline-block border-b border-dashed" aria-hidden="true" />
            Coherencia Neural
          </span>
          <span className="text-white font-semibold">
            {point.neuralCoherence.toFixed(1)} <span className="text-white/50 text-[10px]">%</span>
          </span>
        </div>
        <div className="pt-1 mt-1 border-t border-white/10 flex items-center justify-between gap-4 text-[10px] text-white/50">
          <span>Temp: {point.ionicTemp.toFixed(1)} MK</span>
          <span>Psiónica: {point.psionicDensity.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}

export function SpectralCoherenceChart({
  data,
  dataSourceLabel,
  isLiveStreaming,
  isAuthenticated,
  showRawOverlay = false,
  onToggleStream,
  onSignIn,
  onOpenHistory24h,
}: SpectralCoherenceChartProps) {
  const [showSpectral, setShowSpectral] = useState(true);
  const [showCoherence, setShowCoherence] = useState(true);

  const stats = useMemo(() => {
    if (data.length === 0) {
      return {
        latestSpectral: 0,
        latestCoherence: 0,
        avgSpectral: 0,
        avgCoherence: 0,
        spectralDelta: 0,
        coherenceDelta: 0,
      };
    }

    const latest = data[data.length - 1];
    const prev = data.length > 1 ? data[data.length - 2] : latest;

    const sumSpectral = data.reduce((acc, item) => acc + item.spectralRate, 0);
    const sumCoherence = data.reduce((acc, item) => acc + item.neuralCoherence, 0);

    return {
      latestSpectral: latest.spectralRate,
      latestCoherence: latest.neuralCoherence,
      avgSpectral: sumSpectral / data.length,
      avgCoherence: sumCoherence / data.length,
      spectralDelta: latest.spectralRate - prev.spectralRate,
      coherenceDelta: latest.neuralCoherence - prev.neuralCoherence,
    };
  }, [data]);

  const toggleSpectralSeries = () => {
    if (showSpectral && !showCoherence) return;
    setShowSpectral((prev) => !prev);
  };

  const toggleCoherenceSeries = () => {
    if (showCoherence && !showSpectral) return;
    setShowCoherence((prev) => !prev);
  };

  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-lg p-5 flex flex-col justify-between h-full">
      {/* Panel Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#00f0ff] shrink-0" aria-hidden="true" />
            <h3 className="text-xs font-semibold text-white uppercase tracking-widest">
              Evolución Temporal Espectral y Coherencia
            </h3>
          </div>
          <p className="text-[11px] font-mono text-white/50">
            {dataSourceLabel} · {data.length} muestras activas
          </p>
        </div>

        {/* Stream & 24h History Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenHistory24h && (
            <button
              type="button"
              onClick={onOpenHistory24h}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] font-mono font-medium bg-[#00f0ff]/10 border border-[#00f0ff]/40 text-[#00f0ff] hover:bg-[#00f0ff]/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00f0ff] whitespace-nowrap shrink-0"
            >
              <Clock className="w-3 h-3" aria-hidden="true" />
              <span>Histórico 24h</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleStream}
            disabled={!isAuthenticated}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] font-mono font-medium bg-white/5 border border-white/15 text-white/90 hover:bg-white/10 transition-colors disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00f0ff] whitespace-nowrap shrink-0"
          >
            {isLiveStreaming ? (
              <>
                <Pause className="w-3 h-3 text-amber-400" aria-hidden="true" />
                <span>Pausar Suscripción</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                <span>Reanudar Suscripción</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live Numeric Readouts (Tabular Numerals) */}
      <div className="grid grid-cols-2 gap-3 my-4">
        <div className="bg-[#07090e] border border-white/10 rounded-md p-3">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[10px] font-mono uppercase tracking-wider text-white/50">
              Tasa Espectral
            </span>
            <span
              className={`text-[10px] font-mono tabular-nums ${
                stats.spectralDelta >= 0 ? 'text-[#00f0ff]' : 'text-amber-400'
              }`}
            >
              {stats.spectralDelta >= 0 ? '+' : ''}
              {stats.spectralDelta.toFixed(1)} Hz
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-mono font-bold text-white tabular-nums">
              {stats.latestSpectral.toFixed(1)}
            </span>
            <span className="text-xs font-mono text-[#00f0ff]">Hz</span>
          </div>
          <div className="text-[10px] font-mono text-white/40 mt-1 tabular-nums">
            Promedio ventana: {stats.avgSpectral.toFixed(1)} Hz
          </div>
        </div>

        <div className="bg-[#07090e] border border-white/10 rounded-md p-3">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[10px] font-mono uppercase tracking-wider text-white/50">
              Índice Coherencia
            </span>
            <span
              className={`text-[10px] font-mono tabular-nums ${
                stats.coherenceDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {stats.coherenceDelta >= 0 ? '+' : ''}
              {stats.coherenceDelta.toFixed(1)} %
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-mono font-bold text-white tabular-nums">
              {stats.latestCoherence.toFixed(1)}
            </span>
            <span className="text-xs font-mono text-emerald-400">%</span>
          </div>
          <div className="text-[10px] font-mono text-white/40 mt-1 tabular-nums">
            Promedio ventana: {stats.avgCoherence.toFixed(1)} %
          </div>
        </div>
      </div>

      {/* Series Visibility Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleSpectralSeries}
            aria-pressed={showSpectral}
            className={`inline-flex items-center gap-2 px-2.5 py-1 rounded text-[11px] font-mono border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00f0ff] whitespace-nowrap shrink-0 ${
              showSpectral
                ? 'bg-[#00f0ff]/10 border-[#00f0ff]/40 text-[#00f0ff]'
                : 'bg-white/5 border-white/10 text-white/40 hover:text-white/70'
            }`}
          >
            <span className="w-3 h-0.5 bg-[#00f0ff] inline-block" aria-hidden="true" />
            <span>Tasa Espectral (Hz)</span>
          </button>

          <button
            type="button"
            onClick={toggleCoherenceSeries}
            aria-pressed={showCoherence}
            className={`inline-flex items-center gap-2 px-2.5 py-1 rounded text-[11px] font-mono border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 whitespace-nowrap shrink-0 ${
              showCoherence
                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
                : 'bg-white/5 border-white/10 text-white/40 hover:text-white/70'
            }`}
          >
            <span className="w-3 h-0.5 border-t-2 border-dashed border-emerald-400 inline-block" aria-hidden="true" />
            <span>Coherencia Neural (%)</span>
          </button>
        </div>

        <span className="text-[10px] font-mono text-white/40">
          Umbral armónico: 80 Hz
        </span>
      </div>

      {/* Main Recharts Dual-Axis Temporal Chart */}
      <div className="w-full h-[290px] bg-[#07090e] border border-white/10 rounded-md p-2 pt-4 relative">
        {data.length === 0 ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-center px-4 gap-3">
            <p className="text-xs font-mono text-white/80">
              {isAuthenticated
                ? 'Colección de telemetría sin registros reales todavía'
                : 'Autenticación requerida para lectura real de telemetría'}
            </p>
            <p className="text-[11px] text-white/50 max-w-sm leading-relaxed">
              {isAuthenticated
                ? 'Cero simulación activa. Registra una lectura real desde el panel de ingreso manual o espera datos reales en la colección telemetry de Firestore.'
                : 'Cero simulación activa. Inicia sesión con tu cuenta autorizada para sincronizar los registros reales desde Firestore.'}
            </p>
            {!isAuthenticated && onSignIn && (
              <button
                type="button"
                onClick={onSignIn}
                className="px-4 py-2 bg-[#00f0ff] text-[#050508] font-bold text-xs uppercase tracking-wider rounded hover:brightness-110 transition-all whitespace-nowrap shrink-0"
              >
                Iniciar Sesión Real
              </button>
            )}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="spectralGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00f0ff" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#00f0ff" stopOpacity={0.0} />
                </linearGradient>
              </defs>

              <CartesianGrid
                stroke="rgba(255, 255, 255, 0.06)"
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="timeLabel"
                stroke="#64748b"
                tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'var(--font-mono)' }}
                tickLine={false}
                axisLine={{ stroke: 'rgba(255, 255, 255, 0.1)' }}
                minTickGap={24}
              />

              <YAxis
                yAxisId="spectral"
                domain={[0, 'auto']}
                stroke="#00f0ff"
                tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'var(--font-mono)' }}
                tickLine={false}
                axisLine={false}
                width={38}
              />

              <YAxis
                yAxisId="coherence"
                orientation="right"
                domain={[0, 100]}
                stroke="#10b981"
                tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'var(--font-mono)' }}
                tickLine={false}
                axisLine={false}
                width={36}
                unit="%"
              />

              <Tooltip
                content={<CustomTemporalTooltip />}
                cursor={{ stroke: 'rgba(255, 255, 255, 0.2)', strokeDasharray: '3 3' }}
              />

              <ReferenceLine
                yAxisId="spectral"
                y={80}
                stroke="rgba(0, 240, 255, 0.25)"
                strokeDasharray="4 4"
              />

              {showSpectral && (
                <Area
                  yAxisId="spectral"
                  type="monotone"
                  dataKey="spectralRate"
                  name="Tasa Espectral (Hz)"
                  stroke="#00f0ff"
                  strokeWidth={2}
                  fill="url(#spectralGradient)"
                  dot={false}
                  activeDot={{ r: 4, fill: '#00f0ff', stroke: '#050508', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              )}

              {showSpectral && showRawOverlay && (
                <Line
                  yAxisId="spectral"
                  type="monotone"
                  dataKey="rawSpectralRate"
                  name="Señal Cruda (Hz)"
                  stroke="#f59e0b"
                  strokeWidth={1.5}
                  strokeDasharray="2 3"
                  dot={false}
                  isAnimationActive={false}
                />
              )}

              {showCoherence && (
                <Line
                  yAxisId="coherence"
                  type="monotone"
                  dataKey="neuralCoherence"
                  name="Coherencia Neural (%)"
                  stroke="#10b981"
                  strokeWidth={2}
                  strokeDasharray="5 3"
                  dot={false}
                  activeDot={{ r: 4, fill: '#10b981', stroke: '#050508', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
