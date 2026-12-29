'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  aggregateTelemetry24h,
  AggregationInterval,
  fetchTelemetryLast24Hours,
  HistoricalBucketPoint,
} from '../lib/telemetry-aggregation';
import { RawTelemetryInput, SpectralFilterConfig } from '../lib/signal-processing';
import { Clock, RefreshCw, X } from 'lucide-react';

interface TelemetryHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAuthenticated: boolean;
  filterConfig: SpectralFilterConfig;
  onSignIn?: () => void;
}

interface HistoryTooltipPayload {
  payload?: HistoricalBucketPoint;
}

function HistoricalIntervalTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: HistoryTooltipPayload[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const bucket = payload[0]?.payload;
  if (!bucket) return null;

  return (
    <div className="bg-[#07090e]/95 border border-white/15 rounded-md px-3.5 py-2.5 shadow-xl text-xs font-mono tabular-nums">
      <div className="text-white/70 border-b border-white/10 pb-1.5 mb-2 flex items-center justify-between gap-4">
        <span>{bucket.rangeLabel}</span>
        <span className="text-[#00f0ff]">{bucket.sampleCount} muestras</span>
      </div>
      {bucket.sampleCount === 0 ? (
        <p className="text-white/45 text-[11px]">Sin registros reales en este intervalo</p>
      ) : (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-6">
            <span className="text-[#00f0ff]">Tasa Espectral Media</span>
            <span className="text-white font-semibold">
              {bucket.avgSpectralRate?.toFixed(2)} Hz
            </span>
          </div>
          <div className="flex items-center justify-between gap-6 text-[10px] text-white/50">
            <span>Rango Espectral</span>
            <span>
              {bucket.minSpectralRate?.toFixed(1)} – {bucket.maxSpectralRate?.toFixed(1)} Hz
            </span>
          </div>
          <div className="flex items-center justify-between gap-6 pt-1 border-t border-white/10">
            <span className="text-emerald-400">Coherencia Neural Media</span>
            <span className="text-white font-semibold">
              {bucket.avgNeuralCoherence?.toFixed(1)} %
            </span>
          </div>
          <div className="flex items-center justify-between gap-6 text-[10px] text-white/50">
            <span>Temp: {bucket.avgIonicTemp?.toFixed(1)} MK</span>
            <span>Psiónica: {bucket.avgPsionicDensity?.toFixed(3)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export function TelemetryHistoryModal({
  isOpen,
  onClose,
  isAuthenticated,
  filterConfig,
  onSignIn,
}: TelemetryHistoryModalProps) {
  const [interval, setInterval] = useState<AggregationInterval>('1h');
  const [onlyActiveBuckets, setOnlyActiveBuckets] = useState(false);
  const [applyFilter, setApplyFilter] = useState(true);
  const [rawRecords, setRawRecords] = useState<RawTelemetryInput[]>([]);
  const [referenceNowMs, setReferenceNowMs] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const load24hData = useCallback(async () => {
    setErrorMsg(null);
    if (!isAuthenticated) {
      setRawRecords([]);
      setReferenceNowMs(Date.now());
      return;
    }

    setIsLoading(true);
    try {
      const records = await fetchTelemetryLast24Hours(isAuthenticated);
      setRawRecords(records);
      setReferenceNowMs(Date.now());
    } catch (error: unknown) {
      const msg =
        error instanceof Error
          ? error.message
          : 'No se pudo consultar el historial de 24 horas en Firestore.';
      setErrorMsg(
        msg.includes('permission') || msg.includes('PERMISSION_DENIED')
          ? 'Permiso denegado al consultar la colección telemetry de Firestore.'
          : msg
      );
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      void load24hData();
    }, 0);
    return () => clearTimeout(timer);
  }, [isOpen, load24hData]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const aggregated = useMemo(() => {
    if (referenceNowMs === 0) {
      return {
        buckets: [] as HistoricalBucketPoint[],
        summary: {
          totalSamples: 0,
          activeBuckets: 0,
          totalBuckets: 0,
          avgSpectralRate: null,
          avgNeuralCoherence: null,
          minSpectralRate: null,
          maxSpectralRate: null,
        },
      };
    }
    return aggregateTelemetry24h(
      rawRecords,
      interval,
      applyFilter,
      filterConfig,
      referenceNowMs
    );
  }, [rawRecords, interval, applyFilter, filterConfig, referenceNowMs]);

  const chartBuckets = useMemo(
    () =>
      onlyActiveBuckets
        ? aggregated.buckets.filter((b) => b.sampleCount > 0)
        : aggregated.buckets,
    [aggregated.buckets, onlyActiveBuckets]
  );

  const activeRowsDesc = useMemo(
    () => [...aggregated.buckets].filter((b) => b.sampleCount > 0).reverse(),
    [aggregated.buckets]
  );

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="telemetry-24h-title"
      className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-[#090d16] border border-white/15 rounded-lg w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-[#00f0ff] shrink-0" aria-hidden="true" />
            <div>
              <h2 id="telemetry-24h-title" className="text-sm font-semibold text-white">
                Evolución Histórica de Telemetría (Ventana 24 Horas)
              </h2>
              <p className="text-[11px] font-mono text-white/50">
                Agregación real de Firestore por intervalos · Cero interpolación sintética
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar análisis histórico"
            className="p-1.5 rounded text-white/60 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Controls Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono text-white/55 uppercase">
                Intervalo:
              </span>
              <div className="flex items-center gap-1 p-1 bg-[#050508] border border-white/10 rounded-md">
                {(
                  [
                    { id: '15m', label: '15 min' },
                    { id: '1h', label: '1 hora' },
                    { id: '4h', label: '4 horas' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setInterval(opt.id)}
                    aria-pressed={interval === opt.id}
                    className={`px-3 py-1 rounded text-[11px] font-mono transition-colors whitespace-nowrap shrink-0 ${
                      interval === opt.id
                        ? 'bg-[#00f0ff] text-[#050508] font-bold'
                        : 'text-white/70 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setApplyFilter((prev) => !prev)}
                aria-pressed={applyFilter}
                className={`px-3 py-1.5 rounded text-[11px] font-mono border transition-colors whitespace-nowrap shrink-0 ${
                  applyFilter
                    ? 'bg-[#00f0ff]/10 border-[#00f0ff]/40 text-[#00f0ff]'
                    : 'bg-white/5 border-white/15 text-white/65 hover:text-white'
                }`}
              >
                {applyFilter ? 'Filtro Espectral: Activo' : 'Datos Crudos Firestore'}
              </button>

              <button
                type="button"
                onClick={() => setOnlyActiveBuckets((prev) => !prev)}
                aria-pressed={onlyActiveBuckets}
                className={`px-3 py-1.5 rounded text-[11px] font-mono border transition-colors whitespace-nowrap shrink-0 ${
                  onlyActiveBuckets
                    ? 'bg-emerald-500/10 border-emerald-400/40 text-emerald-300'
                    : 'bg-white/5 border-white/15 text-white/65 hover:text-white'
                }`}
              >
                {onlyActiveBuckets ? 'Solo Intervalos Activos' : 'Eje 24h Completo'}
              </button>

              <button
                type="button"
                onClick={load24hData}
                disabled={isLoading || !isAuthenticated}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] font-mono bg-white/5 border border-white/15 text-white/85 hover:bg-white/10 transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{isLoading ? 'Consultando...' : 'Actualizar'}</span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="text-xs font-mono text-red-300 bg-red-950/40 border border-red-500/40 rounded px-3.5 py-2.5">
              {errorMsg}
            </div>
          )}

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono tabular-nums">
            <div className="bg-[#050508] border border-white/10 rounded-md p-3.5">
              <span className="block text-[10px] uppercase text-white/45">
                Muestras Reales (24h)
              </span>
              <span className="text-xl font-bold text-white mt-1 block">
                {aggregated.summary.totalSamples}
              </span>
            </div>
            <div className="bg-[#050508] border border-white/10 rounded-md p-3.5">
              <span className="block text-[10px] uppercase text-white/45">
                Intervalos con Lectura
              </span>
              <span className="text-xl font-bold text-[#00f0ff] mt-1 block">
                {aggregated.summary.activeBuckets}{' '}
                <span className="text-xs text-white/40 font-normal">
                  / {aggregated.summary.totalBuckets}
                </span>
              </span>
            </div>
            <div className="bg-[#050508] border border-white/10 rounded-md p-3.5">
              <span className="block text-[10px] uppercase text-white/45">
                Tasa Espectral Media
              </span>
              <span className="text-xl font-bold text-white mt-1 block">
                {aggregated.summary.avgSpectralRate !== null
                  ? `${aggregated.summary.avgSpectralRate.toFixed(1)} Hz`
                  : '-- Hz'}
              </span>
              {aggregated.summary.minSpectralRate !== null && (
                <span className="text-[10px] text-white/40 block mt-0.5">
                  Min {aggregated.summary.minSpectralRate.toFixed(1)} · Max{' '}
                  {aggregated.summary.maxSpectralRate?.toFixed(1)} Hz
                </span>
              )}
            </div>
            <div className="bg-[#050508] border border-white/10 rounded-md p-3.5">
              <span className="block text-[10px] uppercase text-white/45">
                Coherencia Neural Media
              </span>
              <span className="text-xl font-bold text-emerald-400 mt-1 block">
                {aggregated.summary.avgNeuralCoherence !== null
                  ? `${aggregated.summary.avgNeuralCoherence.toFixed(1)} %`
                  : '-- %'}
              </span>
            </div>
          </div>

          {/* 24h Recharts Chart */}
          <div className="w-full h-[290px] bg-[#050508] border border-white/10 rounded-md p-3 pt-4">
            {!isAuthenticated ? (
              <div className="w-full h-full flex flex-col items-center justify-center text-center gap-3 px-4">
                <p className="text-xs font-mono text-white/80">
                  Autenticación requerida para consultar el histórico de 24 horas
                </p>
                <p className="text-[11px] text-white/50 max-w-md">
                  No se generan series históricas simuladas. Inicia sesión para consultar los
                  intervalos reales almacenados en Firestore.
                </p>
                {onSignIn && (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="px-4 py-2 bg-[#00f0ff] text-[#050508] font-bold text-xs uppercase tracking-wider rounded hover:brightness-110 transition-all"
                  >
                    Iniciar Sesión Real
                  </button>
                )}
              </div>
            ) : isLoading ? (
              <div className="w-full h-full flex items-center justify-center text-xs font-mono text-white/55">
                Consultando lecturas reales de las últimas 24 horas...
              </div>
            ) : aggregated.summary.totalSamples === 0 ? (
              <div className="w-full h-full flex flex-col items-center justify-center text-center px-4 gap-1.5">
                <p className="text-xs font-mono text-white/75">
                  Sin registros reales en las últimas 24 horas
                </p>
                <p className="text-[11px] text-white/45 max-w-md">
                  Cuando existan lecturas de telemetría dentro de las últimas 24h en Firestore,
                  aparecerán agregadas aquí por intervalos de {interval}.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={chartBuckets}
                  margin={{ top: 8, right: 10, left: -10, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="historySpectralGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00f0ff" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#00f0ff" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    stroke="rgba(255, 255, 255, 0.06)"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    stroke="#64748b"
                    tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'var(--font-mono)' }}
                    tickLine={false}
                    axisLine={{ stroke: 'rgba(255, 255, 255, 0.1)' }}
                    minTickGap={20}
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
                    content={<HistoricalIntervalTooltip />}
                    cursor={{ stroke: 'rgba(255, 255, 255, 0.2)', strokeDasharray: '3 3' }}
                  />
                  <Area
                    yAxisId="spectral"
                    type="monotone"
                    dataKey="avgSpectralRate"
                    name="Tasa Espectral Media (Hz)"
                    stroke="#00f0ff"
                    strokeWidth={2}
                    fill="url(#historySpectralGrad)"
                    connectNulls={false}
                    dot={{ r: 2.5, fill: '#00f0ff', strokeWidth: 0 }}
                    activeDot={{ r: 4, fill: '#00f0ff', stroke: '#050508', strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                  <Line
                    yAxisId="coherence"
                    type="monotone"
                    dataKey="avgNeuralCoherence"
                    name="Coherencia Media (%)"
                    stroke="#10b981"
                    strokeWidth={2}
                    strokeDasharray="5 3"
                    connectNulls={false}
                    dot={{ r: 2.5, fill: '#10b981', strokeWidth: 0 }}
                    activeDot={{ r: 4, fill: '#10b981', stroke: '#050508', strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Aggregated Intervals Table */}
          {activeRowsDesc.length > 0 && (
            <div className="bg-[#050508] border border-white/10 rounded-md overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between text-[11px] font-mono text-white/60">
                <span>Detalle por Intervalos con Lecturas</span>
                <span className="tabular-nums">{activeRowsDesc.length} bloques activos</span>
              </div>
              <div className="max-h-48 overflow-y-auto overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
                  <thead className="sticky top-0 bg-[#090d16] border-b border-white/10 text-[10px] uppercase text-white/50">
                    <tr>
                      <th className="py-2 px-4 font-medium">Intervalo</th>
                      <th className="py-2 px-3 font-medium text-right">Muestras</th>
                      <th className="py-2 px-3 font-medium text-right">Espectral Media</th>
                      <th className="py-2 px-3 font-medium text-right">Mín / Máx</th>
                      <th className="py-2 px-3 font-medium text-right">Coherencia</th>
                      <th className="py-2 px-4 font-medium text-right">Temp. Media</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-[11px]">
                    {activeRowsDesc.map((row) => (
                      <tr key={row.bucketStartMs} className="hover:bg-white/[0.02]">
                        <td className="py-2 px-4 text-white/85 whitespace-nowrap">
                          {row.rangeLabel}
                        </td>
                        <td className="py-2 px-3 text-right text-white/60">
                          {row.sampleCount}
                        </td>
                        <td className="py-2 px-3 text-right text-[#00f0ff]">
                          {row.avgSpectralRate?.toFixed(2)} Hz
                        </td>
                        <td className="py-2 px-3 text-right text-white/55">
                          {row.minSpectralRate?.toFixed(1)} – {row.maxSpectralRate?.toFixed(1)}
                        </td>
                        <td className="py-2 px-3 text-right text-emerald-400">
                          {row.avgNeuralCoherence?.toFixed(1)} %
                        </td>
                        <td className="py-2 px-4 text-right text-white/75">
                          {row.avgIonicTemp?.toFixed(1)} MK
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
