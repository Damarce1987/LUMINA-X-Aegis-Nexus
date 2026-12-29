'use client';

import React, { useState } from 'react';
import { addDoc, collection, getDoc, serverTimestamp } from 'firebase/firestore';
import { CheckCircle2, Copy, Fingerprint, Loader2, ShieldAlert } from 'lucide-react';
import { db } from '../lib/firebase';
import {
  computeTelemetrySnapshotHash,
  TelemetrySnapshotInput,
} from '../lib/telemetry-hash-anchor';

interface TelemetryHashAnchorPanelProps {
  telemetryRecords: TelemetrySnapshotInput[];
  userUid: string | null;
  isAuthenticated: boolean;
}

interface AnchorResult {
  id: string;
  hash: string;
  recordCount: number;
}

export function TelemetryHashAnchorPanel({
  telemetryRecords,
  userUid,
  isAuthenticated,
}: TelemetryHashAnchorPanelProps) {
  const [isAnchoring, setIsAnchoring] = useState(false);
  const [result, setResult] = useState<AnchorResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<'success' | 'error' | null>(null);
  const [copied, setCopied] = useState(false);

  const handleAnchor = async () => {
    if (!isAuthenticated || !userUid) {
      setMessageType('error');
      setMessage('Inicia sesión con una cuenta verificada para crear un anclaje.');
      return;
    }
    if (telemetryRecords.length === 0) {
      setMessageType('error');
      setMessage('No hay lecturas visibles de Firestore para calcular la huella.');
      return;
    }
    if (isAnchoring) return;

    setIsAnchoring(true);
    setMessage(null);
    setMessageType(null);
    setResult(null);

    try {
      const snapshot = await computeTelemetrySnapshotHash(telemetryRecords);
      const anchorRef = await addDoc(collection(db, 'telemetry_hash_anchors'), {
        uid: userUid,
        algorithm: snapshot.algorithm,
        schema: snapshot.schema,
        hash: snapshot.hash,
        sourceCollection: 'telemetry',
        sourceRecordIds: snapshot.sourceRecordIds,
        recordCount: snapshot.recordCount,
        canonicalPayload: snapshot.canonicalPayload,
        captureMode: 'client-canonical-snapshot',
        createdAt: serverTimestamp(),
      });

      const persisted = await getDoc(anchorRef);
      if (!persisted.exists()) {
        throw new Error('Firestore aceptó la escritura, pero no fue posible confirmar la lectura posterior. Revisa el registro antes de repetir.');
      }

      const saved = persisted.data();
      if (
        saved.uid !== userUid ||
        saved.hash !== snapshot.hash ||
        saved.canonicalPayload !== snapshot.canonicalPayload ||
        saved.recordCount !== snapshot.recordCount
      ) {
        throw new Error('La lectura posterior no coincide con la captura calculada. El anclaje requiere revisión.');
      }

      setResult({
        id: anchorRef.id,
        hash: snapshot.hash,
        recordCount: snapshot.recordCount,
      });
      setMessageType('success');
      setMessage('Huella calculada y registro confirmado mediante lectura posterior de Firestore.');
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code;
      const detail = error instanceof Error ? error.message : 'Error desconocido.';
      setMessageType('error');
      setMessage(
        code === 'permission-denied'
          ? 'Firestore denegó el anclaje. Comprueba que las reglas estén desplegadas y que la cuenta tenga el correo verificado.'
          : detail
      );
    } finally {
      setIsAnchoring(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.hash);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setMessageType('error');
      setMessage('No se pudo copiar la huella al portapapeles.');
    }
  };

  return (
    <section className="relative z-10 mt-5 rounded-lg border border-[#00f0ff]/25 bg-[#00f0ff]/[0.035] p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Fingerprint className="h-4 w-4 text-[#00f0ff]" aria-hidden="true" />
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">
              Anclaje SHA-256 de telemetría
            </h2>
          </div>
          <p className="max-w-3xl text-[11px] leading-relaxed text-white/60">
            Calcula una huella determinística de las últimas lecturas visibles (hasta 28) y guarda
            el manifiesto junto con su SHA-256 en una colección de solo creación.
          </p>
        </div>
        <span className="rounded border border-white/15 px-2 py-1 text-[10px] font-mono text-white/60">
          {telemetryRecords.length} / 28 registros visibles
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void handleAnchor()}
          disabled={!isAuthenticated || telemetryRecords.length === 0 || isAnchoring}
          className="inline-flex items-center gap-2 rounded bg-[#00f0ff] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#050508] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isAnchoring ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Fingerprint className="h-4 w-4" aria-hidden="true" />
          )}
          {isAnchoring ? 'Calculando y guardando…' : 'Anclar huella actual'}
        </button>
        {!isAuthenticated && (
          <span className="text-[11px] text-amber-300">Inicia sesión para habilitar el anclaje.</span>
        )}
        {isAuthenticated && telemetryRecords.length === 0 && (
          <span className="text-[11px] text-white/45">No hay lecturas disponibles.</span>
        )}
      </div>

      {message && (
        <div
          role={messageType === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-2 rounded border px-3 py-2 text-xs ${
            messageType === 'success'
              ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200'
              : 'border-rose-400/30 bg-rose-500/10 text-rose-200'
          }`}
        >
          {messageType === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{message}</span>
        </div>
      )}

      {result && (
        <div className="space-y-2 rounded border border-emerald-400/25 bg-[#07090e] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
              Registro confirmado · {result.recordCount} lecturas
            </span>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1 rounded border border-white/15 px-2 py-1 text-[10px] text-white/70 hover:bg-white/5"
            >
              <Copy className="h-3 w-3" aria-hidden="true" />
              {copied ? 'Copiado' : 'Copiar SHA-256'}
            </button>
          </div>
          <code className="block break-all text-[11px] leading-relaxed text-white">{result.hash}</code>
          <p className="break-all text-[10px] font-mono text-white/40">Firestore document: {result.id}</p>
        </div>
      )}

      <p className="flex items-start gap-2 text-[10px] leading-relaxed text-amber-200/80">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        El hash se calcula en el cliente y se auto-declara al escribirlo. Las reglas bloquean
        actualizaciones y borrados desde clientes, pero no impiden cambios por administradores con
        privilegios IAM ni prueban el origen, calibración o veracidad de los sensores.
      </p>
    </section>
  );
}
