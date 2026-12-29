'use client';

import React from 'react';
import {
  DEFAULT_SPECTRAL_FILTER,
  detectActivePreset,
  NotchFrequency,
  SPECTRAL_FILTER_PRESETS,
  SpectralFilterConfig,
  SpectralFilterPreset,
} from '../lib/signal-processing';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';

interface SpectralFilterPanelProps {
  config: SpectralFilterConfig;
  onChange: (next: SpectralFilterConfig) => void;
  hasRealTelemetry: boolean;
  attenuatedCount: number;
  totalCount: number;
  avgNoiseReductionHz: number;
  rawCoherence: number;
  filteredCoherence: number;
}

export function SpectralFilterPanel({
  config,
  onChange,
  hasRealTelemetry,
  attenuatedCount,
  totalCount,
  avgNoiseReductionHz,
  rawCoherence,
  filteredCoherence,
}: SpectralFilterPanelProps) {
  const handleBandMinChange = (val: number) => {
    const safeMin = Math.min(val, config.bandpassMaxHz - 10);
    onChange({ ...config, bandpassMinHz: safeMin });
  };

  const handleBandMaxChange = (val: number) => {
    const safeMax = Math.max(val, config.bandpassMinHz + 10);
    onChange({ ...config, bandpassMaxHz: safeMax });
  };

  const coherenceDiff = filteredCoherence - rawCoherence;
  const activePreset = detectActivePreset(config);

  const handleApplyPreset = (preset: SpectralFilterPreset) => {
    onChange({
      ...preset.settings,
      showRawOverlay: config.showRawOverlay,
    });
  };

  return (
    <section
      aria-label="Filtrado espectral digital de señal"
      className="bg-white/[0.03] border border-white/10 rounded-lg p-5 mb-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4 mb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#00f0ff] shrink-0" aria-hidden="true" />
            <h2 className="text-xs font-semibold text-white uppercase tracking-widest">
              Filtrado Espectral Digital (Aislamiento de Ruido Previo a Coherencia)
            </h2>
          </div>
          <p className="text-[11px] text-white/55">
            Procesamiento numérico sobre registros reales de Firestore: recorte paso-banda,
            supresión notch de red eléctrica (50/60 Hz) y suavizado temporal antes de calcular el
            índice compuesto.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onChange({ ...config, enabled: !config.enabled })}
            aria-pressed={config.enabled}
            className={`px-3 py-1.5 rounded text-[11px] font-mono font-bold border transition-colors whitespace-nowrap shrink-0 ${
              config.enabled
                ? 'bg-[#00f0ff]/15 border-[#00f0ff]/50 text-[#00f0ff]'
                : 'bg-white/5 border-white/15 text-white/60 hover:text-white'
            }`}
          >
            {config.enabled ? 'Filtro Activo' : 'Filtro Desactivado (Crudo)'}
          </button>

          <button
            type="button"
            onClick={() => onChange({ ...config, showRawOverlay: !config.showRawOverlay })}
            aria-pressed={config.showRawOverlay}
            disabled={!config.enabled}
            className={`px-3 py-1.5 rounded text-[11px] font-mono border transition-colors disabled:opacity-40 whitespace-nowrap shrink-0 ${
              config.showRawOverlay && config.enabled
                ? 'bg-amber-500/10 border-amber-400/40 text-amber-300'
                : 'bg-white/5 border-white/15 text-white/60 hover:text-white'
            }`}
          >
            {config.showRawOverlay ? 'Superposición Cruda: Sí' : 'Superposición Cruda: No'}
          </button>

          <button
            type="button"
            onClick={() => onChange(DEFAULT_SPECTRAL_FILTER)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-[11px] font-mono bg-white/5 border border-white/15 text-white/70 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Restablecer</span>
          </button>
        </div>
      </div>

      {/* Quick Preset Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-4 border-b border-white/10">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-mono text-white/55 uppercase tracking-wider">
            Presets Rápidos:
          </span>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#07090e] border border-white/10 rounded-md">
            {SPECTRAL_FILTER_PRESETS.map((preset) => {
              const isActive = activePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  aria-pressed={isActive}
                  title={preset.description}
                  className={`px-3 py-1.5 rounded text-[11px] font-mono transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#00f0ff] text-[#050508] font-bold'
                      : 'text-white/70 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <span className="text-[11px] font-mono text-white/45">
          {activePreset === 'personalizado'
            ? 'Configuración personalizada'
            : SPECTRAL_FILTER_PRESETS.find((p) => p.id === activePreset)?.description}
        </span>
      </div>

      {/* Controls Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
        {/* Bandpass Min */}
        <div className="bg-[#07090e] border border-white/10 rounded-md p-3.5 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <label htmlFor="bandpass-min" className="text-white/60">
              Corte Inferior (Paso-Banda)
            </label>
            <span className="text-[#00f0ff] font-semibold tabular-nums">
              {config.bandpassMinHz} Hz
            </span>
          </div>
          <input
            id="bandpass-min"
            type="range"
            min={0}
            max={45}
            step={1}
            disabled={!config.enabled}
            value={config.bandpassMinHz}
            onChange={(e) => handleBandMinChange(Number(e.target.value))}
            className="w-full accent-[#00f0ff] disabled:opacity-40"
          />
          <p className="text-[10px] font-mono text-white/40">
            Atenúa deriva sub-banda por debajo de {config.bandpassMinHz} Hz
          </p>
        </div>

        {/* Bandpass Max */}
        <div className="bg-[#07090e] border border-white/10 rounded-md p-3.5 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <label htmlFor="bandpass-max" className="text-white/60">
              Corte Superior (Paso-Banda)
            </label>
            <span className="text-[#00f0ff] font-semibold tabular-nums">
              {config.bandpassMaxHz} Hz
            </span>
          </div>
          <input
            id="bandpass-max"
            type="range"
            min={60}
            max={150}
            step={5}
            disabled={!config.enabled}
            value={config.bandpassMaxHz}
            onChange={(e) => handleBandMaxChange(Number(e.target.value))}
            className="w-full accent-[#00f0ff] disabled:opacity-40"
          />
          <p className="text-[10px] font-mono text-white/40">
            Limita picos espurios sobre {config.bandpassMaxHz} Hz
          </p>
        </div>

        {/* Notch + Smoothing */}
        <div className="bg-[#07090e] border border-white/10 rounded-md p-3.5 space-y-3">
          <div className="space-y-1.5">
            <span className="block text-[11px] font-mono text-white/60">
              Filtro Notch Red Eléctrica (EMI)
            </span>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'off', label: 'Off' },
                  { id: '50', label: '50 Hz' },
                  { id: '60', label: '60 Hz' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!config.enabled}
                  onClick={() => onChange({ ...config, notchHz: opt.id as NotchFrequency })}
                  className={`py-1 rounded text-[11px] font-mono border transition-colors disabled:opacity-40 ${
                    config.notchHz === opt.id
                      ? 'bg-[#00f0ff]/15 border-[#00f0ff]/50 text-[#00f0ff]'
                      : 'bg-white/5 border-white/10 text-white/60 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[11px] font-mono text-white/60">
              Ventana Media Móvil (Muestras)
            </span>
            <div className="grid grid-cols-4 gap-1">
              {([1, 3, 5, 7] as const).map((win) => (
                <button
                  key={win}
                  type="button"
                  disabled={!config.enabled}
                  onClick={() => onChange({ ...config, smoothingWindow: win })}
                  className={`py-1 rounded text-[11px] font-mono border transition-colors disabled:opacity-40 ${
                    config.smoothingWindow === win
                      ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                      : 'bg-white/5 border-white/10 text-white/60 hover:text-white'
                  }`}
                >
                  {win === 1 ? '1 (Off)' : `${win}x`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Deterministic Filter Telemetry */}
        <div className="bg-[#07090e] border border-white/10 rounded-md p-3.5 space-y-2 text-[11px] font-mono tabular-nums">
          <span className="block text-white/60 uppercase tracking-wider text-[10px]">
            Resultado del Filtrado Real
          </span>
          <div className="flex justify-between">
            <span className="text-white/50">Muestras atenuadas:</span>
            <span className="text-white">
              {hasRealTelemetry ? `${attenuatedCount} / ${totalCount}` : '--'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-white/50">Delta ruido medio:</span>
            <span className="text-[#00f0ff]">
              {hasRealTelemetry ? `${avgNoiseReductionHz.toFixed(2)} Hz` : '-- Hz'}
            </span>
          </div>
          <div className="flex justify-between pt-1.5 border-t border-white/10">
            <span className="text-white/50">Coherencia (Cruda vs Limpia):</span>
            <span className="text-emerald-400">
              {hasRealTelemetry
                ? `${rawCoherence.toFixed(1)}% → ${filteredCoherence.toFixed(1)}% (${
                    coherenceDiff >= 0 ? '+' : ''
                  }${coherenceDiff.toFixed(1)})`
                : '-- %'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
