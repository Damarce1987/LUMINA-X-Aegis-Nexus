import { jsPDF } from 'jspdf';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  EDGE_TOPOLOGY_NODES,
  EdgeNodeRecord,
  FINANCIAL_BACKING_ASSETS,
  FinancialAssetRecord,
  HYDROTHERMAL_REGULATORY_ROADMAP,
  HydrothermalRoadmapStep,
  NON_MEDICAL_PRIVACY_DISCLAIMER,
  REGULATORY_EVIDENCE,
  RegulatoryEvidenceItem,
} from './regulatory-data';
import {
  CRITICAL_BLOCKERS_CHECKLIST,
  DIAN_CREDENTIALS,
  LRI_DOMAINS,
  LRI_OVERVIEW,
  NI43101_PREVALIDATION,
  VAULT_ALLOCATION_SPEC,
} from './ecosystem-data';
import { DocumentRecord } from './document-hash-vault';

export interface AuditTelemetryRecord {
  id: string;
  timestampIso: string;
  timestampDisplay: string;
  ionicTemp: number;
  psionicDensity: number;
  spectralRate: number;
  neuralCoherence: number;
}

export interface AuditComplianceReport {
  schemaVersion: string;
  reportTitle: string;
  generatedAtIso: string;
  operatorEmail: string | null;
  dataPolicy: string;
  summary: {
    totalTelemetryRecords: number;
    avgSpectralRateHz: number | null;
    avgNeuralCoherencePct: number | null;
    regulatoryFrameworksCount: number;
  };
  telemetryHistory: AuditTelemetryRecord[];
  regulatoryEvidence: RegulatoryEvidenceItem[];
  domainSeparationPolicy: {
    personalEmotionalScope: string;
    financialPatrimonialScope: string;
    nonContaminationRule: string;
  };
  edgeTopology: EdgeNodeRecord[];
  financialBackingReference: FinancialAssetRecord[];
  nonMedicalDisclaimer: typeof NON_MEDICAL_PRIVACY_DISCLAIMER;
  hydrothermalRoadmap: HydrothermalRoadmapStep[];
  consolidatedGovernance: {
    lriOverview: typeof LRI_OVERVIEW;
    lriDomains: typeof LRI_DOMAINS;
    ni43101Prevalidation: typeof NI43101_PREVALIDATION;
    dianFiscalStatus: {
      emitterName: string;
      nit: string;
      mercantileRegistration: string;
      softwareId: string;
      approvalStatus: string;
      documentsProcessed: number;
      lastCufe: string;
    };
    deterministicVaults: typeof VAULT_ALLOCATION_SPEC;
    criticalBlockers: typeof CRITICAL_BLOCKERS_CHECKLIST;
  };
  documentHashRecords: {
    id: string;
    fileName: string;
    fileSizeBytes: number;
    sha256: string;
    declaredSha256: string;
    previousChainHash: string;
    chainHash: string;
    category: string;
    evidenceLevel: string;
    referenceCode: string;
    status: string;
    createdAtIso: string;
  }[];
}

export interface EncryptedAuditEnvelope {
  format: 'LUMINA-AUDIT-ENCRYPTED-JSON';
  version: '1.0';
  encryption: {
    algorithm: 'AES-256-GCM';
    kdf: 'PBKDF2';
    hash: 'SHA-256';
    iterations: number;
    saltBase64: string;
    ivBase64: string;
  };
  metadata: {
    exportedAt: string;
    recordCount: number;
    regulatoryEvidenceCount: number;
    plaintextSha256: string;
  };
  ciphertextBase64: string;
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
  if (typeof ts === 'number' || typeof ts === 'string') {
    const parsed = new Date(ts);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

export function computeCoherenceScore(item: {
  ionicTemp: number;
  psionicDensity: number;
  spectralRate: number;
}): number {
  const ionicScore = Math.min(1, Math.max(0, item.ionicTemp / 500));
  const psionicNormalized =
    item.psionicDensity > 1.5 ? item.psionicDensity / 100 : item.psionicDensity;
  const psionicScore = Math.min(1, Math.max(0, psionicNormalized));
  const spectralScore = Math.min(1, Math.max(0, item.spectralRate / 100));
  const combined = (ionicScore * 0.3 + psionicScore * 0.3 + spectralScore * 0.4) * 100;
  return Number(combined.toFixed(1));
}

export async function fetchCompleteTelemetryHistory(
  isAuthenticated: boolean
): Promise<AuditTelemetryRecord[]> {
  if (!isAuthenticated) return [];

  const pathForGetDocs = 'telemetry';
  try {
    const q = query(
      collection(db, pathForGetDocs),
      orderBy('timestamp', 'desc'),
      limit(500)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const raw = docSnap.data() as {
        ionicTemp?: number;
        psionicDensity?: number;
        spectralRate?: number;
        timestamp?: unknown;
      };
      const date = resolveDate(raw.timestamp);
      const ionicTemp = Number(raw.ionicTemp ?? 0);
      const psionicDensity = Number(raw.psionicDensity ?? 0);
      const spectralRate = Number(raw.spectralRate ?? 0);

      return {
        id: docSnap.id,
        timestampIso: date.toISOString(),
        timestampDisplay: date.toLocaleString('es-CO', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }),
        ionicTemp,
        psionicDensity,
        spectralRate,
        neuralCoherence: computeCoherenceScore({
          ionicTemp,
          psionicDensity,
          spectralRate,
        }),
      };
    });
  } catch (error) {
    throw handleFirestoreError(error, OperationType.LIST, pathForGetDocs);
  }
}

export function buildAuditComplianceReport(
  telemetryHistory: AuditTelemetryRecord[],
  operatorEmail: string | null,
  documentRecords: DocumentRecord[] = []
): AuditComplianceReport {
  const count = telemetryHistory.length;
  const avgSpectral =
    count > 0
      ? Number(
          (
            telemetryHistory.reduce((acc, item) => acc + item.spectralRate, 0) / count
          ).toFixed(2)
        )
      : null;
  const avgCoherence =
    count > 0
      ? Number(
          (
            telemetryHistory.reduce((acc, item) => acc + item.neuralCoherence, 0) / count
          ).toFixed(1)
        )
      : null;

  return {
    schemaVersion: '1.0.0',
    reportTitle: 'LUMINA-X Aegis Nexus — Auditoría de Cumplimiento Ético y Regulatorio',
    generatedAtIso: new Date().toISOString(),
    operatorEmail,
    dataPolicy:
      'Datos reales de Firestore únicamente. Cero simulación sintética. Separación estricta entre esfera personal/emocional y activos financieros.',
    summary: {
      totalTelemetryRecords: count,
      avgSpectralRateHz: avgSpectral,
      avgNeuralCoherencePct: avgCoherence,
      regulatoryFrameworksCount: REGULATORY_EVIDENCE.length,
    },
    telemetryHistory,
    regulatoryEvidence: REGULATORY_EVIDENCE,
    domainSeparationPolicy: {
      personalEmotionalScope:
        'Protegido como dato sensible personalísimo e inalienable (Ley 1581/2012 Arts. 5-6, SIC Res. 52185, RGPD Art. 9, Neuroderechos Ley 21.383 y Marco UNESCO). Arquitectura State-Less sin retención de intenciones.',
      financialPatrimonialScope:
        'Activos materiales, materias primas y coberturas bursátiles reguladas por separación patrimonial (Ley 964/2005 y SFC). Cero endeudamiento bancario y cero margen forzado.',
      nonContaminationRule:
        'Las fluctuaciones emocionales o de coherencia neural nunca modifican posiciones financieras ni se monetizan; la volatilidad del mercado no perfila ni condiciona la privacidad mental.',
    },
    edgeTopology: EDGE_TOPOLOGY_NODES,
    financialBackingReference: FINANCIAL_BACKING_ASSETS,
    nonMedicalDisclaimer: NON_MEDICAL_PRIVACY_DISCLAIMER,
    hydrothermalRoadmap: HYDROTHERMAL_REGULATORY_ROADMAP,
    consolidatedGovernance: {
      lriOverview: LRI_OVERVIEW,
      lriDomains: LRI_DOMAINS,
      ni43101Prevalidation: NI43101_PREVALIDATION,
      dianFiscalStatus: {
        emitterName: DIAN_CREDENTIALS.emitterName,
        nit: DIAN_CREDENTIALS.nit,
        mercantileRegistration: DIAN_CREDENTIALS.mercantileRegistration,
        softwareId: DIAN_CREDENTIALS.softwareId,
        approvalStatus: DIAN_CREDENTIALS.approvalStatus,
        documentsProcessed: DIAN_CREDENTIALS.ublStats.documentsProcessed,
        lastCufe: DIAN_CREDENTIALS.ublStats.lastCufe,
      },
      deterministicVaults: VAULT_ALLOCATION_SPEC,
      criticalBlockers: CRITICAL_BLOCKERS_CHECKLIST,
    },
    documentHashRecords: documentRecords.map((rec) => ({
      id: rec.id,
      fileName: rec.fileName,
      fileSizeBytes: rec.fileSizeBytes,
      sha256: rec.sha256,
      declaredSha256: rec.declaredSha256,
      previousChainHash: rec.previousChainHash,
      chainHash: rec.chainHash,
      category: rec.category,
      evidenceLevel: rec.evidenceLevel,
      referenceCode: rec.referenceCode,
      status: rec.status,
      createdAtIso: rec.createdAt.toISOString(),
    })),
  };
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function deriveAesKey(
  passphrase: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
  usage: KeyUsage[]
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    usage
  );
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportEncryptedJsonReport(
  report: AuditComplianceReport,
  passphrase: string
): Promise<EncryptedAuditEnvelope> {
  if (passphrase.length < 8) {
    throw new Error('La frase de cifrado debe tener al menos 8 caracteres.');
  }

  const iterations = 250000;
  const salt = window.crypto.getRandomValues(new Uint8Array(new ArrayBuffer(16)));
  const iv = window.crypto.getRandomValues(new Uint8Array(new ArrayBuffer(12)));

  const encoder = new TextEncoder();
  const plaintextBytes = encoder.encode(JSON.stringify(report, null, 2));
  const digestBuffer = await window.crypto.subtle.digest('SHA-256', plaintextBytes);

  const key = await deriveAesKey(passphrase, salt, iterations, ['encrypt']);
  const ciphertextBuffer = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    plaintextBytes
  );

  const envelope: EncryptedAuditEnvelope = {
    format: 'LUMINA-AUDIT-ENCRYPTED-JSON',
    version: '1.0',
    encryption: {
      algorithm: 'AES-256-GCM',
      kdf: 'PBKDF2',
      hash: 'SHA-256',
      iterations,
      saltBase64: bytesToBase64(salt),
      ivBase64: bytesToBase64(iv),
    },
    metadata: {
      exportedAt: report.generatedAtIso,
      recordCount: report.telemetryHistory.length,
      regulatoryEvidenceCount: report.regulatoryEvidence.length,
      plaintextSha256: toHex(digestBuffer),
    },
    ciphertextBase64: bytesToBase64(new Uint8Array(ciphertextBuffer)),
  };

  const dateStamp = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify(envelope, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  triggerBlobDownload(blob, `lumina-auditoria-etica-${dateStamp}.encrypted.json`);
  return envelope;
}

export async function decryptAuditJsonEnvelope(
  rawJson: string,
  passphrase: string
): Promise<{ report: AuditComplianceReport; integrityVerified: boolean }> {
  const parsed = JSON.parse(rawJson) as EncryptedAuditEnvelope;
  if (parsed.format !== 'LUMINA-AUDIT-ENCRYPTED-JSON' || !parsed.ciphertextBase64) {
    throw new Error('El archivo no corresponde a un paquete cifrado de auditoría válido.');
  }

  const saltBytes = base64ToBytes(parsed.encryption.saltBase64);
  const ivBytes = base64ToBytes(parsed.encryption.ivBase64);
  const ciphertextBytes = base64ToBytes(parsed.ciphertextBase64);

  const salt = new Uint8Array(new ArrayBuffer(saltBytes.length));
  salt.set(saltBytes);
  const iv = new Uint8Array(new ArrayBuffer(ivBytes.length));
  iv.set(ivBytes);
  const ciphertext = new Uint8Array(new ArrayBuffer(ciphertextBytes.length));
  ciphertext.set(ciphertextBytes);

  const key = await deriveAesKey(
    passphrase,
    salt,
    parsed.encryption.iterations,
    ['decrypt']
  );

  let decryptedBuffer: ArrayBuffer;
  try {
    decryptedBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      ciphertext
    );
  } catch {
    throw new Error('Frase de descifrado incorrecta o archivo alterado.');
  }

  const digestBuffer = await window.crypto.subtle.digest('SHA-256', decryptedBuffer);
  const computedHash = toHex(digestBuffer);
  const integrityVerified = computedHash === parsed.metadata.plaintextSha256;

  const decoder = new TextDecoder();
  const report = JSON.parse(decoder.decode(decryptedBuffer)) as AuditComplianceReport;
  return { report, integrityVerified };
}

export function exportAuditPdfReport(report: AuditComplianceReport): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 16;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 16;
    }
  };

  // Top Header Band
  doc.setFillColor(10, 15, 26);
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setTextColor(0, 220, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('LUMINA-X AEGIS NEXUS', margin, 11);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.text('Reporte de Auditoría de Cumplimiento Ético, Telemetría y Evidencia Regulatoria', margin, 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(190, 205, 220);
  doc.text(
    `Generado: ${new Date(report.generatedAtIso).toLocaleString('es-CO')} | Operador: ${
      report.operatorEmail || 'Sin sesión autenticada'
    }`,
    margin,
    24
  );

  y = 36;

  // Section 1: Summary & Domain Separation
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. RESUMEN EJECUTIVO Y POLÍTICA DE SEPARACIÓN ÉTICA', margin, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);

  const summaryLines = [
    `Registros reales de telemetría auditados: ${report.summary.totalTelemetryRecords}`,
    `Tasa espectral promedio: ${
      report.summary.avgSpectralRateHz !== null
        ? `${report.summary.avgSpectralRateHz.toFixed(2)} Hz`
        : 'Sin lecturas'
    } | Coherencia neural promedio: ${
      report.summary.avgNeuralCoherencePct !== null
        ? `${report.summary.avgNeuralCoherencePct.toFixed(1)}%`
        : 'Sin lecturas'
    }`,
    `Normas regulatorias incluidas: ${report.summary.regulatoryFrameworksCount}`,
    `Esfera Personal/Emocional: ${report.domainSeparationPolicy.personalEmotionalScope}`,
    `Esfera Financiera/Patrimonial: ${report.domainSeparationPolicy.financialPatrimonialScope}`,
    `Regla de No-Contaminación: ${report.domainSeparationPolicy.nonContaminationRule}`,
  ];

  for (const line of summaryLines) {
    const wrapped = doc.splitTextToSize(line, contentWidth);
    ensureSpace(wrapped.length * 4 + 2);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 4 + 1.5;
  }

  y += 4;

  // Section 2: Regulatory Evidence
  ensureSpace(16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('2. EVIDENCIA REGULATORIA VERIFICADA', margin, y);
  y += 6;

  for (const item of report.regulatoryEvidence) {
    const title = `${item.normativeName} (${item.jurisdiction}) — ${item.authority}`;
    const scope = `Alcance: ${item.articlesOrScope}`;
    const relevance = `Impacto en la señal: ${item.signalRelevance}`;
    const control = `Control obligatorio: ${item.mandatoryControl}`;

    const wrappedScope = doc.splitTextToSize(scope, contentWidth - 4);
    const wrappedRel = doc.splitTextToSize(relevance, contentWidth - 4);
    const wrappedCtrl = doc.splitTextToSize(control, contentWidth - 4);

    const blockHeight =
      8 + (wrappedScope.length + wrappedRel.length + wrappedCtrl.length) * 3.8 + 4;
    ensureSpace(blockHeight);

    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y - 2, pageWidth - margin, y - 2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    const wrappedTitle = doc.splitTextToSize(title, contentWidth);
    doc.text(wrappedTitle, margin, y + 2);
    y += wrappedTitle.length * 4 + 2;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.text(wrappedScope, margin + 2, y);
    y += wrappedScope.length * 3.8 + 1;
    doc.text(wrappedRel, margin + 2, y);
    y += wrappedRel.length * 3.8 + 1;
    doc.text(wrappedCtrl, margin + 2, y);
    y += wrappedCtrl.length * 3.8 + 4;
  }

  y += 2;

  // Section 3: Complete Telemetry History
  ensureSpace(20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('3. HISTORIAL COMPLETO DE TELEMETRÍA REAL (FIRESTORE)', margin, y);
  y += 6;

  if (report.telemetryHistory.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      '0 registros reales encontrados (sin simulación sintética activa ni sesión autenticada con datos).',
      margin,
      y
    );
    y += 8;
  } else {
    const drawTelemetryHeader = () => {
      doc.setFillColor(241, 245, 249);
      doc.rect(margin, y - 3.5, contentWidth, 6, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(30, 41, 59);
      doc.text('Fecha y Hora', margin + 2, y);
      doc.text('ID Doc', margin + 44, y);
      doc.text('Temp. Iónica', margin + 78, y);
      doc.text('Psiónica', margin + 108, y);
      doc.text('Tasa Espectral', margin + 133, y);
      doc.text('Coherencia', margin + 163, y);
      y += 5;
    };

    drawTelemetryHeader();

    for (const row of report.telemetryHistory) {
      if (y + 6 > pageHeight - 16) {
        doc.addPage();
        y = 16;
        drawTelemetryHeader();
      }
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(51, 65, 85);
      doc.text(row.timestampDisplay.slice(0, 22), margin + 2, y);
      doc.text(row.id.slice(0, 14), margin + 44, y);
      doc.text(`${row.ionicTemp.toFixed(1)} MK`, margin + 78, y);
      doc.text(row.psionicDensity.toFixed(3), margin + 108, y);
      doc.text(`${row.spectralRate.toFixed(2)} Hz`, margin + 133, y);
      doc.text(`${row.neuralCoherence.toFixed(1)} %`, margin + 163, y);
      y += 4.8;
    }
    y += 4;
  }

  // Section 4: Edge Nodes & Financial Backing Summary
  ensureSpace(24);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('4. TOPOLOGÍA DE NODOS Y RESPALDO PATRIMONIAL SEPARADO', margin, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  for (const node of report.edgeTopology) {
    ensureSpace(6);
    doc.text(
      `• ${node.node} (${node.type}) — ${node.frequency} · ${node.throughput} · ${node.status}`,
      margin + 2,
      y
    );
    y += 4.5;
  }
  y += 2;
  for (const asset of report.financialBackingReference) {
    ensureSpace(6);
    doc.text(
      `• ${asset.asset}: ${asset.valuation} (${asset.changePct}) — ${asset.coverage} [${asset.status}]`,
      margin + 2,
      y
    );
    y += 4.5;
  }

  y += 4;
  ensureSpace(22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('5. REGULACIÓN DE MATERIAS PRIMAS Y VETAS HIDROTERMALES (PASO A PASO Y FUTURO)', margin, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  for (const step of report.hydrothermalRoadmap) {
    const line = `Paso ${step.stepNumber} (${step.horizonLabel}) — ${step.phaseTitle} | ${step.normativeBase}: ${step.objective}`;
    const wrapped = doc.splitTextToSize(line, contentWidth);
    ensureSpace(wrapped.length * 4 + 2);
    doc.text(wrapped, margin + 2, y);
    y += wrapped.length * 4 + 1.5;
  }

  y += 4;
  ensureSpace(28);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('6. CONSOLIDACIÓN LRI v3.0, PREVALIDACIÓN NI 43-101, DIAN Y BLOQUEANTES', margin, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  const consolidatedLines = [
    `LRI Global: ${report.consolidatedGovernance.lriOverview.globalScore}/100 (${report.consolidatedGovernance.lriOverview.globalBps} / ${report.consolidatedGovernance.lriOverview.requiredGateBps} bps) | Emisión RWA: ${report.consolidatedGovernance.lriOverview.rwaIssuanceStatus}`,
    `Prevalidación NI 43-101 (${report.consolidatedGovernance.ni43101Prevalidation.project}): ${report.consolidatedGovernance.ni43101Prevalidation.readinessPct}% — ${report.consolidatedGovernance.ni43101Prevalidation.technicalDisclaimer}`,
    `DIAN Colombia Software Propio: NIT ${report.consolidatedGovernance.dianFiscalStatus.nit} | ${report.consolidatedGovernance.dianFiscalStatus.approvalStatus} (correo oficial facturacionelectronica@dian.gov.co)`,
    `ANM AnnA Minería: Evento 1026153 · ID 108148 · Activo / pendiente de verificación (sin contraseñas almacenadas)`,
    `Revisión de estabilidad (28/12/2026): App local sin servidores WebSocket ni telemetría simulada; priorizar auditoría externa de AEGIS y /ws en ORÁCULOS.`,
    `Segregación 4 Bóvedas: 50% Familiar Inembargable ($11,497.27M) / 25% I+D / 15% Reserva Líquida USD / 10% Tanque Gas L2`,
  ];
  for (const line of consolidatedLines) {
    const wrapped = doc.splitTextToSize(line, contentWidth);
    ensureSpace(wrapped.length * 4 + 2);
    doc.text(wrapped, margin + 2, y);
    y += wrapped.length * 4 + 1.5;
  }

  for (const blk of report.consolidatedGovernance.criticalBlockers) {
    const blkLine = `[${blk.id} | ${blk.priority} | ${blk.auditedStatus}] ${blk.title} — ${blk.requirement}`;
    const wrapped = doc.splitTextToSize(blkLine, contentWidth - 2);
    ensureSpace(wrapped.length * 3.8 + 2);
    doc.text(wrapped, margin + 2, y);
    y += wrapped.length * 3.8 + 1;
  }

  y += 4;
  ensureSpace(22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('7. REGISTRO CRIPTOGRÁFICO SHA-256 Y TRAZABILIDAD DOCUMENTAL', margin, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  if (report.documentHashRecords.length === 0) {
    ensureSpace(8);
    doc.text(
      '0 documentos SHA-256 registrados en Firestore para esta sesión.',
      margin + 2,
      y
    );
    y += 6;
  } else {
    for (const rec of report.documentHashRecords) {
      const line = `${rec.fileName} [${rec.status} | ${rec.evidenceLevel}] ${rec.referenceCode || 'Sin radicado'} — SHA-256: ${rec.sha256}`;
      const wrapped = doc.splitTextToSize(line, contentWidth - 2);
      ensureSpace(wrapped.length * 3.8 + 2);
      doc.text(wrapped, margin + 2, y);
      y += wrapped.length * 3.8 + 1;
    }
  }

  y += 4;
  ensureSpace(18);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(180, 83, 9);
  doc.text('AVISO LEGAL DE USO PRIVADO (NO MÉDICO NI PSICOLÓGICO)', margin, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  const wrappedDisclaimer = doc.splitTextToSize(report.nonMedicalDisclaimer.summary, contentWidth);
  ensureSpace(wrappedDisclaimer.length * 4 + 2);
  doc.text(wrappedDisclaimer, margin, y);

  // Page numbers
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `LUMINA-X Aegis Nexus · Auditoría de Cumplimiento Ético · Página ${p} de ${totalPages}`,
      margin,
      pageHeight - 8
    );
  }

  const dateStamp = new Date().toISOString().slice(0, 10);
  doc.save(`lumina-auditoria-etica-${dateStamp}.pdf`);
}
