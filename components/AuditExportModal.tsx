'use client';

import React, { useEffect, useState } from 'react';
import {
  AuditComplianceReport,
  buildAuditComplianceReport,
  decryptAuditJsonEnvelope,
  exportAuditPdfReport,
  exportEncryptedJsonReport,
  fetchCompleteTelemetryHistory,
} from '../lib/audit-export';
import { REGULATORY_EVIDENCE } from '../lib/regulatory-data';
import { fetchUserDocumentRecords } from '../lib/document-hash-vault';
import {
  CheckCircle2,
  Download,
  FileText,
  KeyRound,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';

interface AuditExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAuthenticated: boolean;
  userUid?: string | null;
  operatorEmail: string | null;
  liveRecordsCount: number;
}

type ExportFormat = 'pdf' | 'encrypted_json';
type ModalMode = 'export' | 'verify';

export function AuditExportModal({
  isOpen,
  onClose,
  isAuthenticated,
  userUid = null,
  operatorEmail,
  liveRecordsCount,
}: AuditExportModalProps) {
  const [mode, setMode] = useState<ModalMode>('export');
  const [format, setFormat] = useState<ExportFormat>('pdf');
  const [passphrase, setPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Verification / Decryption state
  const [verifyFileContent, setVerifyFileContent] = useState<string | null>(null);
  const [verifyFileName, setVerifyFileName] = useState<string | null>(null);
  const [verifyPassphrase, setVerifyPassphrase] = useState('');
  const [verifiedReport, setVerifiedReport] = useState<{
    report: AuditComplianceReport;
    integrityVerified: boolean;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleExport = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMessage(null);

    if (format === 'encrypted_json') {
      if (passphrase.length < 8) {
        setErrorMsg('La frase de cifrado debe tener al menos 8 caracteres.');
        return;
      }
      if (passphrase !== confirmPassphrase) {
        setErrorMsg('Las frases de cifrado no coinciden.');
        return;
      }
    }

    setIsExporting(true);
    try {
      const completeHistory = await fetchCompleteTelemetryHistory(isAuthenticated);
      let documentRecords: Awaited<ReturnType<typeof fetchUserDocumentRecords>> = [];
      if (isAuthenticated && userUid) {
        try {
          documentRecords = await fetchUserDocumentRecords(userUid);
        } catch {
          documentRecords = [];
        }
      }
      const report = buildAuditComplianceReport(completeHistory, operatorEmail, documentRecords);

      if (format === 'pdf') {
        exportAuditPdfReport(report);
        setStatusMessage(
          `PDF generado con ${completeHistory.length} registros reales, ${REGULATORY_EVIDENCE.length} marcos regulatorios y ${documentRecords.length} hashes SHA-256.`
        );
      } else {
        const envelope = await exportEncryptedJsonReport(report, passphrase);
        setStatusMessage(
          `JSON cifrado (AES-256-GCM) exportado · ${envelope.metadata.recordCount} registros · SHA-256: ${envelope.metadata.plaintextSha256.slice(0, 12)}...`
        );
        setPassphrase('');
        setConfirmPassphrase('');
      }
    } catch (error: unknown) {
      const msg =
        error instanceof Error
          ? error.message
          : 'No se pudo completar la exportación de auditoría.';
      setErrorMsg(
        msg.includes('permission') || msg.includes('PERMISSION_DENIED')
          ? 'Permiso denegado al consultar el historial completo de telemetría en Firestore.'
          : msg
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setVerifiedReport(null);
    const file = e.target.files?.[0];
    if (!file) return;
    setVerifyFileName(file.name);
    const text = await file.text();
    setVerifyFileContent(text);
  };

  const handleDecryptVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setVerifiedReport(null);

    if (!verifyFileContent) {
      setErrorMsg('Selecciona un archivo .encrypted.json primero.');
      return;
    }
    if (!verifyPassphrase) {
      setErrorMsg('Ingresa la frase de descifrado.');
      return;
    }

    try {
      const result = await decryptAuditJsonEnvelope(verifyFileContent, verifyPassphrase);
      setVerifiedReport(result);
    } catch (error: unknown) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Error al descifrar el archivo.'
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-export-title"
      className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-[#090d16] border border-white/15 rounded-lg w-full max-w-xl shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#00f0ff] shrink-0" aria-hidden="true" />
            <div>
              <h2 id="audit-export-title" className="text-sm font-semibold text-white">
                Exportar Reporte de Auditoría Ética
              </h2>
              <p className="text-[11px] font-mono text-white/50">
                Telemetría real + Evidencia regulatoria + LRI v3.0, NI 43-101 y DIAN
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de exportación"
            className="p-1.5 rounded text-white/60 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switch */}
        <div className="px-6 pt-4">
          <div className="flex items-center gap-1 p-1 bg-[#050508] border border-white/10 rounded-md w-fit">
            <button
              type="button"
              onClick={() => {
                setMode('export');
                setErrorMsg(null);
                setStatusMessage(null);
              }}
              className={`px-3 py-1.5 rounded text-xs font-mono transition-colors whitespace-nowrap shrink-0 ${
                mode === 'export'
                  ? 'bg-[#00f0ff] text-[#050508] font-bold'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Exportar Reporte
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('verify');
                setErrorMsg(null);
                setStatusMessage(null);
              }}
              className={`px-3 py-1.5 rounded text-xs font-mono transition-colors whitespace-nowrap shrink-0 ${
                mode === 'verify'
                  ? 'bg-[#00f0ff] text-[#050508] font-bold'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Verificar / Descifrar JSON
            </button>
          </div>
        </div>

        {mode === 'export' ? (
          <form onSubmit={handleExport} className="p-6 space-y-5">
            {/* Scope Summary */}
            <div className="bg-[#050508] border border-white/10 rounded-md p-4 grid grid-cols-2 gap-4 text-xs font-mono tabular-nums">
              <div>
                <span className="block text-[10px] text-white/45 uppercase">
                  Telemetría Firestore
                </span>
                <span className="text-white font-semibold mt-0.5 block">
                  {isAuthenticated
                    ? `${liveRecordsCount}+ lecturas reales (hasta 500)`
                    : '0 lecturas (sin sesión activa)'}
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-white/45 uppercase">
                  Evidencia Regulatoria
                </span>
                <span className="text-[#00f0ff] font-semibold mt-0.5 block">
                  {REGULATORY_EVIDENCE.length} marcos verificados
                </span>
              </div>
            </div>

            {!isAuthenticated && (
              <p className="text-[11px] text-amber-300/90 bg-amber-950/30 border border-amber-500/30 rounded-md px-3 py-2.5 leading-relaxed">
                No has iniciado sesión: el reporte incluirá toda la evidencia regulatoria, política
                de separación y topología, con 0 registros de telemetría (sin simulación).
              </p>
            )}

            {/* Format Selector */}
            <div className="space-y-2">
              <span className="block text-xs font-mono text-white/70">
                Formato de Exportación
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFormat('pdf')}
                  className={`p-3.5 rounded-md border text-left transition-colors ${
                    format === 'pdf'
                      ? 'bg-[#00f0ff]/10 border-[#00f0ff] text-white'
                      : 'bg-[#050508] border-white/10 text-white/70 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-2 font-mono text-xs font-bold mb-1">
                    <FileText className="w-4 h-4 text-[#00f0ff]" aria-hidden="true" />
                    <span>Documento PDF (.pdf)</span>
                  </div>
                  <p className="text-[11px] text-white/55">
                    Reporte legible paginado para revisión legal ante entidades (SIC / AEPD).
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setFormat('encrypted_json')}
                  className={`p-3.5 rounded-md border text-left transition-colors ${
                    format === 'encrypted_json'
                      ? 'bg-[#00f0ff]/10 border-[#00f0ff] text-white'
                      : 'bg-[#050508] border-white/10 text-white/70 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-2 font-mono text-xs font-bold mb-1">
                    <Lock className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                    <span>JSON Cifrado (AES-256)</span>
                  </div>
                  <p className="text-[11px] text-white/55">
                    Archivo AES-256-GCM + PBKDF2-SHA256 con hash de integridad verificable.
                  </p>
                </button>
              </div>
            </div>

            {/* Passphrase Inputs for Encrypted JSON */}
            {format === 'encrypted_json' && (
              <div className="space-y-3 bg-[#050508] border border-white/10 rounded-md p-4">
                <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cifrado Cliente AES-256-GCM (PBKDF2 250k iteraciones)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 text-xs font-mono">
                    <span className="text-white/60 block">Frase secreta (mín. 8 car.)</span>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={passphrase}
                      onChange={(e) => setPassphrase(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-[#090d16] border border-white/15 rounded px-3 py-2 text-white focus:outline-none focus:border-[#00f0ff]"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-mono">
                    <span className="text-white/60 block">Confirmar frase</span>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={confirmPassphrase}
                      onChange={(e) => setConfirmPassphrase(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-[#090d16] border border-white/15 rounded px-3 py-2 text-white focus:outline-none focus:border-[#00f0ff]"
                    />
                  </label>
                </div>
              </div>
            )}

            {errorMsg && (
              <p className="text-xs font-mono text-red-300 bg-red-950/40 border border-red-500/40 rounded px-3 py-2">
                {errorMsg}
              </p>
            )}

            {statusMessage && (
              <div className="flex items-start gap-2 text-xs font-mono text-emerald-300 bg-emerald-950/30 border border-emerald-500/40 rounded px-3 py-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{statusMessage}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded text-xs font-mono text-white/70 hover:text-white bg-white/5 border border-white/10 transition-colors"
              >
                Cerrar
              </button>
              <button
                type="submit"
                disabled={isExporting}
                className="inline-flex items-center gap-2 px-4 py-2 rounded text-xs font-mono font-bold bg-[#00f0ff] text-[#050508] hover:brightness-110 transition-all disabled:opacity-50 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isExporting
                    ? 'Generando...'
                    : format === 'pdf'
                      ? 'Descargar PDF'
                      : 'Cifrar y Descargar JSON'}
                </span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleDecryptVerify} className="p-6 space-y-4">
            <p className="text-xs text-white/70 leading-relaxed">
              Valida cualquier archivo <span className="font-mono">.encrypted.json</span>{' '}
              exportado anteriormente descifrándolo localmente en tu navegador y comprobando su
              firma de integridad SHA-256.
            </p>

            <label className="block space-y-1.5 text-xs font-mono">
              <span className="text-white/70 block">Archivo JSON cifrado</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="block w-full text-xs text-white/70 file:mr-3 file:py-2 file:px-3 file:rounded file:border file:border-white/15 file:text-xs file:font-mono file:bg-white/5 file:text-white hover:file:bg-white/10"
              />
              {verifyFileName && (
                <span className="text-[11px] text-[#00f0ff] block">
                  Cargado: {verifyFileName}
                </span>
              )}
            </label>

            <label className="block space-y-1.5 text-xs font-mono">
              <span className="text-white/70 block">Frase de descifrado</span>
              <input
                type="password"
                value={verifyPassphrase}
                onChange={(e) => setVerifyPassphrase(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#050508] border border-white/15 rounded px-3 py-2 text-white focus:outline-none focus:border-[#00f0ff]"
              />
            </label>

            {errorMsg && (
              <p className="text-xs font-mono text-red-300 bg-red-950/40 border border-red-500/40 rounded px-3 py-2">
                {errorMsg}
              </p>
            )}

            {verifiedReport && (
              <div className="bg-[#050508] border border-emerald-500/40 rounded-md p-4 space-y-2 text-xs font-mono">
                <div className="flex items-center justify-between text-emerald-400">
                  <span>Descifrado Exitoso</span>
                  <span>
                    {verifiedReport.integrityVerified
                      ? 'SHA-256 Íntegro'
                      : 'Hash Discrepante'}
                  </span>
                </div>
                <div className="text-white/75 space-y-1 text-[11px] tabular-nums">
                  <div>
                    Generado: {new Date(verifiedReport.report.generatedAtIso).toLocaleString('es-CO')}
                  </div>
                  <div>
                    Registros telemetría: {verifiedReport.report.summary.totalTelemetryRecords} ·
                    Normas: {verifiedReport.report.summary.regulatoryFrameworksCount}
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded text-xs font-mono text-white/70 hover:text-white bg-white/5 border border-white/10 transition-colors"
              >
                Cerrar
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 rounded text-xs font-mono font-bold bg-[#00f0ff] text-[#050508] hover:brightness-110 transition-all whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Descifrar y Verificar</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
