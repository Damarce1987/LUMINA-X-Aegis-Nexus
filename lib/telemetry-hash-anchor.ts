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

function timestampToMillis(value: unknown): number {
  let millis: number;

  if (value instanceof Date) {
    millis = value.getTime();
  } else if (typeof value === 'number') {
    millis = value;
  } else if (typeof value === 'string') {
    millis = new Date(value).getTime();
  } else if (value && typeof value === 'object') {
    const candidate = value as {
      toMillis?: () => number;
      toDate?: () => Date;
      seconds?: number;
      nanoseconds?: number;
    };

    if (typeof candidate.toMillis === 'function') {
      millis = candidate.toMillis();
    } else if (typeof candidate.toDate === 'function') {
      millis = candidate.toDate().getTime();
    } else if (typeof candidate.seconds === 'number') {
      millis = candidate.seconds * 1000 + (candidate.nanoseconds ?? 0) / 1_000_000;
    } else {
      throw new Error('Una lectura no contiene un timestamp verificable.');
    }
  } else {
    throw new Error('Una lectura no contiene un timestamp verificable.');
  }

  if (!Number.isFinite(millis)) {
    throw new Error('Se encontró un timestamp inválido; no se generó el anclaje.');
  }

  return Math.trunc(millis);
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
      timestampMs: timestampToMillis(record.timestamp),
      ionicTemp: finiteNumber(record.ionicTemp, 'ionicTemp'),
      psionicDensity: finiteNumber(record.psionicDensity, 'psionicDensity'),
      spectralRate: finiteNumber(record.spectralRate, 'spectralRate'),
    };
  }).sort((a, b) => a.timestampMs - b.timestampMs || a.id.localeCompare(b.id));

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
