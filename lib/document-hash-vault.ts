import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export const DOCUMENT_CATEGORIES = [
  'Gobernanza y LRI',
  'Minería NI 43-101',
  'Fiscal DIAN',
  'Seguridad y Blindaje',
  'Tokenómica y RWA',
  'Telemetría y Nodos',
  'Respaldo Legal / Externo',
] as const;

export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export const EVIDENCE_LEVELS = [
  'DATO',
  'OBSERVACIÓN',
  'HIPÓTESIS',
  'VALIDACIÓN EXTERNA',
] as const;

export type EvidenceLevel = (typeof EVIDENCE_LEVELS)[number];

export const DOCUMENT_STATUSES = [
  'REGISTRADO',
  'VERIFICADO',
  'OBSERVADO',
  'ARCHIVADO',
] as const;

export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

export type DocumentSourceOrigin = 'archivo_local' | 'repositorio_app';

export const GENESIS_CHAIN_HASH = '0'.repeat(64);
export const SHA256_REGEX = /^[a-f0-9]{64}$/;

export interface DocumentRecord {
  id: string;
  uid: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  sha256: string;
  declaredSha256: string;
  previousChainHash: string;
  chainHash: string;
  category: DocumentCategory;
  evidenceLevel: EvidenceLevel;
  referenceCode: string;
  sourceOrigin: DocumentSourceOrigin;
  status: DocumentStatus;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateDocumentRecordInput {
  uid: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  sha256: string;
  declaredSha256: string;
  previousChainHash: string;
  category: DocumentCategory;
  evidenceLevel: EvidenceLevel;
  referenceCode: string;
  sourceOrigin: DocumentSourceOrigin;
  status: DocumentStatus;
  notes: string;
}

export interface UpdateDocumentMetadataInput {
  declaredSha256: string;
  category: DocumentCategory;
  evidenceLevel: EvidenceLevel;
  referenceCode: string;
  status: DocumentStatus;
  notes: string;
}

export interface ComputedFileDigest {
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  sha256: string;
  lastModifiedIso: string | null;
}

export interface ChainVerificationResult {
  isValid: boolean;
  checkedCount: number;
  brokenAtIds: string[];
  linkStatusById: Record<string, boolean>;
}

const COLLECTION_NAME = 'document_records';

export function bufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export function normalizeHexDigest(value: string): string {
  return value.trim().toLowerCase().replace(/^sha256:/, '');
}

export function isValidSha256(value: string): boolean {
  return SHA256_REGEX.test(value);
}

export async function computeSha256HexFromBytes(bytes: ArrayBuffer): Promise<string> {
  const digest = await window.crypto.subtle.digest('SHA-256', bytes);
  return bufferToHex(digest);
}

export async function computeSha256ForLocalFile(file: File): Promise<ComputedFileDigest> {
  const buffer = await file.arrayBuffer();
  const sha256 = await computeSha256HexFromBytes(buffer);
  return {
    fileName: file.name.slice(0, 200),
    fileSizeBytes: file.size,
    mimeType: (file.type || 'application/octet-stream').slice(0, 120),
    sha256,
    lastModifiedIso: file.lastModified ? new Date(file.lastModified).toISOString() : null,
  };
}

export async function computeSha256ForLocalAssetUrl(
  url: string,
  fallbackFileName: string
): Promise<ComputedFileDigest> {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`No se pudo leer el archivo (${response.status}).`);
  }
  const blob = await response.blob();
  const buffer = await blob.arrayBuffer();
  const sha256 = await computeSha256HexFromBytes(buffer);
  const urlFileName = url.split('/').pop() || fallbackFileName;
  return {
    fileName: decodeURIComponent(urlFileName).slice(0, 200),
    fileSizeBytes: blob.size,
    mimeType: (blob.type || 'application/octet-stream').slice(0, 120),
    sha256,
    lastModifiedIso: response.headers.get('last-modified'),
  };
}

export async function computeChainHash(params: {
  previousChainHash: string;
  sha256: string;
  fileName: string;
  fileSizeBytes: number;
  sourceOrigin: DocumentSourceOrigin;
}): Promise<string> {
  // Uses strictly immutable document fields so metadata updates never break chain integrity
  const payload = [
    params.previousChainHash,
    params.sha256,
    params.fileName,
    String(params.fileSizeBytes),
    params.sourceOrigin,
  ].join('|');
  const encoded = new TextEncoder().encode(payload);
  const digest = await window.crypto.subtle.digest('SHA-256', encoded);
  return bufferToHex(digest);
}

export async function verifyDocumentHashChain(
  recordsAsc: DocumentRecord[]
): Promise<ChainVerificationResult> {
  const ordered = [...recordsAsc].sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
  );
  let expectedPrev = GENESIS_CHAIN_HASH;
  const brokenAtIds: string[] = [];
  const linkStatusById: Record<string, boolean> = {};

  for (const rec of ordered) {
    const recomputed = await computeChainHash({
      previousChainHash: rec.previousChainHash,
      sha256: rec.sha256,
      fileName: rec.fileName,
      fileSizeBytes: rec.fileSizeBytes,
      sourceOrigin: rec.sourceOrigin,
    });
    const linkMatches =
      rec.previousChainHash === expectedPrev && rec.chainHash === recomputed;
    linkStatusById[rec.id] = linkMatches;
    if (!linkMatches) {
      brokenAtIds.push(rec.id);
    }
    expectedPrev = rec.chainHash;
  }

  return {
    isValid: brokenAtIds.length === 0,
    checkedCount: ordered.length,
    brokenAtIds,
    linkStatusById,
  };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(2)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

export function truncateHash(hash: string, prefix = 10, suffix = 8): string {
  if (!hash || hash.length <= prefix + suffix + 3) return hash;
  return `${hash.slice(0, prefix)}…${hash.slice(-suffix)}`;
}

function resolveDate(ts: unknown): Date {
  if (
    ts &&
    typeof ts === 'object' &&
    'toDate' in ts &&
    typeof (ts as { toDate: () => Date }).toDate === 'function'
  ) {
    return (ts as { toDate: () => Date }).toDate();
  }
  if (ts instanceof Date) return ts;
  if (typeof ts === 'string' || typeof ts === 'number') {
    const parsed = new Date(ts);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date(0);
}

export async function fetchUserDocumentRecords(
  uid: string
): Promise<DocumentRecord[]> {
  if (!uid) return [];
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      where('uid', '==', uid),
      limit(200)
    );
    const snapshot = await getDocs(q);
    const mapped = snapshot.docs.map((snap) => {
      const data = snap.data() as Record<string, unknown>;
      return {
        id: snap.id,
        uid: String(data.uid ?? ''),
        fileName: String(data.fileName ?? ''),
        fileSizeBytes: Number(data.fileSizeBytes ?? 0),
        mimeType: String(data.mimeType ?? 'application/octet-stream'),
        sha256: String(data.sha256 ?? ''),
        declaredSha256: String(data.declaredSha256 ?? ''),
        previousChainHash: String(data.previousChainHash ?? GENESIS_CHAIN_HASH),
        chainHash: String(data.chainHash ?? ''),
        category: (data.category as DocumentCategory) || 'Respaldo Legal / Externo',
        evidenceLevel: (data.evidenceLevel as EvidenceLevel) || 'DATO',
        referenceCode: String(data.referenceCode ?? ''),
        sourceOrigin: (data.sourceOrigin as DocumentSourceOrigin) || 'archivo_local',
        status: (data.status as DocumentStatus) || 'REGISTRADO',
        notes: String(data.notes ?? ''),
        createdAt: resolveDate(data.createdAt),
        updatedAt: resolveDate(data.updatedAt),
      };
    });
    return mapped.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    throw handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
  }
}

export async function createDocumentRecord(
  input: CreateDocumentRecordInput
): Promise<{ id: string; chainHash: string }> {
  const cleanFileName = input.fileName.trim().slice(0, 200);
  const cleanMime = (input.mimeType.trim() || 'application/octet-stream').slice(0, 120);
  const cleanSha = normalizeHexDigest(input.sha256);
  const cleanDeclared = normalizeHexDigest(input.declaredSha256);
  const cleanPrev = normalizeHexDigest(input.previousChainHash || GENESIS_CHAIN_HASH);
  const cleanRef = input.referenceCode.trim().slice(0, 120);
  const cleanNotes = input.notes.trim().slice(0, 500);

  if (!cleanFileName) {
    throw new Error('El nombre del archivo es obligatorio.');
  }
  if (!isValidSha256(cleanSha)) {
    throw new Error('El hash SHA-256 calculado no es válido (64 caracteres hexadecimales).');
  }
  if (cleanDeclared.length > 0 && !isValidSha256(cleanDeclared)) {
    throw new Error('El hash declarado debe estar vacío o tener 64 caracteres hexadecimales.');
  }
  if (!isValidSha256(cleanPrev)) {
    throw new Error('El hash previo de cadena no es válido.');
  }

  const chainHash = await computeChainHash({
    previousChainHash: cleanPrev,
    sha256: cleanSha,
    fileName: cleanFileName,
    fileSizeBytes: Math.max(0, Math.floor(input.fileSizeBytes)),
    sourceOrigin: input.sourceOrigin,
  });

  try {
    const docRef = await addDoc(collection(db, COLLECTION_NAME), {
      uid: input.uid,
      fileName: cleanFileName,
      fileSizeBytes: Math.max(0, Math.floor(input.fileSizeBytes)),
      mimeType: cleanMime,
      sha256: cleanSha,
      declaredSha256: cleanDeclared,
      previousChainHash: cleanPrev,
      chainHash,
      category: input.category,
      evidenceLevel: input.evidenceLevel,
      referenceCode: cleanRef,
      sourceOrigin: input.sourceOrigin,
      status: input.status,
      notes: cleanNotes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: docRef.id, chainHash };
  } catch (error) {
    throw handleFirestoreError(error, OperationType.CREATE, COLLECTION_NAME);
  }
}

export async function updateDocumentMetadata(
  recordId: string,
  input: UpdateDocumentMetadataInput
): Promise<void> {
  const cleanDeclared = normalizeHexDigest(input.declaredSha256);
  const cleanRef = input.referenceCode.trim().slice(0, 120);
  const cleanNotes = input.notes.trim().slice(0, 500);

  if (cleanDeclared.length > 0 && !isValidSha256(cleanDeclared)) {
    throw new Error('El hash declarado debe estar vacío o tener 64 caracteres hexadecimales.');
  }

  try {
    await updateDoc(doc(db, COLLECTION_NAME, recordId), {
      declaredSha256: cleanDeclared,
      category: input.category,
      evidenceLevel: input.evidenceLevel,
      referenceCode: cleanRef,
      status: input.status,
      notes: cleanNotes,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    throw handleFirestoreError(error, OperationType.UPDATE, `${COLLECTION_NAME}/${recordId}`);
  }
}

export async function exportDocumentManifestJson(
  records: DocumentRecord[],
  operatorEmail: string | null,
  chainCheck: ChainVerificationResult | null
): Promise<void> {
  const payload = {
    format: 'LUMINA-DOCUMENT-HASH-MANIFEST',
    version: '1.0',
    exportedAtIso: new Date().toISOString(),
    operatorEmail,
    privacyPolicy:
      'Solo se almacenan y exportan metadatos no sensibles y hashes SHA-256 calculados localmente. No incluye contenido de archivos ni contraseñas.',
    chainVerification: chainCheck,
    recordsCount: records.length,
    records: records.map((r) => ({
      id: r.id,
      fileName: r.fileName,
      fileSizeBytes: r.fileSizeBytes,
      mimeType: r.mimeType,
      sha256: r.sha256,
      declaredSha256: r.declaredSha256 || null,
      declaredMatchesComputed:
        r.declaredSha256.length > 0 ? r.declaredSha256 === r.sha256 : null,
      previousChainHash: r.previousChainHash,
      chainHash: r.chainHash,
      category: r.category,
      evidenceLevel: r.evidenceLevel,
      referenceCode: r.referenceCode,
      sourceOrigin: r.sourceOrigin,
      status: r.status,
      notes: r.notes,
      createdAtIso: r.createdAt.toISOString(),
      updatedAtIso: r.updatedAt.toISOString(),
    })),
  };

  const json = JSON.stringify(payload, null, 2);
  const digest = await computeSha256HexFromBytes(new TextEncoder().encode(json).buffer);
  const blob = new Blob(
    [JSON.stringify({ ...payload, manifestSha256: digest }, null, 2)],
    { type: 'application/json;charset=utf-8' }
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lumina-manifiesto-sha256-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
