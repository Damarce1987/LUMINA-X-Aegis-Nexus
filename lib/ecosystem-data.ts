export interface SourceDocumentRecord {
  id: string;
  title: string;
  category: 'Gobernanza y LRI' | 'Minería NI 43-101' | 'Fiscal DIAN' | 'Seguridad y Blindaje' | 'Tokenómica y RWA' | 'Telemetría y Nodos';
  dateLabel: string;
  summary: string;
  filePath: string;
  fileType: 'PDF' | 'HTML';
}

export interface LriDomainRecord {
  domain: string;
  weightPct: number;
  score: number;
  contribution: number;
  diagnosis: string;
}

export interface SmartContractRecord {
  id: string;
  contract: string;
  owner: string;
  status: 'Testing' | 'Diseñado' | 'Idea';
  inRepo: boolean;
  audited: boolean;
  maturityPct: number;
  lines?: number;
  sha256?: string;
  controls?: string;
}

export interface ModuleTriageRow {
  category: string;
  count: number;
  objective: string;
}

export interface AudGovNormRecord {
  id: string;
  type: string;
  criterion: string;
  evidence: string;
  status: 'APROBADO' | 'RECLASIFICADO' | 'EN_PROGRESO';
}

export interface IiotBottleneckRecord {
  id: string;
  component: string;
  bottleneck: string;
  remediation: string;
  targetSla: string;
}

export interface PmoMilestoneRecord {
  id: string;
  deliverable: string;
  owner: string;
  targetDate: string;
  dependency: string;
  status: 'NO_INICIADO' | 'EN_PROGRESO' | 'COMPLETADO';
}

export interface JurisdictionStepRecord {
  step: string;
  jurisdictionOrContract: string;
  scope: string;
}

export interface Ni43101MetalRecord {
  metal: string;
  grade: string;
  recoveryPct: number;
  recoveredContent: string;
  spotUsd: string;
  valueUsd: number;
  valueFormatted: string;
}

export interface Ni43101AuditEvent {
  eventId: string;
  timestamp: string;
  actor: string;
  action: string;
  chainedHash: string;
}

export interface SovereignAssetRecord {
  id: string;
  symbol: string;
  name: string;
  category: 'token' | 'rwa' | 'fx';
  layer: string;
  referenceSpotUsd: number;
  collateralFloorUsd: number;
  backingLabel: string;
  standard: string;
  oracleState: string;
  description: string;
}

export interface VaultSpecRecord {
  id: string;
  name: string;
  percentage: number;
  baselineMillionsUsd: number;
  purpose: string;
  colorHex: string;
}

export interface SecurityArchitectureSpec {
  id: 'sentinel' | 'agora';
  title: string;
  subtitle: string;
  stack: { layer: string; detail: string }[];
  coreFeatures: string[];
  architectureSummary: string;
  roadmap: string[];
}

export interface CriticalBlockerItem {
  id: string;
  sourceDoc: string;
  domain: string;
  title: string;
  requirement: string;
  auditedStatus: 'BLOQUEANTE' | 'EN_PROGRESO' | 'PREVALIDADO';
  priority: 'CRITICA' | 'ALTA' | 'MEDIA';
}

export const USD_COP_REFERENCE_RATE = 3238.5937;

export const SOURCE_DOCUMENTS: SourceDocumentRecord[] = [
  {
    id: 'doc-lri-v3',
    title: 'LuminaOfSol · Lumina Readiness Index (LRI) & Auditoría v3.0',
    category: 'Gobernanza y LRI',
    dateLabel: '12/12/2026',
    summary:
      'Diagnóstico LRI 37.6/100 (RWA bloqueada <80%), registro SC-001..SC-010, triaje de 110 módulos, norma LUM-AUD-GOV-001, plan IIoT 180 días y PMO 90 días.',
    filePath: '/assets/aistudio/LuminaOfSol_LRI_Readiness_v3_NIT_1042422227_2026-12-13_3536925a.pdf',
    fileType: 'PDF',
  },
  {
    id: 'doc-ni43101',
    title: 'LuminaX Resource Auditor · Prevalidación NI 43-101 (LMX-MIN-2026-0001)',
    category: 'Minería NI 43-101',
    dateLabel: '01/12/2026',
    summary:
      'Prevalidación lote ALS-MDE-2026-86933-B04 (Au, Ag, Cu, Mo, REE, Li) bajo ANM-COL-45812-T con Readiness 94% y aviso de firma QP/CP.',
    filePath: '/assets/aistudio/LuminaX_NI43-101_LMX-MIN-2026-0001__1__85b99c37.pdf',
    fileType: 'PDF',
  },
  {
    id: 'doc-dian',
    title: 'DIAN Colombia — Homologación de Software Propio (UBL 2.1)',
    category: 'Fiscal DIAN',
    dateLabel: '10/12/2026',
    summary:
      'Autorización Software Propio NIT 1042422227, Matrícula 0440-332709, entorno Producción 100% y 1,420 documentos UBL 2.1 firmados con XAdES/SHA-256.',
    filePath: '/assets/aistudio/DIAN_Software_Propio_Credenciales_1796946848668_a8adfe37.pdf',
    fileType: 'PDF',
  },
  {
    id: 'doc-rwa-board',
    title: 'Lumina RWA Sovereign Engine — Tablero de Cotizaciones y Bóvedas',
    category: 'Tokenómica y RWA',
    dateLabel: '14/12/2026',
    summary:
      'Especificación de tokenómica modular de 4 capas, suelo NI 43-101 ($22,994.55M USD), defensa eBPF 0.42 ms y matriz determinística de 4 bóvedas.',
    filePath: '/assets/aistudio/Ticker_Board_RWA_Lumina_Sovereign_Engine_c4681b5e.html',
    fileType: 'HTML',
  },
  {
    id: 'doc-sentinel',
    title: 'Luminax Sentinel Core — Arquitectura de Inteligencia Adaptativa',
    category: 'Seguridad y Blindaje',
    dateLabel: '14/12/2026',
    summary:
      'Diseño Event-Driven en memoria volátil para Privacidad del Yo, Filtro de Frecuencia y análisis estratégico sin retención de intenciones.',
    filePath: '/assets/aistudio/Luminax_Sentinel_Core_recipe__4__18d6cbb5.pdf',
    fileType: 'PDF',
  },
  {
    id: 'doc-agora',
    title: 'Proyecto Ágora-Blindaje — Contención Pasiva y Zero-Trust',
    category: 'Seguridad y Blindaje',
    dateLabel: '14/12/2026',
    summary:
      'Arquitectura Espejo con Rust Actix-web, validación léxica LangSec, Tarpit 50x, Decoy Sink, FIDO2/WebAuthn y firmas Ed25519.',
    filePath: '/assets/aistudio/Proyecto__gora-Blindaje_recipe__7__e130ee31.pdf',
    fileType: 'PDF',
  },
  {
    id: 'doc-etherpulse',
    title: 'Lumina EtherPulse — Gestión de Frecuencias, Nodos y Respaldo',
    category: 'Telemetría y Nodos',
    dateLabel: '14/12/2026',
    summary:
      'Topología de 5 nodos Edge-Native (Soledad, Bogotá, Antioquia, ORBIT-LEO, Zúrich) y tabla base de materias primas sin deuda bancaria.',
    filePath: '/assets/aistudio/Lumina_EtherPulse_Reporte_1797296179372_e398bec3.pdf',
    fileType: 'PDF',
  },
];

export const LRI_OVERVIEW = {
  holder: 'Jhoana Cabana Herrera',
  nit: '1042422227-1',
  auditDate: '12/12/2026, 8:27:31 p. m.',
  globalScore: 37.6,
  globalBps: 3760,
  requiredGateBps: 8000,
  requiredGatePct: 80,
  classification: 'Experimental',
  rwaIssuanceStatus: 'BLOQUEADA (<80%)',
  observabilityPct: 78,
  pmoProgressPct: 0,
  pmoCompleted: 0,
  pmoTotal: 10,
  pmoBudgetBaseUsd: 45000,
  pmoBudgetContingencyUsd: 9000,
  pmoBudgetTotalUsd: 54000,
};

export const LRI_DOMAINS: LriDomainRecord[] = [
  {
    domain: 'Legal',
    weightPct: 20,
    score: 52.6,
    contribution: 10.52,
    diagnosis: '5 activos en /legal_assets/ + NIT 1042422227-1; faltan escrituras custodia y KYC/AML.',
  },
  {
    domain: 'Custodia',
    weightPct: 15,
    score: 11.6,
    contribution: 1.74,
    diagnosis: 'Georreferenciación PostGIS lista; falta contrato de bóveda física, póliza y ensayo ALS por lote.',
  },
  {
    domain: 'Oracle',
    weightPct: 15,
    score: 84.3,
    contribution: 12.64,
    diagnosis: '4 fuentes backend reales activas (USGS, STAC, RPC EVM/Solana, Spot+TRM SHA-256).',
  },
  {
    domain: 'Smart Contracts',
    weightPct: 25,
    score: 17.8,
    contribution: 4.45,
    diagnosis: '0/10 contratos auditados · 3 archivos .sol en disco (cuello de botella principal).',
  },
  {
    domain: 'Seguridad',
    weightPct: 10,
    score: 42.5,
    contribution: 4.25,
    diagnosis: 'Sentinel, Kill-Switch y reglas antifraude Gas Tank activos; falta pentesting externo y HSM/Cold Storage.',
  },
  {
    domain: 'Compliance',
    weightPct: 10,
    score: 19.0,
    contribution: 1.9,
    diagnosis: 'CAPA v3.0 y trazabilidad DIAN activos; pendiente screening KYC/AML automatizado para terceros.',
  },
  {
    domain: 'Auditoría',
    weightPct: 5,
    score: 41.3,
    contribution: 2.06,
    diagnosis: 'Auditoría interna de código en vivo activa; pendiente firma auditora externa de contratos y reservas.',
  },
];

export const SMART_CONTRACTS_REGISTRY: SmartContractRecord[] = [
  {
    id: 'SC-001',
    contract: 'LuminaGovernanceCore.sol',
    owner: 'CTO',
    status: 'Testing',
    inRepo: true,
    audited: false,
    maturityPct: 60,
    lines: 125,
    sha256: 'sha256:66cad21fbda155430...',
    controls: 'GOVERNOR_ROLE, GUARDIAN_ROLE, AUDITOR_ROLE, emergencyStop(), ReentrancyGuard (3630 bps iniciales)',
  },
  {
    id: 'SC-002',
    contract: 'LuminaOracleHub.sol',
    owner: 'ORA',
    status: 'Testing',
    inRepo: true,
    audited: false,
    maturityPct: 60,
    lines: 122,
    sha256: 'sha256:cd1fd972f20aec130...',
    controls: 'ORACLE_RELAYER_ROLE, Época monotónica anti-replay, Rechazo merkleRoot 0x0, Pausable',
  },
  {
    id: 'SC-003',
    contract: 'LuminaReserveRegistry.sol',
    owner: 'FIN',
    status: 'Testing',
    inRepo: true,
    audited: false,
    maturityPct: 60,
    lines: 98,
    sha256: 'sha256:26e89f2a4a76c6599...',
    controls: 'Consulta obligatoria IGovernanceGate, Bloqueo estricto LRI < 80%, Verificación BatchCommitted',
  },
  { id: 'SC-004', contract: 'LuminaGoldRWA', owner: 'CTO', status: 'Idea', inRepo: false, audited: false, maturityPct: 0 },
  { id: 'SC-005', contract: 'LuminaMineralRWA', owner: 'CTO', status: 'Idea', inRepo: false, audited: false, maturityPct: 0 },
  { id: 'SC-006', contract: 'LuminaBridgeVault', owner: 'SEC', status: 'Diseñado', inRepo: false, audited: false, maturityPct: 20 },
  { id: 'SC-007', contract: 'LuminaComplianceEngine', owner: 'COMP', status: 'Idea', inRepo: false, audited: false, maturityPct: 0 },
  { id: 'SC-008', contract: 'LuminaCustodyRegistry', owner: 'CUST', status: 'Idea', inRepo: false, audited: false, maturityPct: 0 },
  { id: 'SC-009', contract: 'LuminaAuditRegistry', owner: 'AUD', status: 'Idea', inRepo: false, audited: false, maturityPct: 0 },
  { id: 'SC-010', contract: 'LuminaTreasury', owner: 'FIN', status: 'Idea', inRepo: false, audited: false, maturityPct: 0 },
];

export const EDGE_BRIDGE_DEPLOY_STEPS = [
  {
    step: 'Paso 1',
    phase: 'Estabilización Off-Chain',
    scope: 'Validar filtrado EWMA + MAD (BN-04 < 25 ms), particionado Multi-Raft (BN-02 < 120 ms) y bus Kafka/NATS (BN-05 < 80 ms) con cero pérdida bajo ráfagas simuladas.',
  },
  {
    step: 'Paso 2',
    phase: 'Despliegue del Núcleo Contractual',
    scope: 'Compilar y desplegar LuminaGovernanceCore.sol (3630 bps iniciales) y LuminaOracleHub.sol asignando permisos exclusivos al ORACLE_RELAYER_ROLE.',
  },
  {
    step: 'Paso 3',
    phase: 'Integración de Lotes Merkle',
    scope: 'Conectar la salida de Lumina-Edge-Bridge hacia commitMerkleBatch verificando evento BatchCommitted y purga inmediata RAM a 0 bytes.',
  },
  {
    step: 'Paso 4',
    phase: 'Triage de Módulos y Auditoría Externa',
    scope: 'Consolidar los 110 módulos alrededor del núcleo verificado, completar Threat Model y habilitar LuminaReserveRegistry.sol solo tras superar LRI >= 80% (8000 bps).',
  },
];

export const MODULE_TRIAGE_SUMMARY: ModuleTriageRow[] = [
  { category: 'Total Módulos Existentes en Navegación', count: 110, objective: 'No crear más módulos hasta terminar triaje' },
  { category: 'Core Activos Confirmados', count: 21, objective: 'Núcleo verificable con APIs / cumplimiento' },
  { category: 'Marcados para Consolidar', count: 66, objective: 'Fusionar duplicados en módulos principales' },
  { category: 'Prototipos Internos', count: 22, objective: 'Ocultar de vista pública / laboratorio' },
  { category: 'Bloqueados por Smart Contracts (.sol)', count: 1, objective: 'Esperan LuminaGovernanceCore.sol auditado' },
  { category: 'Pendientes de Revisión', count: 0, objective: 'Meta: llevar pendientes a 0' },
];

export const AUD_GOV_NORMS: AudGovNormRecord[] = [
  {
    id: 'AUD-001',
    type: 'Tipo A',
    criterion: 'Protegido por Nivel L4 (Secreto Industrial Inalienable). No es un defecto técnico.',
    evidence: 'Certificado Secreto Comercial + Hash SHA-256 de sellado + Atestación ZKP.',
    status: 'RECLASIFICADO',
  },
  {
    id: 'AUD-002',
    type: 'Tipo B',
    criterion: 'Propiedad intelectual estratégica L3 bajo NIT 1042422227-1.',
    evidence: 'Trazabilidad NI 43-101 / CERT-ALS de salida y hashes reproducibles.',
    status: 'RECLASIFICADO',
  },
  {
    id: 'AUD-003',
    type: 'Tipo C',
    criterion: 'LuminaOfSol es 100% nativa y construida con stack estándar abierto (Node, React, PG, ClickHouse, EVM/Solana).',
    evidence: 'Inventario de dependencias verificables en package.json y compilación limpia.',
    status: 'APROBADO',
  },
  {
    id: 'AUD-004',
    type: 'Tipo D',
    criterion: 'Principio Zero-Trust y custodia unipersonal ("solo yo entro local").',
    evidence: 'Logs de acceso local, políticas RBAC y registro de eventos en PostgreSQL.',
    status: 'RECLASIFICADO',
  },
  {
    id: 'AUD-005',
    type: 'Tipo E',
    criterion: 'Integración híbrida cuántica-estándar en fase I+D segregada de emisión RWA.',
    evidence: 'Segregación estricta en Bóveda I+D + bloqueo LRI < 80% para RWA.',
    status: 'RECLASIFICADO',
  },
  {
    id: 'AUD-006',
    type: 'Tipo F',
    criterion: 'Clasificación por nivel L0-L4 para auditar trazabilidad sin exponer secreto.',
    evidence: 'Registro unificado LAB-01..LAB-09 con hash SHA-256 y responsable.',
    status: 'EN_PROGRESO',
  },
  {
    id: 'AUD-007',
    type: 'Tipo G',
    criterion: 'Hallazgo técnico real (SÍ auditable) — mantenido como R-03 y bloqueante de producción.',
    evidence: 'CAPA-001 / CAPA-002 y Gate de 29 puntos manteniendo RWA bloqueado.',
    status: 'EN_PROGRESO',
  },
  {
    id: 'AUD-008',
    type: 'Tipo H',
    criterion: 'Riesgo organizacional real gestionado mediante ACT-KP-001 (KP-01..KP-07).',
    evidence: 'Matriz Persona Clave con escala 0-4, runbooks y controles de continuidad.',
    status: 'EN_PROGRESO',
  },
];

export const IIOT_BOTTLENECKS: IiotBottleneckRecord[] = [
  {
    id: 'BN-01',
    component: 'Firmas Umbral (TSS)',
    bottleneck: 'Quórum rígido 3 de 5 dependiente de subconjunto fijo seleccionado por VRF.',
    remediation: 'Migrar a comité VRF=8 con FROST-TSS adaptativo (5 de 8 / 4 de 8 en contingencia).',
    targetSla: '< 180 ms',
  },
  {
    id: 'BN-02',
    component: 'Consenso Clúster Raft',
    bottleneck: 'Líder único serializando toda la ingesta IIoT de alta frecuencia.',
    remediation: 'Multi-Raft particionado por tipo de sensor/mineral con pre-vote y pipelining.',
    targetSla: '< 120 ms',
  },
  {
    id: 'BN-03',
    component: 'Selección VRF',
    bottleneck: 'Recálculo de entropía VRF síncrono en ruta crítica por cada lote.',
    remediation: 'Rotación por épocas (epoch-cached VRF) con verificación asíncrona en borde.',
    targetSla: '< 45 ms',
  },
  {
    id: 'BN-04',
    component: 'Filtro Ventana Deslizante',
    bottleneck: 'Tamaño de ventana fijo sin ajuste ante ráfagas sísmicas o ruido EM.',
    remediation: 'Ventana deslizante adaptativa basada en EWMA y desviación estándar robusta (MAD).',
    targetSla: '< 25 ms',
  },
  {
    id: 'BN-05',
    component: 'Agregación Oracle -> ClickHouse/PG',
    bottleneck: 'Escrituras síncronas bloqueantes entre ClickHouse (series) y PostgreSQL (ACID).',
    remediation: 'Bus de eventos desacoplado Kafka/NATS con batch inserts y circuit breaker.',
    targetSla: '< 80 ms',
  },
  {
    id: 'BN-06',
    component: 'Liquidación On-Chain',
    bottleneck: 'Envío de transacciones individuales L1 sin batching ni control de gas dinámico.',
    remediation: 'Agregación Merkle por lote + Gas Tank v2.1 con reserva dinámica OP Stack.',
    targetSla: '< 2,000 ms (L2)',
  },
];

export const PMO_MILESTONES: PmoMilestoneRecord[] = [
  { id: 'H-01', deliverable: 'Contratos Inventariados (SC-INVENTORY-001)', owner: 'BA', targetDate: '2027-01-15', dependency: 'Ninguna', status: 'NO_INICIADO' },
  { id: 'H-02', deliverable: 'Contratos Documentados (Estándar OpenZeppelin)', owner: 'BA', targetDate: '2027-01-31', dependency: 'H-01', status: 'NO_INICIADO' },
  { id: 'H-03', deliverable: 'Threat Model Completo (THREAT-MODEL-LUMINA)', owner: 'SEC', targetDate: '2027-01-22', dependency: 'H-02', status: 'NO_INICIADO' },
  { id: 'H-04', deliverable: 'Smart Contract Ready (Hito Crítico)', owner: 'BA', targetDate: '2027-01-31', dependency: 'H-03 + Testing', status: 'NO_INICIADO' },
  { id: 'H-05', deliverable: 'Comparativo Jurisdicciones (ADGM / Singapur / Wyoming)', owner: 'LEG', targetDate: '2027-02-21', dependency: 'H-04', status: 'NO_INICIADO' },
  { id: 'H-06', deliverable: 'Jurisdicción Seleccionada (LUMINA-GOVERNANCE-PACK)', owner: 'JC', targetDate: '2027-02-28', dependency: 'H-05', status: 'NO_INICIADO' },
  { id: 'H-07', deliverable: 'Auditoría Blockchain Externa', owner: 'EXT', targetDate: '2027-02-28', dependency: 'H-06', status: 'NO_INICIADO' },
  { id: 'H-08', deliverable: 'Cadena de Custodia Minerales', owner: 'MIN', targetDate: '2027-03-10', dependency: 'H-07', status: 'NO_INICIADO' },
  { id: 'H-09', deliverable: 'Oracle RWA Ready', owner: 'BA', targetDate: '2027-03-20', dependency: 'H-08', status: 'NO_INICIADO' },
  { id: 'H-10', deliverable: 'RWA Readiness Pack Emitido', owner: 'SA', targetDate: '2027-03-31', dependency: 'H-09', status: 'NO_INICIADO' },
];

export const JURISDICTION_PATH: JurisdictionStepRecord[] = [
  { step: '1. Lumina Foundation', jurisdictionOrContract: 'ADGM (Abu Dhabi Global Market)', scope: 'Fundación DLT, Oracle, Gobernanza DAO e IP / Secreto Industrial' },
  { step: '2. Lumina RWA', jurisdictionOrContract: 'Singapur (MAS Project Guardian)', scope: 'Tokenización institucional de minerales, custodia física y liquidación global' },
  { step: '3. Participación Comunitaria', jurisdictionOrContract: 'Wyoming (DAO LLC / DUNA)', scope: 'Votación on-chain y participación descentralizada vinculada a contratos' },
  { step: 'Contrato Base', jurisdictionOrContract: 'LuminaOracleRegistry.sol', scope: 'AccessControl, Pausable, ReentrancyGuard, Event Logging, Emergency Stop' },
  { step: 'Contrato Base', jurisdictionOrContract: 'LuminaReputationEngine.sol', scope: 'AccessControl, Pausable, ReentrancyGuard, Anti-Sybil Staking Bounds' },
  { step: 'Contrato Base', jurisdictionOrContract: 'LuminaAutomatedDisbursement.sol', scope: 'AccessControl, Pausable, ReentrancyGuard, Pull-Payment & Rate-Limiter' },
];

export const NI43101_PREVALIDATION = {
  project: 'LuminaX Minerales (LMX-MIN-2026-0001)',
  jurisdiction: 'Colombia (ANM-COL-45812-T)',
  labCertificate: 'ALS CERT-ALS-2026-86933',
  batchId: 'ALS-MDE-2026-86933-B04',
  method: 'ICP-MS (ME-MS61) + Fire Assay Au-AA23',
  sha256: '4eb22634673ab62c7484fb36c205ffca7f6ede399b0b50a1c43f95f6f9b2bc3e',
  prevalidationSignature: 'LMX-PREVAL-CCD2381F792782D3CD6F2CB5',
  readinessPct: 94,
  technicalDisclaimer:
    'AVISO TÉCNICO: Documento generado para prevalidación, trazabilidad y control documental. No sustituye la firma legal de una Persona Cualificada (QP/CP).',
  metals: [
    { metal: 'Gold (Au)', grade: '0.42 g/t', recoveryPct: 91, recoveredContent: '19,292 oz rec.', spotUsd: '$2,684.50 / oz', valueUsd: 51789868.17, valueFormatted: '$51,789,868.17' },
    { metal: 'Silver (Ag)', grade: '18.5 g/t', recoveryPct: 86, recoveredContent: '803,084 oz rec.', spotUsd: '$31.85 / oz', valueUsd: 25578220.73, valueFormatted: '$25,578,220.73' },
    { metal: 'Copper (Cu)', grade: '0.68 %', recoveryPct: 89, recoveredContent: '9,501.6 t rec.', spotUsd: '$9,415.00 / t', valueUsd: 89457940.6, valueFormatted: '$89,457,940.60' },
    { metal: 'Molybdenum (Mo)', grade: '0.012 %', recoveryPct: 82, recoveredContent: '154.5 t rec.', spotUsd: '$48,500.00 / t', valueUsd: 7492668.0, valueFormatted: '$7,492,668.00' },
    { metal: 'REE (REE)', grade: '1250 ppm', recoveryPct: 76, recoveredContent: '1,491.5 t rec.', spotUsd: '$62,400.00 / t', valueUsd: 93069600.0, valueFormatted: '$93,069,600.00' },
    { metal: 'Lithium (Li)', grade: '0.14 %', recoveryPct: 84, recoveredContent: '1,846.3 t rec.', spotUsd: '$10,850.00 / t', valueUsd: 20032572.0, valueFormatted: '$20,032,572.00' },
  ] as Ni43101MetalRecord[],
  auditEvents: [
    { eventId: 'AUD-002', timestamp: '2026-12-01T22:31:18', actor: 'CERT-AUDITOR', action: 'VERIFY_LAB_CERTIFICATE', chainedHash: 'a63e7254fb57ab659637...' },
    { eventId: 'AUD-001', timestamp: '2026-12-01T22:11:38', actor: 'QP-SYSTEM', action: 'INIT_AUDITABLE_SCHEMA', chainedHash: 'b3886ac0a7a602ad3d9f...' },
  ] as Ni43101AuditEvent[],
};

export const DIAN_CREDENTIALS = {
  emitterName: 'CABANA HERRERA JHOANA PAOLA',
  nit: '1042422227',
  nitWithDv: '1042422227-1',
  mercantileRegistration: '0440-332709',
  softwareId: '955c659e-1a5e-4795-8232-e3d958f293c8',
  approvalStatus: 'REGISTRADO — PENDIENTE SURTIR PRUEBAS DE HABILITACIÓN',
  officialEmailSender: 'facturacionelectronica@dian.gov.co',
  connectionEnv: 'PRUEBAS DE HABILITACIÓN PENDIENTES (NO EN PRODUCCIÓN)',
  testSetId: 'Pendiente verificar TestSetId completo de Facturación (36 car.)',
  certificateDate: 'Correo oficial DIAN · Dic 2026 (PDF previo: 10/12/2026)',
  pdfDiscrepancyNote:
    'El PDF anterior del 10/12/2026 indicaba "PRODUCCIÓN DIAN 100%" y listaba un hash vacío (SHA-256 de ""). Prevalece el correo oficial real: Software Propio registrado, pendiente de surtir el set de pruebas para pasar a Habilitado.',
  ublStats: {
    documentsProcessed: 0,
    lastCufe: 'Pendiente de emisión real verificada tras habilitación',
    signatureProtocol: 'XML Advanced Electronic Signatures (XAdES-EPES) / SHA-256 (.p12/.pfx acreditado)',
    connectionHealth: 'PENDIENTE VERIFICACIÓN EXTERNA',
    legalBase: 'Normas técnicas DIAN y Decisión 486 CAN',
  },
};

export const ANM_REGISTRATION_STATUS = {
  entity: 'Agencia Nacional de Minería (ANM) — AnnA Minería',
  sender: 'Anna_mineria@anm.gov.co',
  eventId: '1026153',
  clientId: '108148',
  accountName: 'Jhoana PAOLA CABANA HERRERA',
  registeredAt: '19/12/2026 19:54:11',
  status: 'Activo / pendiente de verificación',
  securityNote:
    'Sin credenciales ni contraseñas almacenadas en esta aplicación. Activa la cuenta y reemplaza la clave temporal directamente en el portal oficial anm.gov.co.',
};

export const VAULT_ALLOCATION_SPEC: VaultSpecRecord[] = [
  {
    id: 'vault-familiar',
    name: 'Bóveda Familiar · Inembargable',
    percentage: 50,
    baselineMillionsUsd: 11497.27,
    purpose: 'Blindaje patrimonial directo a favor de Jhoana Paola Cabana Herrera (NIT 1042422227-1). Cero exposición operativa.',
    colorHex: '#10b981',
  },
  {
    id: 'vault-rd',
    name: 'Bóveda de I+D e Infraestructura',
    percentage: 25,
    baselineMillionsUsd: 5748.64,
    purpose: 'Nodos bare-metal LXC (-75% OpEx), microservicios Rust/Go/Next.js, oráculos BFT y reinversión.',
    colorHex: '#00f0ff',
  },
  {
    id: 'vault-liquid',
    name: 'Bóveda de Reserva Líquida',
    percentage: 15,
    baselineMillionsUsd: 3449.18,
    purpose: 'Colchón táctico 100% en USD para absorber inviernos de mercado de 12 a 24 meses sin comprometer el capital principal.',
    colorHex: '#f59e0b',
  },
  {
    id: 'vault-gas',
    name: 'Bóveda Tanque de Gas L2',
    percentage: 10,
    baselineMillionsUsd: 2299.46,
    purpose: 'Reserva exclusiva para subsidiar comisiones de red Solana/L2 y sostener el escudo Anti-MEV (0.00% Arrastre Neto).',
    colorHex: '#f43f5e',
  },
];

export const SOVEREIGN_ASSETS: SovereignAssetRecord[] = [
  {
    id: 'LUMINA',
    symbol: '$LUMINA',
    name: 'Lumina Soberano',
    category: 'token',
    layer: 'Capa 2 · Tokenómica Principal',
    referenceSpotUsd: 14.82,
    collateralFloorUsd: 12.4,
    backingLabel: '$22,994.55M Suelo RWA',
    standard: 'Espejo SPOT · MiCA / VeriTrust',
    oracleState: 'SELLADO (Gate RWA <80%)',
    description: 'Token de gobernanza y liquidación del ecosistema Lumina, sujeto al desbloqueo de LRI >= 80%.',
  },
  {
    id: 'LUMX',
    symbol: 'LUMX',
    name: 'LuminaX Malla & Gas',
    category: 'token',
    layer: 'Capa 2 · Liquidación Mesh',
    referenceSpotUsd: 3.46,
    collateralFloorUsd: 2.95,
    backingLabel: '$4,850.00M Liquidez Nexus',
    standard: 'Rust Tokio · zk-STARK',
    oracleState: 'DISENO / TESTING',
    description: 'Token de intercambio y liquidación USD ↔ SOL y gas en la red LuminaX.',
  },
  {
    id: 'ORAX',
    symbol: 'ORAX',
    name: 'Lumina Oraculus BFT',
    category: 'token',
    layer: 'Capa 2 · Oráculos RWA',
    referenceSpotUsd: 1.92,
    collateralFloorUsd: 1.65,
    backingLabel: '$1,920.00M Staking BFT',
    standard: 'BFT · Feeds NI 43-101',
    oracleState: 'ACTIVO 64Hz',
    description: 'Token de gobernanza para nodos oráculo BFT de pruebas de reserva.',
  },
  {
    id: 'SYNX',
    symbol: 'SYNX',
    name: 'Síntesis Cuántica Core',
    category: 'token',
    layer: 'Capa 2 · Motor Cognitivo',
    referenceSpotUsd: 5.14,
    collateralFloorUsd: 4.2,
    backingLabel: '$3,100.00M Quantum SPV',
    standard: 'LuminaX Core V3.0 · Bóveda I+D',
    oracleState: 'SEGREGADO I+D',
    description: 'Capa I+D segregada explícitamente de la emisión RWA conforme a AUD-005.',
  },
  {
    id: 'BIOX',
    symbol: 'BIOX',
    name: 'Bio-Interfaz Genómica',
    category: 'token',
    layer: 'Capa 2 · BioLLM-Hybrid',
    referenceSpotUsd: 1.28,
    collateralFloorUsd: 1.05,
    backingLabel: '$940.00M Telemetría Bio',
    standard: 'AES-GCM · Zero-State',
    oracleState: 'EFÍMERO (USO PRIVADO)',
    description: 'Telemetría biométrica no invasiva bajo política estricta de Privacidad del Yo y no comercialización.',
  },
  {
    id: 'XAU',
    symbol: 'XAU-NI43101',
    name: 'Oro Mesotermal RWA',
    category: 'rwa',
    layer: 'Capa 1 · Colateral Físico',
    referenceSpotUsd: 2685.5,
    collateralFloorUsd: 2685.5,
    backingLabel: '$13,201.13M USD (4.91M Oz)',
    standard: 'NI 43-101 / LBMA @ 5.4 g/t',
    oracleState: 'PREVALIDADO',
    description: 'Reservas de oro mesotermal con cobertura forward bloqueada de referencia.',
  },
  {
    id: 'XAG',
    symbol: 'XAG-NI43101',
    name: 'Plata Epitermal RWA',
    category: 'rwa',
    layer: 'Capa 1 · Colateral Físico',
    referenceSpotUsd: 29.85,
    collateralFloorUsd: 28.9,
    backingLabel: '$9,793.42M USD (328.08M Oz)',
    standard: 'NI 43-101 @ 380.5 g/t',
    oracleState: 'PREVALIDADO',
    description: 'Reservas de plata epitermal desacopladas metalúrgicamente del oro.',
  },
  {
    id: 'LITH',
    symbol: '$LUM-LITH',
    name: 'Litio Estratégico RWA',
    category: 'rwa',
    layer: 'Capa 1 · Colateral Físico',
    referenceSpotUsd: 11.4,
    collateralFloorUsd: 10.25,
    backingLabel: '$2,450.00M Geo-Auditado',
    standard: 'NI 43-101 · PostGIS',
    oracleState: 'POSTGIS SYNC',
    description: 'Yacimientos de litio vinculados a modelado geoespacial PostGIS y prevalidación ALS.',
  },
  {
    id: 'CU99',
    symbol: '$LUM-CU99',
    name: 'Cobre Grado A RWA',
    category: 'rwa',
    layer: 'Capa 1 · Colateral Industrial',
    referenceSpotUsd: 4.38,
    collateralFloorUsd: 4.02,
    backingLabel: '$1,840.00M Ref. Grado A',
    standard: 'NI 43-101 · Grado A',
    oracleState: 'PREVALIDADO',
    description: 'Cobre Grado A vinculado a infraestructura productiva y reservas mineras.',
  },
  {
    id: 'USDCOP',
    symbol: 'USD / COP',
    name: 'Par Cambiario Referencia',
    category: 'fx',
    layer: 'Capa 3 · Puente Fiat-Cripto',
    referenceSpotUsd: 3238.59,
    collateralFloorUsd: 3210.0,
    backingLabel: 'Cobertura Reserva USD',
    standard: 'Lumina Bridge · USD ↔ SOL',
    oracleState: 'REFERENCIA BASE',
    description: 'Par cambiario USD/COP utilizado para conversión contable de las 4 bóvedas.',
  },
];

export const PERIMETER_RINGS = [
  {
    ring: 'Anillo 1 · Kernel Interceptor (Cilium eBPF / Aya Rust)',
    metric: '0.42 ms · Fast-Drop',
    description: 'Interceptación a nivel de socket y descarte inmediato en tarjeta de red frente a escaneos predatorios y arbitraje malicioso.',
  },
  {
    ring: 'Anillo 2 · Sumidero Pasivo (Decoy Mirror Sink / Tarpit 50x)',
    metric: 'Desvío Asimétrico Activo',
    description: 'Aísla ráfagas de bots e intentos de inyección en bucles profundos sin generar fricción ni exponer endpoints productivos.',
  },
  {
    ring: 'Anillo 3 · Cómputo Volátil Zero-State (gVisor runsc + RAM)',
    metric: '0 Bytes en Disco · ZeroizeOnDrop',
    description: 'Confinamiento estricto de syscalls (bloqueo de ptrace), purga térmica de memoria RAM y consistencia ACID SERIALIZABLE.',
  },
];

export const AGENT_CONSENSUS = [
  { agent: 'ReguSentinel_Agent', role: 'Verificación zk-STARK / DIAN / MiCA y control de cumplimiento', status: 'ACTIVO' },
  { agent: 'QuantEngine_Agent', role: 'Control de banda RSI (50-55) y evaluación cuantitativa sin arrastre', status: '0.00% SLIPPAGE' },
  { agent: 'WealthManager_Agent', role: 'Regla inalterable 50% Bóveda Familiar inembargable', status: 'SELLADO ACID' },
  { agent: 'NexusExecutor_Agent', role: 'Orquestación atómica de liquidación y protección L2', status: 'L2 PROTECTED' },
];

export const SECURITY_ARCHITECTURES: SecurityArchitectureSpec[] = [
  {
    id: 'sentinel',
    title: 'Luminax Sentinel Core',
    subtitle: 'Arquitectura de Inteligencia Adaptativa para la toma de decisiones estratégicas bajo soberanía de datos',
    stack: [
      { layer: 'Frontend', detail: 'Next.js 14 con Tailwind CSS y Framer Motion' },
      { layer: 'Backend', detail: 'Node.js con NestJS y arquitectura orientada a microservicios' },
      { layer: 'Database', detail: 'Vector Database (Pinecone) + PostgreSQL para datos relacionales' },
      { layer: 'Auth', detail: 'Auth0 con soporte biométrico y tokens de sesión de corta duración' },
      { layer: 'Deployment', detail: 'Kubernetes en AWS multiregión y CI/CD con GitHub Actions' },
    ],
    coreFeatures: [
      'Monitoreo en tiempo real de políticas de IA y cambios infraestructurales',
      'Filtro de Frecuencia para control soberano de flujos de información',
      'Análisis predictivo de impacto financiero y modelos de negocio',
      'Privacidad Ética Mirroring: procesamiento sin persistencia de intenciones',
      'Tablero de control 24/7 para marcas unipersonales',
    ],
    architectureSummary:
      'Arquitectura basada en agentes con orquestación Event-Driven que opera en memoria volátil para asegurar la Privacidad del Yo.',
    roadmap: [
      '1. Despliegue de la capa de ingesta de datos con protocolos de anonimización en tiempo real',
      '2. Configuración del motor NLP para el análisis de políticas y mercado',
      '3. Integración de la capa de seguridad con encriptación de extremo a extremo',
      '4. Implementación del panel de control de usuario con Filtro de Frecuencia',
      '5. Validación de resiliencia ante escenarios de alta demanda y auditoría de privacidad',
    ],
  },
  {
    id: 'agora',
    title: 'Proyecto Ágora-Blindaje',
    subtitle: 'Arquitectura forense de contención pasiva y soberanía digital Zero-Trust',
    stack: [
      { layer: 'Frontend', detail: 'React con validación LangSec estricta' },
      { layer: 'Backend', detail: 'Rust (Actix-web) para procesamiento asíncrono de alto rendimiento' },
      { layer: 'Database', detail: 'Redis en memoria con volcado volátil (Zero-Persistence policy)' },
      { layer: 'Auth', detail: 'FIDO2 / WebAuthn con hardware security keys' },
      { layer: 'Deployment', detail: 'Kubernetes vCluster con aislamiento de red por namespaces' },
    ],
    coreFeatures: [
      'Deflexión Tarpit 50x para agotamiento de recursos del atacante',
      'Filtro léxico LangSec para saneamiento preventivo de entradas',
      'Nodos de señuelo (Decoy Sink) para desvío de tráfico malicioso',
      'Soberanía de identidad basada en firmas criptográficas Ed25519',
      'Auditoría silenciosa en Prometheus con alertas de baja frecuencia',
    ],
    architectureSummary:
      'Arquitectura de Espejo (Mirror Architecture) basada en el principio de mínima exposición, manteniendo el plano de control real fuera de alcance mediante segmentación lógica estricta.',
    roadmap: [
      '1. Despliegue del middleware de ingesta con sanitización léxica LangSec',
      '2. Implementación del balanceador de carga con enrutamiento a Tarpit 50x',
      '3. Configuración del vCluster para señuelos operativos de alta fidelidad',
      '4. Integración del módulo de atestación hardware FIDO2 para gestión de identidades',
      '5. Activación de la telemetría inmutable en Prometheus para monitoreo forense silencioso',
    ],
  },
];

export const CRITICAL_BLOCKERS_CHECKLIST: CriticalBlockerItem[] = [
  {
    id: 'BLK-01',
    sourceDoc: 'LRI Auditoría v3.0',
    domain: 'Smart Contracts (25%)',
    title: 'Auditar contratos base y elevar cobertura del 0/10 al 100% del núcleo',
    requirement: 'Completar Threat Model (H-03), pruebas y auditoría externa de LuminaGovernanceCore.sol, LuminaOracleHub.sol y LuminaReserveRegistry.sol para destrabar el gate LRI >= 80%.',
    auditedStatus: 'BLOQUEANTE',
    priority: 'CRITICA',
  },
  {
    id: 'BLK-02',
    sourceDoc: 'LRI v3.0 · AUD-007',
    domain: 'Compliance / R-03',
    title: 'Cerrar CAPA-001 / CAPA-002 y Gate de 29 puntos',
    requirement: 'Mantener emisión RWA bloqueada por código hasta cerrar hallazgo técnico R-03 y superar LRI >= 8000 bps.',
    auditedStatus: 'BLOQUEANTE',
    priority: 'CRITICA',
  },
  {
    id: 'BLK-03',
    sourceDoc: 'LRI v3.0 · Custodia (15%)',
    domain: 'Custodia Física',
    title: 'Contrato de bóveda física, póliza de seguro y ensayo ALS por lote',
    requirement: 'Complementar la georreferenciación PostGIS con escritura de custodia física, póliza vigente y trazabilidad lote a lote.',
    auditedStatus: 'BLOQUEANTE',
    priority: 'CRITICA',
  },
  {
    id: 'BLK-04',
    sourceDoc: 'Prevalidación NI 43-101',
    domain: 'Minería / ANM',
    title: 'Obtener firma legal de Persona Cualificada (QP / CP)',
    requirement: 'El reporte ALS-MDE-2026-86933-B04 tiene Readiness 94% de prevalidación; requiere firma formal de QP/CP independiente para validez regulatoria y de mercado.',
    auditedStatus: 'PREVALIDADO',
    priority: 'CRITICA',
  },
  {
    id: 'BLK-05',
    sourceDoc: 'LRI v3.0 · Compliance (10%)',
    domain: 'Legal & KYC/AML',
    title: 'Implementar screening KYC/AML automatizado y escrituras de custodia',
    requirement: 'Añadir verificación KYC/AML para terceros y completar escrituras legales vinculadas al NIT 1042422227-1.',
    auditedStatus: 'EN_PROGRESO',
    priority: 'ALTA',
  },
  {
    id: 'BLK-06',
    sourceDoc: 'LRI v3.0 · Seguridad (10%)',
    domain: 'Seguridad e Infraestructura',
    title: 'Ejecutar pentesting externo, HSM/Cold Storage y FIDO2',
    requirement: 'Validar contención Ágora-Blindaje (LangSec/Tarpit 50x), custodia hardware HSM/FIDO2 y pruebas de penetración independientes.',
    auditedStatus: 'EN_PROGRESO',
    priority: 'ALTA',
  },
  {
    id: 'BLK-07',
    sourceDoc: 'LRI v3.0 · AUD-006',
    domain: 'Trazabilidad I+D (L0-L4)',
    title: 'Unificar registro LAB-01..LAB-09 con hash SHA-256 y responsable',
    requirement: 'Mantener segregación estricta de I+D cuántica frente a la emisión RWA mientras se documenta cada módulo sin exponer secreto industrial L4.',
    auditedStatus: 'EN_PROGRESO',
    priority: 'ALTA',
  },
  {
    id: 'BLK-08',
    sourceDoc: 'LRI v3.0 · AUD-008',
    domain: 'Continuidad Operativa',
    title: 'Completar matriz Persona Clave ACT-KP-001 (KP-01..KP-07)',
    requirement: 'Documentar runbooks y controles de continuidad operacional para evitar dependencia única de operador.',
    auditedStatus: 'EN_PROGRESO',
    priority: 'ALTA',
  },
  {
    id: 'BLK-09',
    sourceDoc: 'LRI v3.0 · Consolidación',
    domain: 'Arquitectura de Módulos',
    title: 'Consolidar los 66 módulos duplicados alrededor de los 21 Core',
    requirement: 'No crear módulos aislados fuera del núcleo verificado; ocultar los 22 prototipos internos de la vista operativa principal.',
    auditedStatus: 'EN_PROGRESO',
    priority: 'MEDIA',
  },
  {
    id: 'BLK-10',
    sourceDoc: 'Informe Estabilidad 28/12/2026',
    domain: 'Repositorios Externos (AEGIS / WebSocket)',
    title: 'Auditar canales WebSocket de ORÁCULOS y código real de AEGIS',
    requirement: 'Exigir autenticación, autorización por canal, lista estricta de orígenes y protección anti-replay en /ws y /api/ws externos, y separar eventos LIVE_ANOMALY_ALERT simulados. Esta app Next.js local no contiene servidores WebSocket ni simulación.',
    auditedStatus: 'BLOQUEANTE',
    priority: 'CRITICA',
  },
  {
    id: 'BLK-11',
    sourceDoc: 'Correos Oficiales Dic 2026',
    domain: 'Trámites Reales (DIAN / ANM)',
    title: 'Completar set de pruebas DIAN Software Propio y verificación AnnA Minería',
    requirement: 'DIAN (facturacionelectronica@dian.gov.co): surtir set de pruebas para pasar de Registrado a Habilitado. ANM (Evento 1026153): activar cuenta en portal oficial anm.gov.co sin almacenar contraseñas en la app.',
    auditedStatus: 'EN_PROGRESO',
    priority: 'CRITICA',
  },
];

export const SIGNAL_SEPARATION_MATRIX = [
  {
    signalType: 'Ruido electromagnético',
    verificationMethod: 'Instrumentación RF calibrada (banda, tasa de muestreo, ruido de fondo, fecha y ubicación)',
    currentStatus: 'Sin mediciones instrumentales verificadas en esta app',
  },
  {
    signalType: 'Ruido de red',
    verificationMethod: 'Latencia, pérdida de paquetes, jitter, DNS, router y desconexiones',
    currentStatus: 'Pendiente verificación de entorno local y proveedores',
  },
  {
    signalType: 'Ruido de software',
    verificationMethod: 'Logs, errores de compilación/caché (.next), eventos duplicados y tareas repetidas',
    currentStatus: 'Verificado localmente: 0 servidores WebSocket y 0 simulación en esta app',
  },
  {
    signalType: 'Carga humana de trabajo',
    verificationMethod: 'Descanso, pausas, límites de horario, concentración e interrupciones',
    currentStatus: 'No se mide ni se mezcla con señales técnicas ni software',
  },
];

export const EXTERNAL_PROVIDER_AUDIT = [
  { provider: 'Google Gemini', role: 'Motor de IA', pendingCheck: 'Claves, cuotas, modelos y llamadas reales' },
  { provider: 'Google AI Studio', role: 'Entorno de desarrollo declarado', pendingCheck: 'Configuración real del proyecto y secretos' },
  { provider: 'CesiumJS', role: 'Visualización 3D (repo externo)', pendingCheck: 'Fuentes, capas y permisos' },
  { provider: 'Cesium ion', role: 'Servicio geoespacial opcional', pendingCheck: 'Token, cuenta y consumo' },
  { provider: 'Firebase', role: 'Auth + Firestore de esta app', pendingCheck: 'Revisar reglas y permisos antes de compartir ampliamente' },
  { provider: 'Google APIs', role: 'Integraciones', pendingCheck: 'Alcances OAuth y cuentas autorizadas' },
  { provider: 'WebSocket (ws)', role: 'Comunicación tiempo real (ORÁCULOS)', pendingCheck: 'Autenticación, orígenes y aislamiento (ausente en esta app)' },
  { provider: 'Metals API', role: 'Datos de metales declarados', pendingCheck: 'Conexión, licencia y procedencia' },
  { provider: 'CoinGecko', role: 'Datos de mercado opcionales', pendingCheck: 'Conexión y límites' },
  { provider: 'GMGN', role: 'Fuente opcional declarada', pendingCheck: 'Uso, procedencia y controles' },
];

export const STABILITY_AUDIT_2026_12_28 = {
  reviewDate: '28 de diciembre de 2026',
  decision: 'No ampliar la arquitectura. Estabilizar primero AEGIS, canales WebSocket y separación de datos reales vs. simulados.',
  findings: [
    {
      component: 'AEGIS (repo externo 1042422227-Lumina-X-AEGIS)',
      status: 'NO VERIFICADO',
      summary: 'Repositorio privado ~1 KB con README; sin package.json ni implementación visible que certifique filtrado o políticas.',
    },
    {
      component: 'ORÁCULOS WebSocket (repo externo LuminaX-MINERALES-ORACLE-1)',
      status: 'PRIORITARIO',
      summary: 'Rutas /ws y /api/ws requieren comprobación homogénea de origen, autenticación y autorización; eventos LIVE_ANOMALY_ALERT son plantillas simuladas.',
    },
    {
      component: 'Esta aplicación local (LUMINA-X Aegis Nexus)',
      status: 'LIMPIO EN CÓDIGO',
      summary: '0 servidores WebSocket, 0 Math.random() y 0 alertas simuladas. Lee exclusivamente documentos reales en Firestore y hashes SHA-256 locales.',
    },
    {
      component: 'Frecuencia física y entorno humano',
      status: 'SEPARADO',
      summary: 'No existe evidencia de contaminación emocional en redes ni mediciones RF calibradas. Las emociones humanas no se adhieren a canales de software.',
    },
  ],
  stabilizationOrder: [
    '1. AEGIS: identificar código real, permisos y filtros existentes.',
    '2. Canales: revisar autenticación, autorización, mensajes, anti-replay y telemetría simulada.',
    '3. Resonance Oracle: separar señales reales, simuladas y datos externos.',
    '4. Red: verificar router, DNS, latencia, estabilidad y dispositivos autorizados.',
    '5. Proveedores: comprobar conexiones, permisos, cuotas y secretos sin exponer credenciales.',
    '6. Entorno: rutina de trabajo con pausas, menos interrupciones y condiciones físicas estables.',
    '7. Continuidad: documentar resultados y conservar el código original.',
  ],
};
