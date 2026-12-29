'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCheck2,
  FileSearch,
  Fingerprint,
  FolderCheck,
  Link2,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import { NI43101_PREVALIDATION, SOURCE_DOCUMENTS } from '../lib/ecosystem-data';
import {
  ChainVerificationResult,
  ComputedFileDigest,
  DOCUMENT_CATEGORIES,
  DOCUMENT_STATUSES,
  DocumentCategory,
  DocumentRecord,
  DocumentSourceOrigin,
  DocumentStatus,
  EVIDENCE_LEVELS,
  EvidenceLevel,
  GENESIS_CHAIN_HASH,
  computeSha256ForLocalAssetUrl,
  computeSha256ForLocalFile,
  createDocumentRecord,
  exportDocumentManifestJson,
  fetchUserDocumentRecords,
  formatBytes,
  isValidSha256,
  normalizeHexDigest,
  truncateHash,
  updateDocumentMetadata,
  verifyDocumentHashChain,
} from '../lib/document-hash-vault';

interface DocumentHashVaultPanelProps {
  isAuthenticated: boolean;
  userUid: string | null;
  operatorEmail: string | null;
  onSignIn: () => void;
}

type VaultSubMode = 'registrar' | 'verificar' | 'base';

const DECLARED_SOURCE_HASHES: Record<string, string> = {
  'doc-ni43101': NI43101_PREVALIDATION.sha256,
};

function HashFingerprintGrid({ hash }: { hash: string }) {
  const valid = isValidSha256(hash);
  const cells = useMemo(() => {
    if (!valid) return [];
    return hash.split('').map((ch, idx) => {
      const val = parseInt(ch, 16);
      const isStrong = val >= 11;
      const isMid = val >= 6 && val < 11;
      return {
        idx,
        bgClass: isStrong
          ? 'bg-[#00f0ff]'
          : isMid
            ? 'bg-emerald-400/70'
            : val >= 3
              ? 'bg-white/25'
              : 'bg-white/5',
      };
    });
  }, [hash, valid]);

  if (!valid) return null;

  return (
    <div
      className="grid grid-cols-8 gap-0.5 p-1.5 bg-[#050508] border border-white/10 rounded w-[76px] h-[76px] shrink-0"
      title="Huella visual determinística de los 64 caracteres SHA-256"
      aria-hidden="true"
    >
      {cells.map((cell) => (
        <span key={cell.idx} className={`rounded-[1px] ${cell.bgClass}`} />
      ))}
    </div>
  );
}

export function DocumentHashVaultPanel({
  isAuthenticated,
  userUid,
  operatorEmail,
  onSignIn,
}: DocumentHashVaultPanelProps) {
  const [subMode, setSubMode] = useState<VaultSubMode>('registrar');

  // Persisted Firestore records
  const [records, setRecords] = useState<DocumentRecord[]>([]);
  const [isLoadingRecords, setIsLoadingRecords] = useState(false);
  const [chainCheck, setChainCheck] = useState<ChainVerificationResult | null>(null);
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'TODOS' | DocumentStatus>('TODOS');
  const [categoryFilter, setCategoryFilter] = useState<'TODAS' | DocumentCategory>('TODAS');

  // Feedback
  const [notice, setNotice] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Register local file state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isHashingFile, setIsHashingFile] = useState(false);
  const [isSavingRecord, setIsSavingRecord] = useState(false);
  const [stagedDigest, setStagedDigest] = useState<ComputedFileDigest | null>(null);
  const [stagedOrigin, setStagedOrigin] = useState<DocumentSourceOrigin>('archivo_local');
  const [formCategory, setFormCategory] = useState<DocumentCategory>('Respaldo Legal / Externo');
  const [formEvidence, setFormEvidence] = useState<EvidenceLevel>('DATO');
  const [formStatus, setFormStatus] = useState<DocumentStatus>('REGISTRADO');
  const [formRefCode, setFormRefCode] = useState('');
  const [formDeclaredHash, setFormDeclaredHash] = useState('');
  const [formNotes, setFormNotes] = useState('');

  // Verify integrity state
  const verifyInputRef = useRef<HTMLInputElement | null>(null);
  const [verifyExpectedHash, setVerifyExpectedHash] = useState('');
  const [verifyTargetLabel, setVerifyTargetLabel] = useState('');
  const [verifyComputed, setVerifyComputed] = useState<ComputedFileDigest | null>(null);
  const [isVerifyingFile, setIsVerifyingFile] = useState(false);

  // Base repository documents computed digests (on demand, zero fake hashes)
  const [baseDigests, setBaseDigests] = useState<Record<string, ComputedFileDigest>>({});
  const [hashingBaseId, setHashingBaseId] = useState<string | null>(null);
  const [isHashingAllBase, setIsHashingAllBase] = useState(false);

  // Metadata edit state for selected record
  const [editStatus, setEditStatus] = useState<DocumentStatus>('REGISTRADO');
  const [editCategory, setEditCategory] = useState<DocumentCategory>('Respaldo Legal / Externo');
  const [editEvidence, setEditEvidence] = useState<EvidenceLevel>('DATO');
  const [editRefCode, setEditRefCode] = useState('');
  const [editDeclaredHash, setEditDeclaredHash] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [isUpdatingRecord, setIsUpdatingRecord] = useState(false);

  const loadRecords = useCallback(async () => {
    if (!isAuthenticated || !userUid) {
      setRecords([]);
      setChainCheck(null);
      setSelectedRecordId(null);
      return;
    }
    setIsLoadingRecords(true);
    try {
      const data = await fetchUserDocumentRecords(userUid);
      setRecords(data);
      const verification = await verifyDocumentHashChain(data);
      setChainCheck(verification);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Error al consultar registros.';
      setNotice({
        type: 'error',
        text: msg.includes('PERMISSION_DENIED') || msg.includes('permission')
          ? 'Permiso denegado al leer document_records en Firestore. Verifica que las reglas estén desplegadas y tu correo verificado.'
          : msg.includes('index') || msg.includes('INDEX')
            ? 'Firestore requiere un índice compuesto (uid + createdAt) para listar los registros ordenados.'
            : 'No se pudieron cargar los registros documentales de Firestore.',
      });
    } finally {
      setIsLoadingRecords(false);
    }
  }, [isAuthenticated, userUid]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadRecords();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadRecords]);

  const selectedRecord = useMemo(
    () => records.find((r) => r.id === selectedRecordId) ?? null,
    [records, selectedRecordId]
  );

  useEffect(() => {
    if (!selectedRecord) return;
    const timer = setTimeout(() => {
      setEditStatus(selectedRecord.status);
      setEditCategory(selectedRecord.category);
      setEditEvidence(selectedRecord.evidenceLevel);
      setEditRefCode(selectedRecord.referenceCode);
      setEditDeclaredHash(selectedRecord.declaredSha256);
      setEditNotes(selectedRecord.notes);
    }, 0);
    return () => clearTimeout(timer);
  }, [selectedRecord]);

  const handleCopy = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      setNotice({ type: 'error', text: 'No se pudo copiar al portapapeles.' });
    }
  };

  const processLocalFile = async (file: File) => {
    setNotice(null);
    setIsHashingFile(true);
    try {
      const digest = await computeSha256ForLocalFile(file);
      setStagedDigest(digest);
      setStagedOrigin('archivo_local');
    } catch {
      setNotice({
        type: 'error',
        text: 'No se pudo leer el archivo seleccionado para calcular su SHA-256.',
      });
    } finally {
      setIsHashingFile(false);
    }
  };

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated || !userUid) {
      setNotice({
        type: 'error',
        text: 'Inicia sesión para guardar el registro SHA-256 en Firestore.',
      });
      return;
    }
    if (!stagedDigest) {
      setNotice({ type: 'error', text: 'Primero selecciona o calcula un archivo.' });
      return;
    }

    const normalizedDeclared = normalizeHexDigest(formDeclaredHash);
    if (normalizedDeclared && !isValidSha256(normalizedDeclared)) {
      setNotice({
        type: 'error',
        text: 'El hash declarado debe contener exactamente 64 caracteres hexadecimales (0-9, a-f).',
      });
      return;
    }

    setIsSavingRecord(true);
    setNotice(null);
    try {
      // Latest chronological entry provides previousChainHash
      const previousChainHash =
        records.length > 0
          ? [...records].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0]
              .chainHash
          : GENESIS_CHAIN_HASH;

      const resolvedStatus: DocumentStatus =
        normalizedDeclared && normalizedDeclared !== stagedDigest.sha256
          ? 'OBSERVADO'
          : formStatus;

      await createDocumentRecord({
        uid: userUid,
        fileName: stagedDigest.fileName,
        fileSizeBytes: stagedDigest.fileSizeBytes,
        mimeType: stagedDigest.mimeType,
        sha256: stagedDigest.sha256,
        declaredSha256: normalizedDeclared,
        previousChainHash,
        category: formCategory,
        evidenceLevel: formEvidence,
        referenceCode: formRefCode,
        sourceOrigin: stagedOrigin,
        status: resolvedStatus,
        notes: formNotes,
      });

      setNotice({
        type: 'ok',
        text:
          resolvedStatus === 'OBSERVADO' && normalizedDeclared !== stagedDigest.sha256
            ? 'Registro guardado con estado OBSERVADO porque el hash declarado difiere del SHA-256 real del archivo.'
            : `Hash SHA-256 encadenado y guardado para ${stagedDigest.fileName}.`,
      });
      setStagedDigest(null);
      setFormRefCode('');
      setFormDeclaredHash('');
      setFormNotes('');
      setFormStatus('REGISTRADO');
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadRecords();
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Error al guardar.';
      setNotice({
        type: 'error',
        text: msg.includes('PERMISSION_DENIED') || msg.includes('permission')
          ? 'Permiso denegado por reglas de Firestore. Verifica que tu correo esté verificado y las reglas actualizadas.'
          : msg,
      });
    } finally {
      setIsSavingRecord(false);
    }
  };

  const handleComputeBaseDoc = async (docId: string, filePath: string, title: string) => {
    setHashingBaseId(docId);
    setNotice(null);
    try {
      const digest = await computeSha256ForLocalAssetUrl(filePath, title);
      setBaseDigests((prev) => ({ ...prev, [docId]: digest }));
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Error leyendo documento base.';
      setNotice({ type: 'error', text: msg });
    } finally {
      setHashingBaseId(null);
    }
  };

  const handleComputeAllBaseDocs = async () => {
    setIsHashingAllBase(true);
    setNotice(null);
    try {
      const next: Record<string, ComputedFileDigest> = { ...baseDigests };
      for (const item of SOURCE_DOCUMENTS) {
        const digest = await computeSha256ForLocalAssetUrl(item.filePath, item.title);
        next[item.id] = digest;
      }
      setBaseDigests(next);
      setNotice({
        type: 'ok',
        text: `Hashes SHA-256 calculados en vivo para los ${SOURCE_DOCUMENTS.length} archivos base.`,
      });
    } catch {
      setNotice({
        type: 'error',
        text: 'No se pudieron calcular todos los archivos base.',
      });
    } finally {
      setIsHashingAllBase(false);
    }
  };

  const stageBaseDocument = (docId: string) => {
    const docMeta = SOURCE_DOCUMENTS.find((d) => d.id === docId);
    const digest = baseDigests[docId];
    if (!docMeta || !digest) return;
    setStagedDigest(digest);
    setStagedOrigin('repositorio_app');
    setFormCategory(docMeta.category);
    setFormEvidence('DATO');
    setFormRefCode(docId.toUpperCase());
    setFormDeclaredHash(DECLARED_SOURCE_HASHES[docId] || '');
    setFormNotes(`Documento base integrado (${docMeta.dateLabel}): ${docMeta.title}`.slice(0, 500));
    setFormStatus(DECLARED_SOURCE_HASHES[docId] ? 'OBSERVADO' : 'REGISTRADO');
    setSubMode('registrar');
    setNotice({
      type: 'ok',
      text: 'Metadatos y SHA-256 cargados en el formulario de registro.',
    });
  };

  const handleVerifyFile = async (file: File) => {
    setNotice(null);
    setIsVerifyingFile(true);
    try {
      const digest = await computeSha256ForLocalFile(file);
      setVerifyComputed(digest);
    } catch {
      setNotice({ type: 'error', text: 'Error al leer el archivo de verificación.' });
    } finally {
      setIsVerifyingFile(false);
    }
  };

  const handleUpdateSelected = async (overrideStatus?: DocumentStatus) => {
    if (!selectedRecord || selectedRecord.status === 'ARCHIVADO') return;
    const cleanDeclared = normalizeHexDigest(editDeclaredHash);
    if (cleanDeclared && !isValidSha256(cleanDeclared)) {
      setNotice({
        type: 'error',
        text: 'El hash declarado debe estar vacío o tener 64 caracteres hexadecimales.',
      });
      return;
    }

    setIsUpdatingRecord(true);
    setNotice(null);
    try {
      await updateDocumentMetadata(selectedRecord.id, {
        declaredSha256: cleanDeclared,
        category: editCategory,
        evidenceLevel: editEvidence,
        referenceCode: editRefCode,
        status: overrideStatus ?? editStatus,
        notes: editNotes,
      });
      setNotice({
        type: 'ok',
        text:
          overrideStatus === 'ARCHIVADO'
            ? `Registro ${selectedRecord.fileName} archivado permanentemente (bloqueo terminal).`
            : `Metadatos de ${selectedRecord.fileName} actualizados sin alterar su SHA-256 ni su cadena.`,
      });
      await loadRecords();
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Error al actualizar.';
      setNotice({ type: 'error', text: msg });
    } finally {
      setIsUpdatingRecord(false);
    }
  };

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (statusFilter !== 'TODOS' && rec.status !== statusFilter) return false;
      if (categoryFilter !== 'TODAS' && rec.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        rec.fileName.toLowerCase().includes(q) ||
        rec.sha256.toLowerCase().includes(q) ||
        rec.referenceCode.toLowerCase().includes(q) ||
        rec.notes.toLowerCase().includes(q) ||
        rec.category.toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery, statusFilter, categoryFilter]);

  const normalizedExpectedVerify = normalizeHexDigest(verifyExpectedHash);
  const verifyVerdict =
    verifyComputed && isValidSha256(normalizedExpectedVerify)
      ? verifyComputed.sha256 === normalizedExpectedVerify
        ? 'MATCH'
        : 'MISMATCH'
      : null;

  const normalizedStagedDeclared = normalizeHexDigest(formDeclaredHash);
  const stagedDeclaredCheck =
    stagedDigest && isValidSha256(normalizedStagedDeclared)
      ? stagedDigest.sha256 === normalizedStagedDeclared
        ? 'MATCH'
        : 'MISMATCH'
      : null;

  const verifiedCount = useMemo(
    () => records.filter((r) => r.status === 'VERIFICADO').length,
    [records]
  );

  return (
    <div className="space-y-6">
      {/* Header & Summary Strip */}
      <section className="bg-white/[0.03] border border-white/10 rounded-lg p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Fingerprint className="w-4 h-4 text-[#00f0ff] shrink-0" aria-hidden="true" />
              <h2 className="text-base font-semibold text-white tracking-tight">
                Gestión de Hashes SHA-256, Metadatos y Trazabilidad Documental
              </h2>
            </div>
            <p className="text-xs text-white/60 max-w-3xl">
              Calcula huellas criptográficas reales localmente en tu navegador (Web Crypto API) sin
              subir el contenido de los archivos. Registra metadatos no sensibles y encadena cada
              documento para auditoría verificable.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleComputeAllBaseDocs}
              disabled={isHashingAllBase}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white/5 border border-white/15 rounded text-xs font-mono text-white/90 hover:bg-white/10 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isHashingAllBase ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#00f0ff]" aria-hidden="true" />
              ) : (
                <FolderCheck className="w-3.5 h-3.5 text-[#00f0ff]" aria-hidden="true" />
              )}
              <span>Calcular 7 Archivos Base</span>
            </button>

            <button
              type="button"
              onClick={() => void exportDocumentManifestJson(records, operatorEmail, chainCheck)}
              disabled={records.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#00f0ff] text-[#050508] font-mono font-bold text-xs rounded hover:brightness-110 transition-all disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Exportar Manifiesto JSON</span>
            </button>
          </div>
        </div>

        {/* KPI Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#07090e] border border-white/10 rounded-md p-4 space-y-1">
            <span className="block text-[11px] font-mono text-white/50">
              Registros en Custodia
            </span>
            <div className="text-2xl font-mono font-bold text-white tabular-nums">
              {isAuthenticated ? records.length : '—'}
            </div>
            <span className="block text-[11px] font-mono text-white/55 tabular-nums">
              {isAuthenticated
                ? `${verifiedCount} verificados · Firestore`
                : 'Inicia sesión para persistir'}
            </span>
          </div>

          <div className="bg-[#07090e] border border-white/10 rounded-md p-4 space-y-1">
            <span className="block text-[11px] font-mono text-white/50">
              Integridad de Cadena
            </span>
            <div
              className={`text-2xl font-mono font-bold tabular-nums ${
                !isAuthenticated || !chainCheck || chainCheck.checkedCount === 0
                  ? 'text-white/50'
                  : chainCheck.isValid
                    ? 'text-emerald-400'
                    : 'text-rose-400'
              }`}
            >
              {!isAuthenticated || !chainCheck
                ? 'Sin datos'
                : chainCheck.checkedCount === 0
                  ? 'Vacía'
                  : chainCheck.isValid
                    ? 'Íntegra'
                    : `${chainCheck.brokenAtIds.length} falla(s)`}
            </div>
            <span className="block text-[11px] font-mono text-white/55 tabular-nums">
              {chainCheck
                ? `${chainCheck.checkedCount} enlaces SHA-256 auditados`
                : 'Enlace inmutable previousChainHash'}
            </span>
          </div>

          <div className="bg-[#07090e] border border-white/10 rounded-md p-4 space-y-1">
            <span className="block text-[11px] font-mono text-white/50">
              Archivos Base Verificados
            </span>
            <div className="text-2xl font-mono font-bold text-[#00f0ff] tabular-nums">
              {Object.keys(baseDigests).length} / {SOURCE_DOCUMENTS.length}
            </div>
            <span className="block text-[11px] font-mono text-white/55">
              Cálculo real desde /assets/aistudio/
            </span>
          </div>

          <div className="bg-[#07090e] border border-white/10 rounded-md p-4 space-y-1">
            <span className="block text-[11px] font-mono text-white/50">
              Privacidad y Seguridad
            </span>
            <div className="text-lg font-mono font-bold text-emerald-400">
              100% Local (SHA-256)
            </div>
            <span className="block text-[11px] font-mono text-white/55">
              0 bytes de archivo enviados a servidor
            </span>
          </div>
        </div>

        {/* Security Notice */}
        <div className="bg-amber-950/20 border border-amber-500/30 rounded-md px-4 py-2.5 flex items-start gap-2.5 text-xs text-amber-100/90">
          <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            No escribas contraseñas temporales, PINs, certificados <span className="font-mono">.p12/.pfx</span> ni llaves privadas en los campos de metadatos o notas. Registra únicamente identificadores públicos (radicado, lote, código de evento) y el hash SHA-256.
          </span>
        </div>

        {/* Feedback Banner */}
        {notice && (
          <div
            role="status"
            className={`rounded-md px-4 py-2.5 border text-xs font-mono flex items-center justify-between gap-3 ${
              notice.type === 'ok'
                ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                : 'bg-red-950/30 border-red-500/40 text-red-200'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-white/70 hover:text-white whitespace-nowrap shrink-0"
            >
              Cerrar
            </button>
          </div>
        )}
      </section>

      {/* Sub-mode Controls + Workspace */}
      <section className="bg-white/[0.03] border border-white/10 rounded-lg p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#07090e] border border-white/10 rounded-md">
            {(
              [
                { id: 'registrar', label: '1. Calcular y Registrar' },
                { id: 'verificar', label: '2. Verificar Integridad' },
                { id: 'base', label: `3. Archivos Base (${SOURCE_DOCUMENTS.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubMode(tab.id)}
                className={`px-3.5 py-2 rounded text-xs font-mono transition-colors whitespace-nowrap shrink-0 ${
                  subMode === tab.id
                    ? 'bg-[#00f0ff] text-[#050508] font-bold'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {isAuthenticated && (
            <button
              type="button"
              onClick={() => void loadRecords()}
              disabled={isLoadingRecords}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/15 rounded text-[11px] font-mono text-white/80 hover:bg-white/10 whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoadingRecords ? 'animate-spin text-[#00f0ff]' : ''}`}
                aria-hidden="true"
              />
              <span>Recargar Registro</span>
            </button>
          )}
        </div>

        {/* SUBMODE 1: Calculate & Register */}
        {subMode === 'registrar' && (
          <form onSubmit={handleSaveRecord} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Dropzone & Live Computed Digest */}
            <div className="lg:col-span-5 space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const dropped = e.dataTransfer.files?.[0];
                  if (dropped) void processLocalFile(dropped);
                }}
                className={`border border-dashed rounded-md p-6 text-center transition-colors ${
                  isDragging
                    ? 'border-[#00f0ff] bg-[#00f0ff]/10'
                    : 'border-white/20 bg-[#07090e] hover:border-white/35'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  id="vault-file-input"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void processLocalFile(f);
                  }}
                />
                <Upload className="w-6 h-6 text-[#00f0ff] mx-auto mb-2.5" aria-hidden="true" />
                <p className="text-xs font-medium text-white">
                  Arrastra un archivo documental o selecciónalo desde tu equipo
                </p>
                <p className="text-[11px] text-white/50 mt-1">
                  PDF, HTML, JSON, CSV, XML, TXT u otros — lectura efímera en navegador
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isHashingFile}
                  className="mt-4 px-4 py-2 bg-white/10 border border-white/20 rounded text-xs font-mono text-white hover:bg-white/15 transition-colors whitespace-nowrap"
                >
                  {isHashingFile ? 'Calculando SHA-256...' : 'Seleccionar Archivo'}
                </button>
              </div>

              {stagedDigest && (
                <div className="bg-[#07090e] border border-[#00f0ff]/35 rounded-md p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <HashFingerprintGrid hash={stagedDigest.sha256} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-xs font-semibold text-white truncate">
                        {stagedDigest.fileName}
                      </div>
                      <div className="text-[11px] font-mono text-white/55 tabular-nums">
                        {formatBytes(stagedDigest.fileSizeBytes)} ({stagedDigest.fileSizeBytes}{' '}
                        bytes) · {stagedDigest.mimeType}
                      </div>
                      <div className="text-[11px] font-mono text-white/45">
                        Origen:{' '}
                        {stagedOrigin === 'repositorio_app'
                          ? 'Repositorio Integrado'
                          : 'Archivo Local'}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase text-white/45">
                      <span>SHA-256 Real Calculado</span>
                      <button
                        type="button"
                        onClick={() => void handleCopy(stagedDigest.sha256, 'staged')}
                        className="inline-flex items-center gap-1 text-[#00f0ff] hover:underline"
                      >
                        {copiedKey === 'staged' ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedKey === 'staged' ? 'Copiado' : 'Copiar'}</span>
                      </button>
                    </div>
                    <div className="p-2.5 bg-[#050508] border border-white/10 rounded font-mono text-[11px] text-[#00f0ff] break-all tabular-nums">
                      {stagedDigest.sha256}
                    </div>
                  </div>

                  {stagedDeclaredCheck && (
                    <div
                      className={`text-[11px] font-mono px-3 py-2 rounded border ${
                        stagedDeclaredCheck === 'MATCH'
                          ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                          : 'bg-amber-950/30 border-amber-500/40 text-amber-200'
                      }`}
                    >
                      {stagedDeclaredCheck === 'MATCH'
                        ? 'El hash declarado coincide exactamente con el SHA-256 real del archivo.'
                        : 'Diferencia detectada: el hash declarado no coincide con el binario del archivo (se registrará como OBSERVADO).'}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right: Metadata Form */}
            <div className="lg:col-span-7 bg-[#07090e] border border-white/10 rounded-md p-5 space-y-4">
              <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-white/80">
                Metadatos de Respaldo y Clasificación de Evidencia
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5 text-xs font-mono">
                  <span className="text-white/65 block">Categoría Documental</span>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as DocumentCategory)}
                    className="w-full bg-[#050508] border border-white/15 rounded px-3 py-2 text-white focus:outline-none focus:border-[#00f0ff]"
                  >
                    {DOCUMENT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5 text-xs font-mono">
                  <span className="text-white/65 block">Nivel de Evidencia</span>
                  <select
                    value={formEvidence}
                    onChange={(e) => setFormEvidence(e.target.value as EvidenceLevel)}
                    className="w-full bg-[#050508] border border-white/15 rounded px-3 py-2 text-white focus:outline-none focus:border-[#00f0ff]"
                  >
                    {EVIDENCE_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5 text-xs font-mono">
                  <span className="text-white/65 block">Código / Radicado / Lote</span>
                  <input
                    type="text"
                    maxLength={120}
                    value={formRefCode}
                    onChange={(e) => setFormRefCode(e.target.value)}
                    placeholder="Ej. ANM-1026153 o LMX-MIN-2026-0001"
                    className="w-full bg-[#050508] border border-white/15 rounded px-3 py-2 text-white placeholder:text-white/35 focus:outline-none focus:border-[#00f0ff]"
                  />
                </label>

                <label className="space-y-1.5 text-xs font-mono">
                  <span className="text-white/65 block">Estado Inicial</span>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as DocumentStatus)}
                    className="w-full bg-[#050508] border border-white/15 rounded px-3 py-2 text-white focus:outline-none focus:border-[#00f0ff]"
                  >
                    {(['REGISTRADO', 'VERIFICADO', 'OBSERVADO'] as const).map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1.5 text-xs font-mono">
                <span className="text-white/65 block">
                  Hash SHA-256 Declarado / Esperado (opcional, 64 hex)
                </span>
                <input
                  type="text"
                  maxLength={72}
                  value={formDeclaredHash}
                  onChange={(e) => setFormDeclaredHash(e.target.value)}
                  placeholder="Opcional: pega un hash externo para comparar automáticamente"
                  className="w-full bg-[#050508] border border-white/15 rounded px-3 py-2 text-white placeholder:text-white/35 focus:outline-none focus:border-[#00f0ff]"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-mono">
                <span className="text-white/65 flex justify-between">
                  <span>Notas de Trazabilidad (sin secretos)</span>
                  <span className="text-white/40 tabular-nums">{formNotes.length}/500</span>
                </span>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Ej. Copia de respaldo recibida del emisor oficial; pendiente firma externa QP/CP."
                  className="w-full bg-[#050508] border border-white/15 rounded px-3 py-2 text-white placeholder:text-white/35 focus:outline-none focus:border-[#00f0ff] resize-none"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                <span className="text-[11px] font-mono text-white/45">
                  {isAuthenticated
                    ? `Enlace de cadena: ${truncateHash(
                        records.length > 0
                          ? [...records].sort(
                              (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
                            )[0].chainHash
                          : GENESIS_CHAIN_HASH
                      )}`
                    : 'Requiere iniciar sesión para persistir en Firestore'}
                </span>

                {isAuthenticated ? (
                  <button
                    type="submit"
                    disabled={isSavingRecord || !stagedDigest}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#00f0ff] text-[#050508] font-mono font-bold text-xs rounded hover:brightness-110 transition-all disabled:opacity-40 whitespace-nowrap"
                  >
                    {isSavingRecord ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Link2 className="w-3.5 h-3.5" />
                    )}
                    <span>{isSavingRecord ? 'Guardando...' : 'Encadenar y Guardar'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#00f0ff] text-[#050508] font-mono font-bold text-xs rounded hover:brightness-110 whitespace-nowrap"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Iniciar Sesión para Guardar</span>
                  </button>
                )}
              </div>
            </div>
          </form>
        )}

        {/* SUBMODE 2: Verify Integrity */}
        {subMode === 'verificar' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-[#07090e] border border-white/10 rounded-md p-5 space-y-4">
              <div className="flex items-center gap-2">
                <FileSearch className="w-4 h-4 text-[#00f0ff]" aria-hidden="true" />
                <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-white">
                  Comparador Criptográfico de Integridad
                </h3>
              </div>

              {verifyTargetLabel && (
                <div className="text-[11px] font-mono text-[#00f0ff]">
                  Documento objetivo: {verifyTargetLabel}
                </div>
              )}

              <label className="block space-y-1.5 text-xs font-mono">
                <span className="text-white/65 block">Hash SHA-256 Esperado (64 hex)</span>
                <input
                  type="text"
                  value={verifyExpectedHash}
                  onChange={(e) => {
                    setVerifyExpectedHash(e.target.value);
                    setVerifyTargetLabel('');
                  }}
                  placeholder="Pega el SHA-256 guardado o selecciona una fila del registro..."
                  className="w-full bg-[#050508] border border-white/15 rounded px-3 py-2 text-white placeholder:text-white/35 focus:outline-none focus:border-[#00f0ff]"
                />
              </label>

              <div className="space-y-2">
                <span className="text-xs font-mono text-white/65 block">
                  Archivo de Respaldo a Comprobar
                </span>
                <input
                  ref={verifyInputRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleVerifyFile(f);
                  }}
                />
                <button
                  type="button"
                  onClick={() => verifyInputRef.current?.click()}
                  disabled={isVerifyingFile}
                  className="w-full py-4 border border-dashed border-white/25 rounded-md bg-[#050508] hover:border-[#00f0ff]/60 text-xs font-mono text-white/85 flex items-center justify-center gap-2 transition-colors"
                >
                  {isVerifyingFile ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#00f0ff]" />
                  ) : (
                    <Upload className="w-4 h-4 text-[#00f0ff]" />
                  )}
                  <span>
                    {isVerifyingFile
                      ? 'Calculando hash...'
                      : verifyComputed
                        ? `Comprobar otro archivo (${verifyComputed.fileName})`
                        : 'Seleccionar archivo para verificar'}
                  </span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 bg-[#07090e] border border-white/10 rounded-md p-5 flex flex-col justify-center space-y-4">
              {!verifyComputed ? (
                <div className="text-center py-8 space-y-2">
                  <ShieldCheck className="w-8 h-8 text-white/25 mx-auto" aria-hidden="true" />
                  <p className="text-xs font-mono text-white/55">
                    Ingresa un hash esperado y selecciona el archivo local para comprobar si fue
                    alterado.
                  </p>
                </div>
              ) : verifyVerdict === 'MATCH' ? (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 text-emerald-300">
                    <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <h4 className="text-sm font-semibold">
                        Integridad Verificada — Coincidencia Exacta
                      </h4>
                      <p className="text-xs text-emerald-200/80 mt-0.5">
                        El archivo {verifyComputed.fileName} ({formatBytes(verifyComputed.fileSizeBytes)}) es bit a bit idéntico al hash esperado.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <HashFingerprintGrid hash={verifyComputed.sha256} />
                    <div className="font-mono text-[11px] text-emerald-300 break-all bg-[#050508] border border-emerald-500/35 rounded p-3 flex-1">
                      {verifyComputed.sha256}
                    </div>
                  </div>
                </div>
              ) : verifyVerdict === 'MISMATCH' ? (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 text-rose-300">
                    <XCircle className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <h4 className="text-sm font-semibold">
                        Discrepancia Detectada — Hashes Distintos
                      </h4>
                      <p className="text-xs text-rose-200/80 mt-0.5">
                        El archivo {verifyComputed.fileName} NO coincide con el hash SHA-256
                        esperado. Puede ser una versión diferente o haber sido modificado.
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2 text-[11px] font-mono">
                    <div>
                      <span className="text-white/50 block mb-1">Esperado:</span>
                      <div className="p-2 bg-[#050508] border border-white/10 rounded break-all text-white/80">
                        {normalizedExpectedVerify}
                      </div>
                    </div>
                    <div>
                      <span className="text-rose-300 block mb-1">Calculado en archivo:</span>
                      <div className="p-2 bg-[#050508] border border-rose-500/40 rounded break-all text-rose-300">
                        {verifyComputed.sha256}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-mono text-amber-300">
                    Hash calculado. Ingresa un SHA-256 válido de 64 caracteres hexadecimales para
                    comparar.
                  </p>
                  <div className="p-3 bg-[#050508] border border-white/10 rounded font-mono text-[11px] text-[#00f0ff] break-all">
                    {verifyComputed.sha256}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SUBMODE 3: Bundled Source Documents Real Hashing */}
        {subMode === 'base' && (
          <div className="overflow-x-auto bg-[#07090e] border border-white/10 rounded-md p-4">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[11px] font-mono uppercase text-white/50">
                  <th className="py-2 pr-3 font-medium">Documento Fuente</th>
                  <th className="py-2 pr-3 font-medium text-right">Tamaño</th>
                  <th className="py-2 pr-3 font-medium">SHA-256 Real del Archivo</th>
                  <th className="py-2 pr-3 font-medium">Nota / Hash Declarado</th>
                  <th className="py-2 font-medium text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {SOURCE_DOCUMENTS.map((docItem) => {
                  const digest = baseDigests[docItem.id];
                  const declared = DECLARED_SOURCE_HASHES[docItem.id];
                  const isBusy = hashingBaseId === docItem.id;
                  return (
                    <tr key={docItem.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-3 min-w-[220px]">
                        <div className="font-medium text-white leading-snug">{docItem.title}</div>
                        <div className="text-[11px] font-mono text-white/45 mt-0.5">
                          {docItem.category} · {docItem.fileType} · {docItem.dateLabel}
                        </div>
                      </td>
                      <td className="py-3 pr-3 font-mono tabular-nums text-right text-white/75 whitespace-nowrap">
                        {digest ? formatBytes(digest.fileSizeBytes) : '—'}
                      </td>
                      <td className="py-3 pr-3 font-mono text-[11px] min-w-[210px]">
                        {digest ? (
                          <div className="flex items-center gap-2">
                            <span className="text-[#00f0ff]">{truncateHash(digest.sha256, 12, 10)}</span>
                            <button
                              type="button"
                              onClick={() => void handleCopy(digest.sha256, docItem.id)}
                              className="text-white/50 hover:text-white"
                              aria-label={`Copiar hash de ${docItem.title}`}
                            >
                              {copiedKey === docItem.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-white/40">Sin calcular aún</span>
                        )}
                      </td>
                      <td className="py-3 pr-3 text-[11px] text-white/60 min-w-[180px]">
                        {declared ? (
                          <div className="space-y-0.5">
                            <span className="block font-mono text-amber-300">
                              Declarado en PDF: {truncateHash(declared, 10, 8)}
                            </span>
                            {digest && (
                              <span
                                className={`block font-mono ${
                                  digest.sha256 === declared
                                    ? 'text-emerald-400'
                                    : 'text-amber-200/80'
                                }`}
                              >
                                {digest.sha256 === declared
                                  ? 'Coincide con el binario'
                                  : 'Distinto al binario (hash de lote interno)'}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-white/40">Sin hash interno declarado</span>
                        )}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {!digest ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void handleComputeBaseDoc(
                                  docItem.id,
                                  docItem.filePath,
                                  docItem.title
                                )
                              }
                              className="px-2.5 py-1.5 bg-white/5 border border-white/15 rounded text-[11px] font-mono text-white/85 hover:bg-white/10 whitespace-nowrap"
                            >
                              {isBusy ? 'Calculando...' : 'Calcular SHA-256'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => stageBaseDocument(docItem.id)}
                              className="px-2.5 py-1.5 bg-[#00f0ff]/15 border border-[#00f0ff]/40 rounded text-[11px] font-mono text-[#00f0ff] hover:bg-[#00f0ff]/25 whitespace-nowrap"
                            >
                              Registrar
                            </button>
                          )}
                          <a
                            href={docItem.filePath}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 bg-white/5 border border-white/15 rounded text-white/75 hover:text-white"
                            aria-label={`Abrir ${docItem.title}`}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Traceability Registry Table & Selected Inspector */}
      <section className="bg-white/[0.03] border border-white/10 rounded-lg p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-[#00f0ff] shrink-0" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider">
                Registro Encadenado de Trazabilidad (Firestore)
              </h3>
            </div>
            <p className="text-xs text-white/60">
              Cada entrada conserva su SHA-256 y enlace de cadena inmutables; solo pueden actualizarse
              los metadatos de revisión hasta su archivo definitivo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search
                className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar archivo, hash o radicado..."
                className="w-full bg-[#07090e] border border-white/15 rounded pl-9 pr-3 py-1.5 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#00f0ff]"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'TODAS' | DocumentCategory)}
              aria-label="Filtrar por categoría"
              className="bg-[#07090e] border border-white/15 rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-[#00f0ff]"
            >
              <option value="TODAS">Todas las categorías</option>
              {DOCUMENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status Segmented Filter */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#07090e] border border-white/10 rounded-md w-fit">
          {(['TODOS', ...DOCUMENT_STATUSES] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded text-[11px] font-mono transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === st
                  ? 'bg-[#00f0ff]/15 text-[#00f0ff]'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {!isAuthenticated ? (
          <div className="bg-[#07090e] border border-white/10 rounded-md p-8 text-center space-y-3">
            <Lock className="w-6 h-6 text-white/35 mx-auto" aria-hidden="true" />
            <p className="text-xs font-mono text-white/70">
              Inicia sesión con tu cuenta de Google para consultar y persistir tu bóveda privada de
              hashes SHA-256 y trazabilidad en Firestore.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 bg-[#00f0ff] text-[#050508] font-mono font-bold text-xs rounded hover:brightness-110"
            >
              Iniciar Sesión
            </button>
          </div>
        ) : isLoadingRecords ? (
          <div className="space-y-2 py-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-11 bg-white/[0.04] rounded animate-pulse" />
            ))}
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="bg-[#07090e] border border-white/10 rounded-md p-8 text-center space-y-2">
            <p className="text-xs font-mono text-white/65">
              {records.length === 0
                ? 'Aún no hay archivos documentales registrados en tu trazabilidad.'
                : 'Ningún registro coincide con los filtros de búsqueda actuales.'}
            </p>
            {records.length === 0 && (
              <button
                type="button"
                onClick={() => setSubMode('base')}
                className="px-3 py-1.5 bg-white/5 border border-white/15 rounded text-[11px] font-mono text-[#00f0ff] hover:bg-white/10"
              >
                Calcular hashes de los 7 archivos base
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className={`${selectedRecord ? 'lg:col-span-7' : 'lg:col-span-12'} overflow-x-auto bg-[#07090e] border border-white/10 rounded-md p-4`}>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[11px] font-mono uppercase text-white/50">
                    <th className="py-2 pr-3 font-medium">Archivo / Referencia</th>
                    <th className="py-2 pr-3 font-medium">SHA-256</th>
                    <th className="py-2 pr-3 font-medium">Cadena</th>
                    <th className="py-2 pr-3 font-medium">Evidencia</th>
                    <th className="py-2 font-medium text-right">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredRecords.map((rec) => {
                    const isSelected = rec.id === selectedRecordId;
                    const linkOk = chainCheck?.linkStatusById[rec.id] !== false;
                    return (
                      <tr
                        key={rec.id}
                        onClick={() =>
                          setSelectedRecordId((prev) => (prev === rec.id ? null : rec.id))
                        }
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#00f0ff]/10' : 'hover:bg-white/[0.03]'
                        }`}
                      >
                        <td className="py-3 pr-3 min-w-[180px]">
                          <div className="font-medium text-white truncate max-w-[240px]">
                            {rec.fileName}
                          </div>
                          <div className="text-[11px] font-mono text-white/45 mt-0.5">
                            {rec.referenceCode || 'Sin radicado'} · {formatBytes(rec.fileSizeBytes)}
                          </div>
                        </td>
                        <td className="py-3 pr-3 font-mono text-[11px] text-[#00f0ff] whitespace-nowrap tabular-nums">
                          {truncateHash(rec.sha256, 8, 6)}
                        </td>
                        <td className="py-3 pr-3 font-mono text-[11px] whitespace-nowrap">
                          {linkOk ? (
                            <span className="text-emerald-400">Íntegro</span>
                          ) : (
                            <span className="text-rose-400">Roto</span>
                          )}
                        </td>
                        <td className="py-3 pr-3 font-mono text-[11px] text-white/70 whitespace-nowrap">
                          {rec.evidenceLevel}
                        </td>
                        <td
                          className={`py-3 font-mono text-[11px] text-right whitespace-nowrap ${
                            rec.status === 'VERIFICADO'
                              ? 'text-emerald-400'
                              : rec.status === 'OBSERVADO'
                                ? 'text-amber-300'
                                : rec.status === 'ARCHIVADO'
                                  ? 'text-white/45'
                                  : 'text-[#00f0ff]'
                          }`}
                        >
                          {rec.status}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {selectedRecord && (
              <aside className="lg:col-span-5 bg-[#07090e] border border-white/15 rounded-md p-5 space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-white truncate">
                      {selectedRecord.fileName}
                    </h4>
                    <p className="text-[11px] font-mono text-white/50 tabular-nums mt-0.5">
                      Creado: {selectedRecord.createdAt.toLocaleString('es-CO')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedRecordId(null)}
                    className="text-xs font-mono text-white/55 hover:text-white shrink-0"
                  >
                    Cerrar
                  </button>
                </div>

                {/* Cryptographic Identity Block */}
                <div className="flex items-start gap-3">
                  <HashFingerprintGrid hash={selectedRecord.sha256} />
                  <div className="min-w-0 flex-1 space-y-2 text-[11px] font-mono">
                    <div>
                      <span className="text-white/45 block">SHA-256 (Inmutable)</span>
                      <div className="flex items-center gap-1.5 text-[#00f0ff] break-all">
                        <span>{selectedRecord.sha256}</span>
                        <button
                          type="button"
                          onClick={() => void handleCopy(selectedRecord.sha256, 'detail-sha')}
                          className="shrink-0 text-white/60 hover:text-white"
                          aria-label="Copiar SHA-256"
                        >
                          {copiedKey === 'detail-sha' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setVerifyExpectedHash(selectedRecord.sha256);
                          setVerifyTargetLabel(selectedRecord.fileName);
                          setVerifyComputed(null);
                          setSubMode('verificar');
                        }}
                        className="px-2.5 py-1 bg-[#00f0ff]/15 border border-[#00f0ff]/40 rounded text-[#00f0ff] hover:bg-[#00f0ff]/25 whitespace-nowrap"
                      >
                        Verificar con archivo local
                      </button>
                    </div>
                  </div>
                </div>

                {/* Hash Chain Block */}
                <div className="bg-[#050508] border border-white/10 rounded p-3 space-y-2 text-[11px] font-mono">
                  <div className="flex items-center justify-between">
                    <span className="text-white/50">Enlace de Cadena</span>
                    {chainCheck?.linkStatusById[selectedRecord.id] !== false ? (
                      <span className="text-emerald-400 inline-flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" /> Verificado
                      </span>
                    ) : (
                      <span className="text-rose-400 inline-flex items-center gap-1">
                        <ShieldAlert className="w-3.5 h-3.5" /> Discrepancia
                      </span>
                    )}
                  </div>
                  <div className="text-white/55 break-all">
                    Previo: {truncateHash(selectedRecord.previousChainHash, 14, 10)}
                  </div>
                  <div className="text-white/85 break-all">
                    Actual: {truncateHash(selectedRecord.chainHash, 14, 10)}
                  </div>
                </div>

                {/* Editable Metadata (Locked if ARCHIVADO) */}
                {selectedRecord.status === 'ARCHIVADO' ? (
                  <div className="space-y-2 text-xs border-t border-white/10 pt-3">
                    <div className="font-mono text-[11px] text-white/55 flex items-center gap-1.5">
                      <Archive className="w-3.5 h-3.5" />
                      <span>Registro archivado permanentemente (solo lectura).</span>
                    </div>
                    <p className="text-white/75">{selectedRecord.notes || 'Sin notas.'}</p>
                  </div>
                ) : (
                  <div className="space-y-3 border-t border-white/10 pt-3 text-xs font-mono">
                    <div className="grid grid-cols-2 gap-3">
                      <label className="space-y-1">
                        <span className="text-white/55 block text-[11px]">Estado</span>
                        <select
                          value={editStatus}
                          onChange={(e) => setEditStatus(e.target.value as DocumentStatus)}
                          className="w-full bg-[#050508] border border-white/15 rounded px-2.5 py-1.5 text-white"
                        >
                          {(['REGISTRADO', 'VERIFICADO', 'OBSERVADO'] as const).map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1">
                        <span className="text-white/55 block text-[11px]">Evidencia</span>
                        <select
                          value={editEvidence}
                          onChange={(e) => setEditEvidence(e.target.value as EvidenceLevel)}
                          className="w-full bg-[#050508] border border-white/15 rounded px-2.5 py-1.5 text-white"
                        >
                          {EVIDENCE_LEVELS.map((lvl) => (
                            <option key={lvl} value={lvl}>
                              {lvl}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <label className="block space-y-1">
                      <span className="text-white/55 block text-[11px]">Categoría</span>
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value as DocumentCategory)}
                        className="w-full bg-[#050508] border border-white/15 rounded px-2.5 py-1.5 text-white"
                      >
                        {DOCUMENT_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-1">
                      <span className="text-white/55 block text-[11px]">Radicado / Código</span>
                      <input
                        type="text"
                        maxLength={120}
                        value={editRefCode}
                        onChange={(e) => setEditRefCode(e.target.value)}
                        className="w-full bg-[#050508] border border-white/15 rounded px-2.5 py-1.5 text-white"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-white/55 block text-[11px]">Hash Declarado</span>
                      <input
                        type="text"
                        maxLength={72}
                        value={editDeclaredHash}
                        onChange={(e) => setEditDeclaredHash(e.target.value)}
                        className="w-full bg-[#050508] border border-white/15 rounded px-2.5 py-1.5 text-white"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-white/55 block text-[11px]">Notas</span>
                      <textarea
                        rows={2}
                        maxLength={500}
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        className="w-full bg-[#050508] border border-white/15 rounded px-2.5 py-1.5 text-white resize-none"
                      />
                    </label>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                      <button
                        type="button"
                        disabled={isUpdatingRecord}
                        onClick={() => void handleUpdateSelected('ARCHIVADO')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white/5 border border-white/15 rounded text-[11px] text-white/70 hover:text-amber-300 hover:border-amber-500/40 whitespace-nowrap"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        <span>Archivar (Bloquear)</span>
                      </button>

                      <button
                        type="button"
                        disabled={isUpdatingRecord}
                        onClick={() => void handleUpdateSelected()}
                        className="px-3 py-1.5 bg-[#00f0ff] text-[#050508] font-bold rounded text-[11px] hover:brightness-110 disabled:opacity-50 whitespace-nowrap"
                      >
                        {isUpdatingRecord ? 'Guardando...' : 'Guardar Cambios'}
                      </button>
                    </div>
                  </div>
                )}
              </aside>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
