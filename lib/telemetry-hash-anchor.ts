export const TELEMETRY_SNAPSHOT_SCHEMA = 'lumina.telemetry.snapshot.v1';
export const TELEMETRY_SNAPSHOT_MAX_RECORDS = 28;

export interface TelemetrySnapshotInput {
  id: string;
  ionicTemp: number;
  psionicDensity: number;
  spectralRate: number;
  timestamp: unknown;
}

export interface TelemetrySnapshotHash {
  algorithm: 'SHA-256';
  schema: typeof TELEMETRY_SNAPSHOT_SCHEMA;
  hash: string;
  canonicalPayload: string;
  sourceRecordIds: string[];
  recordCount: number;
}

interface TimestampParts {
  seconds: number;
  nanoseconds: number;
}

function timestampToParts(value: unknown): TimestampParts {
  if (value && typeof value === 'object') {
    const candidate = value as {
      seconds?: number;
      nanoseconds?: number;
      toMillis?: () => number;
      toDate?: () => Date;
    };

    // Preserve Firestore Timestamp nanosecond precision when available.
    if (typeof candidate.seconds === 'number') {
      const nanoseconds = candidate.nanoseconds ?? 0;
      if (!Number.isInteger(candidate.seconds) || !Number.isInteger(nanoseconds) ||
          nanoseconds < 0 || nanoseconds >= 1_000_000_000) {
        throw new Error('Se encontró un timestamp Firestore inválido.');
      }
      return { seconds: candidate.seconds, nanoseconds };
    }

    if (typeof candidate.toMillis === 'function') {
      return millisToParts(candidate.toMillis());
    }
    if (typeof candidate.toDate === 'function') {
      return millisToParts(candidate.toDate().getTime());
    }
  }

  if (value instanceof Date) return millisToParts(value.getTime());
  if (typeof value === 'number') return millisToParts(value);
  if (typeof value === 'string') return millisToParts(new Date(value).getTime());

  throw new Error('Una lectura no contiene un timestamp verificable.');
}

function millisToParts(millis: number): TimestampParts {
  if (!Number.isFinite(millis)) {
    throw new Error('Se encontró un timestamp inválido; no se generó el anclaje.');
  }
  const seconds = Math.floor(millis / 1000);
  const nanoseconds = Math.trunc((millis - seconds * 1000) * 1_000_000);
  return { seconds, nanoseconds };
}

function finiteNumber(value: number, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`El campo ${field} contiene un valor no numérico.`);
  }
  return Object.is(value, -0) ? 0 : value;
}

/**
 * Hashes a deterministic JSON snapshot of the exact Firestore records currently
 * supplied by the telemetry subscription. This is a client-computed digest,
 * not proof of sensor origin or calibration.
 */
export async function computeTelemetrySnapshotHash(
  records: TelemetrySnapshotInput[]
): Promise<TelemetrySnapshotHash> {
  if (records.length === 0) {
    throw new Error('No hay lecturas de telemetría para anclar.');
  }

  if (records.length > TELEMETRY_SNAPSHOT_MAX_RECORDS) {
    throw new Error(`El anclaje admite hasta ${TELEMETRY_SNAPSHOT_MAX_RECORDS} lecturas por captura.`);
  }

  const normalized = records.map((record) => {
    if (!record.id || record.id.length > 128) {
      throw new Error('Una lectura tiene un identificador inválido.');
    }

    return {
      id: record.id,
      ...timestampToParts(record.timestamp),
      ionicTemp: finiteNumber(record.ionicTemp, 'ionicTemp'),
      psionicDensity: finiteNumber(record.psionicDensity, 'psionicDensity'),
      spectralRate: finiteNumber(record.spectralRate, 'spectralRate'),
    };
  }).sort((a, b) => a.seconds - b.seconds || a.nanoseconds - b.nanoseconds || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

  const canonicalPayload = JSON.stringify({
    schema: TELEMETRY_SNAPSHOT_SCHEMA,
    sourceCollection: 'telemetry',
    records: normalized,
  });

  if (new TextEncoder().encode(canonicalPayload).byteLength > 65536) {
    throw new Error('La captura supera el tamaño permitido para el anclaje.');
  }

  if (!globalThis.crypto?.subtle) {
    throw new Error('SHA-256 requiere Web Crypto en un contexto seguro (HTTPS o localhost).');
  }

  const digest = await globalThis.crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(canonicalPayload)
  );
  const hash = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');

  return {
    algorithm: 'SHA-256',
    schema: TELEMETRY_SNAPSHOT_SCHEMA,
    hash,
    canonicalPayload,
    sourceRecordIds: normalized.map((record) => record.id),
    recordCount: normalized.length,
  };
}
