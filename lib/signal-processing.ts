export type NotchFrequency = 'off' | '50' | '60';

export interface SpectralFilterConfig {
  enabled: boolean;
  bandpassMinHz: number;
  bandpassMaxHz: number;
  notchHz: NotchFrequency;
  smoothingWindow: 1 | 3 | 5 | 7;
  showRawOverlay: boolean;
}

export const DEFAULT_SPECTRAL_FILTER: SpectralFilterConfig = {
  enabled: true,
  bandpassMinHz: 10,
  bandpassMaxHz: 110,
  notchHz: '60',
  smoothingWindow: 3,
  showRawOverlay: true,
};

export type SpectralFilterPresetId = 'suave' | 'moderado' | 'estricto';

export interface SpectralFilterPreset {
  id: SpectralFilterPresetId;
  label: string;
  description: string;
  settings: Omit<SpectralFilterConfig, 'showRawOverlay'>;
}

export const SPECTRAL_FILTER_PRESETS: SpectralFilterPreset[] = [
  {
    id: 'suave',
    label: 'Filtro Suave',
    description: 'Banda amplia (5–130 Hz) · Sin notch · Suavizado 3x',
    settings: {
      enabled: true,
      bandpassMinHz: 5,
      bandpassMaxHz: 130,
      notchHz: 'off',
      smoothingWindow: 3,
    },
  },
  {
    id: 'moderado',
    label: 'Moderado',
    description: 'Banda balanceada (10–110 Hz) · Notch 60 Hz · Suavizado 3x',
    settings: {
      enabled: true,
      bandpassMinHz: 10,
      bandpassMaxHz: 110,
      notchHz: '60',
      smoothingWindow: 3,
    },
  },
  {
    id: 'estricto',
    label: 'Estricto',
    description: 'Banda acotada (20–95 Hz) · Notch 60 Hz · Suavizado 7x',
    settings: {
      enabled: true,
      bandpassMinHz: 20,
      bandpassMaxHz: 95,
      notchHz: '60',
      smoothingWindow: 7,
    },
  },
];

export function detectActivePreset(
  config: SpectralFilterConfig
): SpectralFilterPresetId | 'personalizado' {
  for (const preset of SPECTRAL_FILTER_PRESETS) {
    const s = preset.settings;
    if (
      config.enabled === s.enabled &&
      config.bandpassMinHz === s.bandpassMinHz &&
      config.bandpassMaxHz === s.bandpassMaxHz &&
      config.notchHz === s.notchHz &&
      config.smoothingWindow === s.smoothingWindow
    ) {
      return preset.id;
    }
  }
  return 'personalizado';
}

export interface RawTelemetryInput {
  ionicTemp: number;
  psionicDensity: number;
  spectralRate: number;
  timestamp: unknown;
}

export interface FilteredTelemetryPoint {
  rawIonicTemp: number;
  rawPsionicDensity: number;
  rawSpectralRate: number;
  filteredIonicTemp: number;
  filteredPsionicDensity: number;
  filteredSpectralRate: number;
  rawCoherence: number;
  filteredCoherence: number;
  wasAttenuated: boolean;
  timestamp: unknown;
}

export function computeCoherenceFromValues(
  ionicTemp: number,
  psionicDensity: number,
  spectralRate: number
): number {
  const ionicScore = Math.min(1, Math.max(0, ionicTemp / 500));
  const psionicNormalized = psionicDensity > 1.5 ? psionicDensity / 100 : psionicDensity;
  const psionicScore = Math.min(1, Math.max(0, psionicNormalized));
  const spectralScore = Math.min(1, Math.max(0, spectralRate / 100));
  const combined = (ionicScore * 0.3 + psionicScore * 0.3 + spectralScore * 0.4) * 100;
  return Number(combined.toFixed(1));
}

function movingAverage(values: number[], index: number, windowSize: number): number {
  if (windowSize <= 1) return values[index];
  const half = Math.floor(windowSize / 2);
  const start = Math.max(0, index - half);
  const end = Math.min(values.length - 1, index + half);
  let sum = 0;
  let count = 0;
  for (let i = start; i <= end; i++) {
    sum += values[i];
    count += 1;
  }
  return count > 0 ? sum / count : values[index];
}

export function applySpectralFilterPipeline(
  records: RawTelemetryInput[],
  config: SpectralFilterConfig
): {
  points: FilteredTelemetryPoint[];
  attenuatedCount: number;
  avgNoiseReductionHz: number;
} {
  if (records.length === 0) {
    return { points: [], attenuatedCount: 0, avgNoiseReductionHz: 0 };
  }

  const rawSpectrals = records.map((r) => Number(r.spectralRate ?? 0));
  const rawIonics = records.map((r) => Number(r.ionicTemp ?? 0));
  const rawPsionics = records.map((r) => Number(r.psionicDensity ?? 0));

  if (!config.enabled) {
    const points = records.map((r, i) => {
      const coherence = computeCoherenceFromValues(
        rawIonics[i],
        rawPsionics[i],
        rawSpectrals[i]
      );
      return {
        rawIonicTemp: rawIonics[i],
        rawPsionicDensity: rawPsionics[i],
        rawSpectralRate: rawSpectrals[i],
        filteredIonicTemp: rawIonics[i],
        filteredPsionicDensity: rawPsionics[i],
        filteredSpectralRate: rawSpectrals[i],
        rawCoherence: coherence,
        filteredCoherence: coherence,
        wasAttenuated: false,
        timestamp: r.timestamp,
      };
    });
    return { points, attenuatedCount: 0, avgNoiseReductionHz: 0 };
  }

  // Step 1: Band-pass clamping + Notch suppression (50 Hz or 60 Hz mains EMI ±2 Hz)
  const notchCenter = config.notchHz === 'off' ? null : Number(config.notchHz);
  const stage1Spectral = rawSpectrals.map((val, idx) => {
    let clean = val;

    // Notch filter: interpolate from adjacent samples if inside ±2 Hz mains interference band
    if (notchCenter !== null && Math.abs(clean - notchCenter) <= 2) {
      const prev = idx > 0 ? rawSpectrals[idx - 1] : clean;
      const next = idx < rawSpectrals.length - 1 ? rawSpectrals[idx + 1] : clean;
      const neighborAvg = (prev + next) / 2;
      // Blend toward neighbor average if outside notch, or attenuate residual 60Hz spike
      clean = Math.abs(neighborAvg - notchCenter) > 2 ? neighborAvg : clean * 0.85;
    }

    // Band-pass limits
    if (clean < config.bandpassMinHz) clean = config.bandpassMinHz;
    if (clean > config.bandpassMaxHz) clean = config.bandpassMaxHz;
    return clean;
  });

  // Step 2: Temporal smoothing window (moving average) on spectral, ionic, and psionic channels
  let attenuatedCount = 0;
  let totalDeltaHz = 0;

  const points: FilteredTelemetryPoint[] = records.map((r, i) => {
    const filteredSpectral = Number(
      movingAverage(stage1Spectral, i, config.smoothingWindow).toFixed(2)
    );
    const filteredIonic = Number(
      movingAverage(rawIonics, i, config.smoothingWindow).toFixed(1)
    );
    const filteredPsionic = Number(
      movingAverage(rawPsionics, i, config.smoothingWindow).toFixed(3)
    );

    const deltaHz = Math.abs(rawSpectrals[i] - filteredSpectral);
    const wasAttenuated = deltaHz > 0.05;
    if (wasAttenuated) attenuatedCount += 1;
    totalDeltaHz += deltaHz;

    const rawCoherence = computeCoherenceFromValues(
      rawIonics[i],
      rawPsionics[i],
      rawSpectrals[i]
    );
    const filteredCoherence = computeCoherenceFromValues(
      filteredIonic,
      filteredPsionic,
      filteredSpectral
    );

    return {
      rawIonicTemp: rawIonics[i],
      rawPsionicDensity: rawPsionics[i],
      rawSpectralRate: rawSpectrals[i],
      filteredIonicTemp: filteredIonic,
      filteredPsionicDensity: filteredPsionic,
      filteredSpectralRate: filteredSpectral,
      rawCoherence,
      filteredCoherence,
      wasAttenuated,
      timestamp: r.timestamp,
    };
  });

  return {
    points,
    attenuatedCount,
    avgNoiseReductionHz: Number((totalDeltaHz / records.length).toFixed(2)),
  };
}
