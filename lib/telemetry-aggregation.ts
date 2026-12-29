import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  Timestamp,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  applySpectralFilterPipeline,
  computeCoherenceFromValues,
  RawTelemetryInput,
  SpectralFilterConfig,
} from './signal-processing';

export type AggregationInterval = '15m' | '1h' | '4h';

export interface HistoricalBucketPoint {
  bucketStartMs: number;
  bucketEndMs: number;
  label: string;
  rangeLabel: string;
  sampleCount: number;
  avgSpectralRate: number | null;
  minSpectralRate: number | null;
  maxSpectralRate: number | null;
  avgNeuralCoherence: number | null;
  minNeuralCoherence: number | null;
  maxNeuralCoherence: number | null;
  avgIonicTemp: number | null;
  avgPsionicDensity: number | null;
}

export interface Historical24hSummary {
  totalSamples: number;
  activeBuckets: number;
  totalBuckets: number;
  avgSpectralRate: number | null;
  avgNeuralCoherence: number | null;
  minSpectralRate: number | null;
  maxSpectralRate: number | null;
}

function resolveTimestampMs(ts: unknown): number | null {
  if (
    ts &&
    typeof ts === 'object' &&
    'toDate' in ts &&
    typeof (ts as { toDate: () => Date }).toDate === 'function'
  ) {
    return (ts as { toDate: () => Date }).toDate().getTime();
  }
  if (ts instanceof Date) return ts.getTime();
  if (typeof ts === 'number' && Number.isFinite(ts)) return ts;
  if (typeof ts === 'string') {
    const ms = new Date(ts).getTime();
    return Number.isNaN(ms) ? null : ms;
  }
  return null;
}

export async function fetchTelemetryLast24Hours(
  isAuthenticated: boolean
): Promise<RawTelemetryInput[]> {
  if (!isAuthenticated) return [];

  const now = new Date();
  const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const pathForGetDocs = 'telemetry';

  try {
    const q = query(
      collection(db, pathForGetDocs),
      where('timestamp', '>=', Timestamp.fromDate(cutoff)),
      orderBy('timestamp', 'asc'),
      limit(1000)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const raw = docSnap.data() as {
        ionicTemp?: number;
        psionicDensity?: number;
        spectralRate?: number;
        timestamp?: unknown;
      };
      return {
        ionicTemp: Number(raw.ionicTemp ?? 0),
        psionicDensity: Number(raw.psionicDensity ?? 0),
        spectralRate: Number(raw.spectralRate ?? 0),
        timestamp: raw.timestamp,
      };
    });
  } catch (error) {
    throw handleFirestoreError(error, OperationType.LIST, pathForGetDocs);
  }
}

function getIntervalMs(interval: AggregationInterval): number {
  switch (interval) {
    case '15m':
      return 15 * 60 * 1000;
    case '1h':
      return 60 * 60 * 1000;
    case '4h':
      return 4 * 60 * 60 * 1000;
  }
}

function formatClock(ms: number): string {
  return new Date(ms).toLocaleTimeString('es-ES', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateTimeRange(startMs: number, endMs: number): string {
  const startDate = new Date(startMs);
  const dayStr = startDate.toLocaleDateString('es-CO', {
    day: '2-digit',
    month: '2-digit',
  });
  return `${dayStr} · ${formatClock(startMs)} – ${formatClock(endMs)}`;
}

export function aggregateTelemetry24h(
  rawRecords: RawTelemetryInput[],
  interval: AggregationInterval,
  applyFilter: boolean,
  filterConfig: SpectralFilterConfig,
  referenceNowMs: number
): {
  buckets: HistoricalBucketPoint[];
  summary: Historical24hSummary;
} {
  const intervalMs = getIntervalMs(interval);
  const alignedEnd = Math.ceil(referenceNowMs / intervalMs) * intervalMs;
  const windowStart = alignedEnd - 24 * 60 * 60 * 1000;
  const bucketCount = Math.round((24 * 60 * 60 * 1000) / intervalMs);

  // Prepare values (either filtered via DSP pipeline or raw Firestore values)
  const processed = applyFilter
    ? applySpectralFilterPipeline(rawRecords, filterConfig).points.map((p) => ({
        timestampMs: resolveTimestampMs(p.timestamp),
        spectralRate: p.filteredSpectralRate,
        neuralCoherence: p.filteredCoherence,
        ionicTemp: p.filteredIonicTemp,
        psionicDensity: p.filteredPsionicDensity,
      }))
    : rawRecords.map((r) => ({
        timestampMs: resolveTimestampMs(r.timestamp),
        spectralRate: r.spectralRate,
        neuralCoherence: computeCoherenceFromValues(
          r.ionicTemp,
          r.psionicDensity,
          r.spectralRate
        ),
        ionicTemp: r.ionicTemp,
        psionicDensity: r.psionicDensity,
      }));

  // Group records into aligned buckets
  const grouped = new Map<number, typeof processed>();
  for (const item of processed) {
    if (item.timestampMs === null) continue;
    if (item.timestampMs < windowStart || item.timestampMs > alignedEnd) continue;
    const idx = Math.min(
      bucketCount - 1,
      Math.max(0, Math.floor((item.timestampMs - windowStart) / intervalMs))
    );
    const list = grouped.get(idx) ?? [];
    list.push(item);
    grouped.set(idx, list);
  }

  const buckets: HistoricalBucketPoint[] = [];
  let totalSamples = 0;
  let activeBuckets = 0;
  let spectralSumAll = 0;
  let coherenceSumAll = 0;
  let globalMinSpectral: number | null = null;
  let globalMaxSpectral: number | null = null;

  for (let i = 0; i < bucketCount; i++) {
    const startMs = windowStart + i * intervalMs;
    const endMs = startMs + intervalMs;
    const entries = grouped.get(i) ?? [];

    if (entries.length === 0) {
      buckets.push({
        bucketStartMs: startMs,
        bucketEndMs: endMs,
        label: formatClock(startMs),
        rangeLabel: formatDateTimeRange(startMs, endMs),
        sampleCount: 0,
        avgSpectralRate: null,
        minSpectralRate: null,
        maxSpectralRate: null,
        avgNeuralCoherence: null,
        minNeuralCoherence: null,
        maxNeuralCoherence: null,
        avgIonicTemp: null,
        avgPsionicDensity: null,
      });
      continue;
    }

    activeBuckets += 1;
    totalSamples += entries.length;

    let sumSpec = 0;
    let sumCoh = 0;
    let sumIonic = 0;
    let sumPsionic = 0;
    let minSpec = entries[0].spectralRate;
    let maxSpec = entries[0].spectralRate;
    let minCoh = entries[0].neuralCoherence;
    let maxCoh = entries[0].neuralCoherence;

    for (const entry of entries) {
      sumSpec += entry.spectralRate;
      sumCoh += entry.neuralCoherence;
      sumIonic += entry.ionicTemp;
      sumPsionic += entry.psionicDensity;
      if (entry.spectralRate < minSpec) minSpec = entry.spectralRate;
      if (entry.spectralRate > maxSpec) maxSpec = entry.spectralRate;
      if (entry.neuralCoherence < minCoh) minCoh = entry.neuralCoherence;
      if (entry.neuralCoherence > maxCoh) maxCoh = entry.neuralCoherence;

      spectralSumAll += entry.spectralRate;
      coherenceSumAll += entry.neuralCoherence;
      if (globalMinSpectral === null || entry.spectralRate < globalMinSpectral) {
        globalMinSpectral = entry.spectralRate;
      }
      if (globalMaxSpectral === null || entry.spectralRate > globalMaxSpectral) {
        globalMaxSpectral = entry.spectralRate;
      }
    }

    const n = entries.length;
    buckets.push({
      bucketStartMs: startMs,
      bucketEndMs: endMs,
      label: formatClock(startMs),
      rangeLabel: formatDateTimeRange(startMs, endMs),
      sampleCount: n,
      avgSpectralRate: Number((sumSpec / n).toFixed(2)),
      minSpectralRate: Number(minSpec.toFixed(2)),
      maxSpectralRate: Number(maxSpec.toFixed(2)),
      avgNeuralCoherence: Number((sumCoh / n).toFixed(1)),
      minNeuralCoherence: Number(minCoh.toFixed(1)),
      maxNeuralCoherence: Number(maxCoh.toFixed(1)),
      avgIonicTemp: Number((sumIonic / n).toFixed(1)),
      avgPsionicDensity: Number((sumPsionic / n).toFixed(3)),
    });
  }

  return {
    buckets,
    summary: {
      totalSamples,
      activeBuckets,
      totalBuckets: bucketCount,
      avgSpectralRate:
        totalSamples > 0 ? Number((spectralSumAll / totalSamples).toFixed(2)) : null,
      avgNeuralCoherence:
        totalSamples > 0 ? Number((coherenceSumAll / totalSamples).toFixed(1)) : null,
      minSpectralRate:
        globalMinSpectral !== null ? Number(globalMinSpectral.toFixed(2)) : null,
      maxSpectralRate:
        globalMaxSpectral !== null ? Number(globalMaxSpectral.toFixed(2)) : null,
    },
  };
}
