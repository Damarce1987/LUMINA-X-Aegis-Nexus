export type RegulatoryDomain =
  | 'datos_emocionales'
  | 'neuroderechos'
  | 'espectro'
  | 'financiero';

export interface RegulatoryEvidenceItem {
  id: string;
  domain: RegulatoryDomain;
  domainLabel: string;
  normativeName: string;
  authority: string;
  jurisdiction: string;
  articlesOrScope: string;
  signalRelevance: string;
  mandatoryControl: string;
}

export interface EdgeNodeRecord {
  node: string;
  location: string;
  type: string;
  frequency: string;
  throughput: string;
  ping: string;
  status: string;
}

export interface FinancialAssetRecord {
  asset: string;
  category: string;
  valuation: string;
  changePct: string;
  volatility: string;
  coverage: string;
  status: string;
}

export const REGULATORY_EVIDENCE: RegulatoryEvidenceItem[] = [
  {
    id: 'co-ley-1581',
    domain: 'datos_emocionales',
    domainLabel: 'Datos Sensibles y Emocionales',
    normativeName: 'Ley Estatutaria 1581 de 2012',
    authority: 'Superintendencia de Industria y Comercio (SIC)',
    jurisdiction: 'Colombia',
    articlesOrScope: 'Artículos 5 y 6 (Definición y prohibición general de datos sensibles)',
    signalRelevance:
      'Cataloga los datos biométricos, de salud y cualquier derivación que revele intimidad psicológica o estado emocional como datos sensibles de protección reforzada.',
    mandatoryControl:
      'Prohibido su tratamiento sin autorización previa, expresa e informada; el titular nunca está obligado a autorizarlo ni puede usarse para perfilamiento discriminatorio.',
  },
  {
    id: 'co-sic-52185',
    domain: 'datos_emocionales',
    domainLabel: 'Datos Sensibles y Emocionales',
    normativeName: 'Doctrina SIC y Resolución 52185 (Biometría y No Condicionamiento)',
    authority: 'Delegatura para la Protección de Datos Personales — SIC',
    jurisdiction: 'Colombia',
    articlesOrScope: 'Principios de libertad, finalidad, minimización y responsabilidad demostrada',
    signalRelevance:
      'Extiende la tutela de datos sensibles a inferencias biométricas afectivas o conductuales captadas por sensores sin intervención consciente del usuario.',
    mandatoryControl:
      'Exige ofrecer mecanismos alternativos no invasivos y prohíbe condicionar el acceso a un servicio a la entrega de lectura biométrica o emocional.',
  },
  {
    id: 'eu-rgpd-art9',
    domain: 'datos_emocionales',
    domainLabel: 'Datos Sensibles y Emocionales',
    normativeName: 'Reglamento General de Protección de Datos (RGPD — UE 2016/679)',
    authority: 'Comité Europeo de Protección de Datos / AEPD',
    jurisdiction: 'Unión Europea (Estándar Comparado)',
    articlesOrScope: 'Artículo 9 (Categorías especiales de datos personales) y Art. 5 (Minimización)',
    signalRelevance:
      'Prohíbe el tratamiento de datos biométricos dirigidos a identificar de manera unívoca a una persona física o datos relativos a su salud física y mental.',
    mandatoryControl:
      'Requiere consentimiento explícito cualificado, evaluación de impacto (EIPD) y arquitectura de retención cero para telemetría de estado personal.',
  },
  {
    id: 'cl-ley-21383',
    domain: 'neuroderechos',
    domainLabel: 'Neuroderechos y Privacidad Mental',
    normativeName: 'Ley N° 21.383 (Reforma Constitucional sobre Neuroderechos)',
    authority: 'Constitución Política de la República de Chile',
    jurisdiction: 'Chile (Referente Regional)',
    articlesOrScope: 'Artículo 19 N° 1 (Integridad física, psíquica y actividad cerebral)',
    signalRelevance:
      'Consagra la protección específica de la actividad cerebral y la información proveniente de ella, diferenciando la privacidad mental de cualquier otro dato técnico.',
    mandatoryControl:
      'Impide la comercialización, tráfico o manipulación de señales de coherencia neural o lecturas cognitivas, equiparando su resguardo al de la integridad corporal.',
  },
  {
    id: 'unesco-neuro',
    domain: 'neuroderechos',
    domainLabel: 'Neuroderechos y Privacidad Mental',
    normativeName: 'Marco Ético Global sobre Neurotecnología',
    authority: 'UNESCO (Comité Internacional de Bioética)',
    jurisdiction: 'Internacional',
    articlesOrScope: 'Principios de privacidad mental, identidad personal y libre albedrío',
    signalRelevance:
      'Advierte que las señales neuronales y emocionales pueden revelar intenciones o estados afectivos antes de su expresión consciente.',
    mandatoryControl:
      'Exige arquitectura State-Less sin retención de intenciones ni almacenamiento de perfiles mentales en sistemas de telemetría.',
  },
  {
    id: 'co-ane-1341',
    domain: 'espectro',
    domainLabel: 'Espectro y Frecuencias',
    normativeName: 'Constitución Política (Art. 75) y Ley 1341 de 2009',
    authority: 'Agencia Nacional del Espectro (ANE) / MinTIC / CRC',
    jurisdiction: 'Colombia',
    articlesOrScope: 'Cuadro Nacional de Atribución de Bandas de Frecuencias (CNABF)',
    signalRelevance:
      'Distingue entre frecuencias de enlace físico de telecomunicaciones (5.8 GHz Mesh, 28 GHz mmWave, 14.2 GHz Ku) y lecturas espectrales de telemetría local.',
    mandatoryControl:
      'El espectro radioeléctrico es bien público inenajenable e imprescriptible; toda operación de nodos RF requiere cumplimiento técnico del CNABF y vigilancia ANE.',
  },
  {
    id: 'co-sfc-964',
    domain: 'financiero',
    domainLabel: 'Separación Financiera y Activos',
    normativeName: 'Ley 964 de 2005 y Decreto 4327 de 2005',
    authority: 'Superintendencia Financiera de Colombia (SFC)',
    jurisdiction: 'Colombia',
    articlesOrScope: 'Régimen del mercado de valores y separación patrimonial de activos',
    signalRelevance:
      'Separa estrictamente la gestión, valuación y cobertura de activos financieros o materias primas de cualquier dato íntimo o biométrico del titular.',
    mandatoryControl:
      'Exige trazabilidad auditable, separación contable entre activos propios y de terceros, y cero mezcla entre riesgo de mercado y señales emocionales.',
  },
];

export const EDGE_TOPOLOGY_NODES: EdgeNodeRecord[] = [
  {
    node: 'Nodo Matriz Alfa (Soledad)',
    location: 'Soledad / Barranquilla, Atlántico (Colombia)',
    type: 'MACRO_EDGE',
    frequency: '44.82 THz / 5.8 GHz Mesh',
    throughput: '980 Gbps',
    ping: '0.24 ms',
    status: 'ACTIVE_MIRROR',
  },
  {
    node: 'Nodo Troncal Andino (Bogotá)',
    location: 'Hacienda Santa Bárbara, Bogotá D.C.',
    type: 'MACRO_EDGE',
    frequency: '28 GHz mmWave / Fibra Aegis',
    throughput: '1.25 Tbps',
    ping: '1.15 ms',
    status: 'ONLINE',
  },
  {
    node: 'Nodo Geodésico Minero (Antioquia)',
    location: 'Frente Minero Veta S1, Antioquia',
    type: 'MESH_TERRESTRE',
    frequency: '7.83 Hz Schumann / Sub-GHz',
    throughput: '450 Gbps',
    ping: '2.3 ms',
    status: 'ACTIVE_MIRROR',
  },
  {
    node: 'Nodo Satelital ORBIT-LEO (408.5 km)',
    location: 'Órbita Baja Terrestre (Enlace Invitado Especial)',
    type: 'SATELLITE_LEO',
    frequency: '14.2 GHz Ku / 44.82 THz Láser',
    throughput: '3.40 Tbps',
    ping: '3.8 ms',
    status: 'ONLINE',
  },
  {
    node: 'Nodo Bóveda Suiza (Zúrich)',
    location: 'Zúrich Enclave TEE (Confidential Computing)',
    type: 'OFFSHORE_VAULT',
    frequency: 'Backbone Ultra-Seguro AES-256',
    throughput: '2.10 Tbps',
    ping: '18.4 ms',
    status: 'ONLINE',
  },
];

export const FINANCIAL_BACKING_ASSETS: FinancialAssetRecord[] = [
  {
    asset: 'Oro Físico Good Delivery 999.9 (Au)',
    category: 'MATERIA_PRIMA',
    valuation: '$2,685.50 - $4,136.20 / oz',
    changePct: '+1.55%',
    volatility: 'Baja (Refugio Seguro)',
    coverage: '1,840 días de autonomía',
    status: 'REFUGIO_ACTIVO',
  },
  {
    asset: 'Cobre Electrolítico Grado A (Cu)',
    category: 'MATERIA_PRIMA',
    valuation: '$4.38 / lb ($9,650 / ton)',
    changePct: '+0.85%',
    volatility: 'Media (Demanda Eléctrica)',
    coverage: '920 días de reserva',
    status: 'ESTABLE',
  },
  {
    asset: 'Litio Grado Batería LCE (Li)',
    category: 'MATERIA_PRIMA',
    valuation: '$18,500.00 / ton LCE',
    changePct: '+2.1%',
    volatility: 'Estratégica Horizonte 2030',
    coverage: '2,400 días de autonomía',
    status: 'REFUGIO_ACTIVO',
  },
  {
    asset: 'Petróleo Pesado & Crudo Ligero',
    category: 'MATERIA_PRIMA',
    valuation: '$74.20 / bbl (1.25M bbl auditados)',
    changePct: '-0.42%',
    volatility: 'Controlada vía Coberturas Forward',
    coverage: 'Generando $4,250 USD/mes',
    status: 'ESTABLE',
  },
  {
    asset: 'S&P 500 (.INX) & Dow Jones (.DJI)',
    category: 'INDICE_BURSATIL',
    valuation: '53,356 pts (.DJI) / 7,688 pts (.INX)',
    changePct: '-0.85%',
    volatility: 'Rotación y Tomas de Ganancia',
    coverage: 'Cero Deuda / Cero Margen Forzado',
    status: 'ESTABLE',
  },
  {
    asset: 'Motor de Gas L2 (Tanque Inteligente)',
    category: 'MOTOR_GAS',
    valuation: '15 Gwei · 0.0003 ETH ($0.96 USD)',
    changePct: '-4.5%',
    volatility: 'Zero Drag (0.00% Arrastre Neto)',
    coverage: 'Auto-recarga garantizada 24/7',
    status: 'OPTIMIZADO',
  },
];

export const REPORT_PDF_PATH =
  '/assets/aistudio/Lumina_EtherPulse_Reporte_1797296179372_e398bec3.pdf';

export const NON_MEDICAL_PRIVACY_DISCLAIMER = {
  title: 'Aviso Estricto de Uso Privado — No Somos Medicina ni Servicio Psicológico',
  summary:
    'Esta plataforma es exclusivamente un entorno privado de registro técnico, trazabilidad documental y análisis numérico de datos propios. NO somos institución médica, medicina alternativa, clínica ni servicio de psicología o psiquiatría, y NO ofrecemos diagnóstico, terapia ni tratamiento de salud física o mental.',
  clauses: [
    'Las referencias a neurociencias o "coherencia neural" corresponden únicamente a marcos regulatorios de privacidad (neuroderechos / datos sensibles) y a métricas matemáticas derivadas de telemetría numérica, jamás a evaluaciones clínicas ni diagnósticos médicos.',
    'Uso estrictamente privado y confidencial bajo principio State-Less: no se prestan servicios asistenciales ni se sustituye el criterio de profesionales de la salud debidamente habilitados.',
    'Ante cualquier síntoma físico, emocional o preocupación de salud mental, consulte directamente con un médico o psicólogo certificado.',
  ],
};

export interface HydrothermalRoadmapStep {
  stepNumber: number;
  horizon: 'actual' | 'futuro';
  horizonLabel: string;
  phaseTitle: string;
  normativeBase: string;
  authority: string;
  objective: string;
  deliverables: string[];
  complianceRisk: string;
}

export const HYDROTHERMAL_REGULATORY_ROADMAP: HydrothermalRoadmapStep[] = [
  {
    stepNumber: 1,
    horizon: 'actual',
    horizonLabel: 'Regulación Vigente · Paso 1',
    phaseTitle: 'Prospección, Catastro y Contrato de Concesión Minera',
    normativeBase: 'Ley 685 de 2001 (Código de Minas) · Sistema AnnA Minería',
    authority: 'Agencia Nacional de Minería (ANM) — Registro Minero Nacional',
    objective:
      'Verificar áreas libres sin superposición de exclusiones ambientales y formalizar el derecho exclusivo de exploración y explotación sobre vetas y materias primas.',
    deliverables: [
      'Consulta y radicación de polígono en plataforma AnnA Minería',
      'Evaluación de capacidad económica y programa mínimo exploratorio',
      'Inscripción del Contrato de Concesión en el Registro Minero Nacional (RMN)',
    ],
    complianceRisk:
      'Cualquier extracción o comercialización sin título inscrito carece de amparo legal y expone a decomiso.',
  },
  {
    stepNumber: 2,
    horizon: 'actual',
    horizonLabel: 'Regulación Vigente · Paso 2',
    phaseTitle: 'Exploración Geológica de Vetas Hidrotermales y Estandarización',
    normativeBase: 'Estándar CRIRSCO / ECRR Colombia / NI 43-101 / Código JORC',
    authority: 'Persona Calificada (QP) / Persona Competente (CP) Independiente',
    objective:
      'Caracterizar la continuidad estructural, ley de corte (cut-off) y geometría errática típica de vetas hidrotermales (oro, plata, cobre y subproductos asociados).',
    deliverables: [
      'Muestreo sistemático de canaleta y perforación diamantina orientada',
      'Protocolo QA/QC en laboratorios acreditados (blancos, duplicados, estándares)',
      'Informe técnico de Recursos y Reservas firmado por QP/CP',
    ],
    complianceRisk:
      'Sobreestimar reservas en vetas hidrotermales sin QA/QC invalida la valoración ante mercados y entidades.',
  },
  {
    stepNumber: 3,
    horizon: 'actual',
    horizonLabel: 'Regulación Vigente · Paso 3',
    phaseTitle: 'Licenciamiento Ambiental y Manejo de Fluidos Hidrotermales',
    normativeBase: 'Decreto 1076 de 2015 (DUR Sector Ambiente) · Ley 99 de 1993',
    authority: 'ANLA / Corporaciones Autónomas Regionales (CAR)',
    objective:
      'Aprobar el Estudio de Impacto Ambiental (EIA) previo a cualquier obra de montaje o explotación, protegiendo acuíferos, drenaje ácido y biodiversidad.',
    deliverables: [
      'Estudio de Impacto Ambiental (EIA) y Plan de Manejo Ambiental (PMA)',
      'Permisos de concesión de aguas, vertimientos y manejo de relaves',
      'Garantía de cierre minero progresivo y consulta territorial cuando aplique',
    ],
    complianceRisk:
      'Iniciar explotación sin Licencia Ambiental ejecutoriada conlleva suspensión inmediata y procesos sancionatorios.',
  },
  {
    stepNumber: 4,
    horizon: 'actual',
    horizonLabel: 'Regulación Vigente · Paso 4',
    phaseTitle: 'Comercialización Formal (RUCOM) y Liquidación de Regalías',
    normativeBase: 'Decreto 276 de 2015 (RUCOM) · Ley 2056 de 2020 (SGR)',
    authority: 'Agencia Nacional de Minería (ANM) · Ministerio de Minas y Energía',
    objective:
      'Garantizar origen lícito en la venta de minerales y materias primas (oro físico, cobre, concentrados) mediante trazabilidad documental y pago fiscal oportuno.',
    deliverables: [
      'Certificación e inscripción activa en el RUCOM',
      'Certificado de origen y guías de transporte para cada lote',
      'Declaración y pago trimestral/mensual de regalías ante la ANM',
    ],
    complianceRisk:
      'Vender o adquirir minerales fuera del RUCOM acarrea multas administrativas y pérdida de trazabilidad financiera.',
  },
  {
    stepNumber: 5,
    horizon: 'futuro',
    horizonLabel: 'Horizonte Futuro 2026–2030+',
    phaseTitle: 'Minerales Críticos, Debida Diligencia OCDE y Pasaporte Digital',
    normativeBase:
      'Guía OCDE de Debida Diligencia · Reglamento UE de Materias Primas Críticas (CRMA)',
    authority: 'Mercados Internacionales de Refinación · Auditorías ESG',
    objective:
      'Cuantificar subproductos estratégicos en vetas polimetálicas (cobre, litio, telurio, bismuto, indio, tierras raras) y certificar cadenas libres de conflicto y baja huella de carbono.',
    deliverables: [
      'Inventario de elementos críticos secundarios en análisis multielemento ICP-MS',
      'Auditoría anual independiente bajo Guía de Debida Diligencia de la OCDE',
      'Pasaporte Digital de Materia Prima con trazabilidad criptográfica veta-a-refinería',
    ],
    complianceRisk:
      'Sin trazabilidad ESG y de minerales críticos hacia 2027–2030, las refinerías y cadenas industriales restringirán el acceso a mercado.',
  },
];

