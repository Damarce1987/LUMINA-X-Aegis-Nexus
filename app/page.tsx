'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { useAuth } from '../components/FirebaseProvider';
import {
  LineChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  YAxis,
} from 'recharts';
import {
  SpectralCoherenceChart,
  TemporalTelemetryPoint,
} from '../components/SpectralCoherenceChart';
import { SignalClarityComparison } from '../components/SignalClarityComparison';
import { RegulatoryEvidencePanel } from '../components/RegulatoryEvidencePanel';
import { LriGovernancePanel } from '../components/LriGovernancePanel';
import { CustodyFiscalShieldPanel } from '../components/CustodyFiscalShieldPanel';
import { DocumentHashVaultPanel } from '../components/DocumentHashVaultPanel';
import { AuditExportModal } from '../components/AuditExportModal';
import { TelemetryHistoryModal } from '../components/TelemetryHistoryModal';
import { NeuroDisclaimerBanner } from '../components/NeuroDisclaimerBanner';
import { SpectralFilterPanel } from '../components/SpectralFilterPanel';
import { TelemetryHashAnchorPanel } from '../components/TelemetryHashAnchorPanel';
import {
  applySpectralFilterPipeline,
  DEFAULT_SPECTRAL_FILTER,
  SpectralFilterConfig,
} from '../lib/signal-processing';
import { Clock, Download, Plus } from 'lucide-react';

interface TelemetryData {
  id: string;
  ionicTemp: number;
  psionicDensity: number;
  spectralRate: number;
  timestamp: unknown;
}

type WorkspaceView =
  | 'telemetria'
  | 'claridad'
  | 'regulatorio'
  | 'madurez'
  | 'custodia'
  | 'hashes';

const MAX_WINDOW_POINTS = 28;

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

function formatTimeLabel(date: Date): string {
  return date.toLocaleTimeString('es-ES', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export default function HomePage() {
  const { user, loading } = useAuth();
  const [activeView, setActiveView] = useState<WorkspaceView>('telemetria');
  const [firestoreTelemetry, setFirestoreTelemetry] = useState<TelemetryData[]>([]);
  const [isLiveStreaming, setIsLiveStreaming] = useState(true);
  const [showManualForm, setShowManualForm] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [filterConfig, setFilterConfig] =
    useState<SpectralFilterConfig>(DEFAULT_SPECTRAL_FILTER);
  const [ionicInput, setIonicInput] = useState('');
  const [psionicInput, setPsionicInput] = useState('');
  const [spectralInput, setSpectralInput] = useState('');
  const [isWritingSample, setIsWritingSample] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Real-time Firestore telemetry subscription (zero simulation)
  useEffect(() => {
    if (loading || !user || !isLiveStreaming) return;

    const q = query(
      collection(db, 'telemetry'),
      orderBy('timestamp', 'desc'),
      limit(MAX_WINDOW_POINTS)
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map((doc) => ({
          ...(doc.data() as Omit<TelemetryData, 'id'>),
          id: doc.id,
        }));
        setFirestoreTelemetry(data.reverse());
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, 'telemetry');
        } catch {
          setErrorMessage('Error de sincronización: Acceso denegado a telemetría en Firestore.');
        }
      }
    );

    return () => unsubscribe();
  }, [user, loading, isLiveStreaming]);

  const handleSignIn = async () => {
    setErrorMessage(null);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (error: unknown) {
      const firebaseError = error as { code?: string; message?: string };
      if (
        firebaseError.code === 'auth/user-cancelled' ||
        firebaseError.code === 'auth/popup-closed-by-user'
      ) {
        return;
      }

      if (firebaseError.code === 'auth/popup-blocked') {
        setErrorMessage(
          'El navegador bloqueó la ventana emergente. Por favor, permite las ventanas emergentes e inténtalo de nuevo.'
        );
        return;
      }

      if (firebaseError.code === 'auth/network-request-failed') {
        setErrorMessage(
          'Error de red/conexión. Esto suele deberse a bloqueadores de anuncios (ad-blockers), ' +
            'configuración de privacidad estricta o restricciones de cookies de terceros en el navegador. ' +
            'Desactiva temporalmente el ad-blocker o abre la aplicación en una pestaña nueva para iniciar sesión.'
        );
        return;
      }

      setErrorMessage(
        `Error de autenticación: ${firebaseError.message || 'No se pudo establecer conexión segura.'}`
      );
    }
  };

  const handleSignOut = async () => {
    setErrorMessage(null);
    try {
      await signOut(auth);
      setFirestoreTelemetry([]);
      setShowManualForm(false);
    } catch {
      setErrorMessage('No se pudo cerrar la sesión correctamente.');
    }
  };

  const handleRecordRealMeasurement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || isWritingSample) return;

    const ionicTemp = Number(ionicInput);
    const psionicDensity = Number(psionicInput);
    const spectralRate = Number(spectralInput);

    if (
      !Number.isFinite(ionicTemp) ||
      !Number.isFinite(psionicDensity) ||
      !Number.isFinite(spectralRate) ||
      ionicInput.trim() === '' ||
      psionicInput.trim() === '' ||
      spectralInput.trim() === ''
    ) {
      setErrorMessage('Ingresa valores numéricos reales válidos para los tres sensores.');
      return;
    }

    setIsWritingSample(true);
    setErrorMessage(null);
    try {
      await addDoc(collection(db, 'telemetry'), {
        ionicTemp,
        psionicDensity,
        spectralRate,
        timestamp: serverTimestamp(),
      });
      setIonicInput('');
      setPsionicInput('');
      setSpectralInput('');
      setShowManualForm(false);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, 'telemetry');
      } catch {
        setErrorMessage('Error al guardar la lectura real en Firestore.');
      }
    } finally {
      setIsWritingSample(false);
    }
  };

  const filteredResult = useMemo(
    () => applySpectralFilterPipeline(firestoreTelemetry, filterConfig),
    [firestoreTelemetry, filterConfig]
  );

  const temporalPoints: TemporalTelemetryPoint[] = useMemo(
    () =>
      filteredResult.points.map((item) => {
        const date = resolveDate(item.timestamp);
        return {
          timeLabel: formatTimeLabel(date),
          fullTimestamp: formatTimeLabel(date),
          spectralRate: item.filteredSpectralRate,
          rawSpectralRate: item.rawSpectralRate,
          neuralCoherence: item.filteredCoherence,
          ionicTemp: item.filteredIonicTemp,
          psionicDensity: item.filteredPsionicDensity,
        };
      }),
    [filteredResult]
  );

  const hasRealTelemetry = firestoreTelemetry.length > 0;
  const latestFilteredPoint = hasRealTelemetry
    ? filteredResult.points[filteredResult.points.length - 1]
    : null;
  const currentData = latestFilteredPoint
    ? {
        ionicTemp: latestFilteredPoint.filteredIonicTemp,
        psionicDensity: latestFilteredPoint.filteredPsionicDensity,
        spectralRate: latestFilteredPoint.filteredSpectralRate,
      }
    : { ionicTemp: 0, psionicDensity: 0, spectralRate: 0 };
  const currentRawCoherence = latestFilteredPoint ? latestFilteredPoint.rawCoherence : 0;
  const currentCoherence = latestFilteredPoint ? latestFilteredPoint.filteredCoherence : 0;
  const isTrapped =
    hasRealTelemetry && currentData.spectralRate < 20 && currentData.psionicDensity > 0.5;
  const isPeaceful = hasRealTelemetry && currentData.spectralRate > 80;

  const dataSourceLabel = user
    ? hasRealTelemetry
      ? 'Firestore en Tiempo Real (Sin Simulación)'
      : 'Firestore Conectado · Sin Lecturas'
    : 'Sin Sesión Activa (Cero Simulación)';

  return (
    <main className="min-h-screen bg-[#050508] text-[#a0aec0] font-sans p-4 md:p-6 border-4 border-[#1a1a2e] relative overflow-x-hidden">
      {/* Error Display */}
      {errorMessage && (
        <div
          role="alert"
          className="z-[100] fixed top-6 right-6 max-w-md bg-red-950/90 border border-red-500 text-red-200 px-4 py-3 rounded text-xs font-mono flex items-start gap-4 shadow-xl"
        >
          <span className="leading-relaxed">{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            aria-label="Cerrar error"
            className="font-bold border-l border-red-500 pl-3 hover:text-white shrink-0"
          >
            X
          </button>
        </div>
      )}

      {/* Subtle Ambient Background */}
      <div className="absolute top-[-100px] left-[-100px] w-[400px] h-[400px] bg-[#00f0ff] opacity-[0.04] blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-100px] right-[-100px] w-[400px] h-[400px] bg-[#ff007a] opacity-[0.04] blur-[120px] rounded-full pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 flex flex-wrap justify-between items-center gap-4 border-b border-white/10 pb-4 mb-5">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-[#00f0ff] rounded-sm flex items-center justify-center shadow-[0_0_15px_rgba(0,240,255,0.35)] shrink-0">
            <div className="w-6 h-6 border-2 border-[#050508] rotate-45" />
          </div>
          <div>
            <h1 className="text-white font-bold tracking-tight text-xl uppercase whitespace-nowrap">
              LUMINA-X Aegis Nexus
            </h1>
            <p className="text-[10px] text-[#00f0ff] tracking-[0.2em] font-mono uppercase">
              Telemetría Técnica · Evidencia Regulatoria y Trazabilidad Documental
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowHistoryModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white/5 border border-white/20 text-white/90 font-mono text-xs rounded hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
          >
            <Clock className="w-3.5 h-3.5 text-[#00f0ff]" aria-hidden="true" />
            <span>Histórico 24h</span>
          </button>

          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white/5 border border-emerald-400/40 text-emerald-300 font-mono text-xs rounded hover:bg-emerald-500/10 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exportar Auditoría</span>
          </button>

          {user && (
            <>
              <button
                type="button"
                onClick={() => {
                  setActiveView('telemetria');
                  setShowManualForm((prev) => !prev);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-white/5 border border-[#00f0ff]/40 text-[#00f0ff] font-mono text-xs rounded hover:bg-[#00f0ff]/10 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showManualForm ? 'Cancelar Registro' : 'Registrar Lectura Real'}</span>
              </button>

              <span className="hidden sm:inline text-xs font-mono text-white/50 truncate max-w-[180px]">
                {user.email}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                className="px-3 py-2 bg-white/5 border border-white/15 text-white/80 font-bold text-xs uppercase tracking-wider rounded hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
              >
                Salir
              </button>
            </>
          )}

          {!user && !loading && (
            <button
              type="button"
              onClick={handleSignIn}
              className="px-4 py-2 bg-[#00f0ff] text-[#050508] font-bold text-xs uppercase tracking-widest rounded transition-all hover:brightness-110 whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Workspace Navigation Tabs */}
      <nav
        aria-label="Secciones de análisis"
        className="relative z-10 flex flex-wrap items-center justify-between gap-4 mb-6"
      >
        <div className="flex flex-wrap items-center gap-1 p-1 bg-white/[0.03] border border-white/10 rounded-md">
          <button
            type="button"
            onClick={() => setActiveView('telemetria')}
            className={`px-3.5 py-2 rounded text-xs font-mono transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'telemetria'
                ? 'bg-[#00f0ff] text-[#050508] font-bold'
                : 'text-white/70 hover:text-white'
            }`}
          >
            1. Telemetría Real
          </button>
          <button
            type="button"
            onClick={() => setActiveView('claridad')}
            className={`px-3.5 py-2 rounded text-xs font-mono transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'claridad'
                ? 'bg-[#00f0ff] text-[#050508] font-bold'
                : 'text-white/70 hover:text-white'
            }`}
          >
            2. Señal: Personal/Emocional vs. Financiero
          </button>
          <button
            type="button"
            onClick={() => setActiveView('regulatorio')}
            className={`px-3.5 py-2 rounded text-xs font-mono transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'regulatorio'
                ? 'bg-[#00f0ff] text-[#050508] font-bold'
                : 'text-white/70 hover:text-white'
            }`}
          >
            3. Evidencia Regulatoria y Nodos
          </button>
          <button
            type="button"
            onClick={() => setActiveView('madurez')}
            className={`px-3.5 py-2 rounded text-xs font-mono transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'madurez'
                ? 'bg-[#00f0ff] text-[#050508] font-bold'
                : 'text-white/70 hover:text-white'
            }`}
          >
            4. Madurez LRI y Contratos
          </button>
          <button
            type="button"
            onClick={() => setActiveView('custodia')}
            className={`px-3.5 py-2 rounded text-xs font-mono transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'custodia'
                ? 'bg-[#00f0ff] text-[#050508] font-bold'
                : 'text-white/70 hover:text-white'
            }`}
          >
            5. Custodia, DIAN y Blindaje
          </button>
          <button
            type="button"
            onClick={() => setActiveView('hashes')}
            className={`px-3.5 py-2 rounded text-xs font-mono transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'hashes'
                ? 'bg-[#00f0ff] text-[#050508] font-bold'
                : 'text-white/70 hover:text-white'
            }`}
          >
            6. Hashes SHA-256
          </button>
        </div>

        <span className="text-[11px] font-mono text-white/55 tabular-nums">
          LRI v3.0: 37.6/100 (RWA Bloqueada) · NI 43-101: 94% · DIAN UBL 2.1: Autorizado
        </span>
      </nav>

      {/* Mandatory Non-Medical, Non-Psychological Private Use Disclaimer */}
      <div className="relative z-10">
        <NeuroDisclaimerBanner />
      </div>

      {/* Optional Manual Real Telemetry Form (Authenticated Only) */}
      {user && showManualForm && activeView === 'telemetria' && (
        <form
          onSubmit={handleRecordRealMeasurement}
          className="relative z-10 bg-white/[0.03] border border-[#00f0ff]/30 rounded-lg p-5 mb-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-white">
                Ingreso Manual de Medición Real (Firestore)
              </h2>
              <p className="text-[11px] text-white/60">
                Registra exclusivamente lecturas verificadas de instrumento; no se generan valores
                aleatorios.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
            <label className="space-y-1.5 text-xs font-mono">
              <span className="text-white/70 block">Temp. Iónica (MK)</span>
              <input
                type="number"
                step="0.1"
                required
                value={ionicInput}
                onChange={(e) => setIonicInput(e.target.value)}
                placeholder="Ej. 425.4"
                className="w-full bg-[#07090e] border border-white/15 rounded px-3 py-2 text-white font-mono tabular-nums focus:outline-none focus:border-[#00f0ff]"
              />
            </label>
            <label className="space-y-1.5 text-xs font-mono">
              <span className="text-white/70 block">Densidad Psiónica</span>
              <input
                type="number"
                step="0.001"
                required
                value={psionicInput}
                onChange={(e) => setPsionicInput(e.target.value)}
                placeholder="Ej. 0.780"
                className="w-full bg-[#07090e] border border-white/15 rounded px-3 py-2 text-white font-mono tabular-nums focus:outline-none focus:border-[#00f0ff]"
              />
            </label>
            <label className="space-y-1.5 text-xs font-mono">
              <span className="text-white/70 block">Tasa Espectral (Hz)</span>
              <input
                type="number"
                step="0.01"
                required
                value={spectralInput}
                onChange={(e) => setSpectralInput(e.target.value)}
                placeholder="Ej. 88.50"
                className="w-full bg-[#07090e] border border-white/15 rounded px-3 py-2 text-white font-mono tabular-nums focus:outline-none focus:border-[#00f0ff]"
              />
            </label>
            <button
              type="submit"
              disabled={isWritingSample}
              className="px-4 py-2.5 bg-[#00f0ff] text-[#050508] font-bold text-xs uppercase tracking-wider rounded hover:brightness-110 transition-all disabled:opacity-50 whitespace-nowrap"
            >
              {isWritingSample ? 'Guardando...' : 'Guardar Lectura Real'}
            </button>
          </div>
        </form>
      )}

      {/* VIEW 1: Real-Time Telemetry Console */}
      {activeView === 'telemetria' && (
        <div className="relative z-10">
          <SpectralFilterPanel
            config={filterConfig}
            onChange={setFilterConfig}
            hasRealTelemetry={hasRealTelemetry}
            attenuatedCount={filteredResult.attenuatedCount}
            totalCount={firestoreTelemetry.length}
            avgNoiseReductionHz={filteredResult.avgNoiseReductionHz}
            rawCoherence={currentRawCoherence}
            filteredCoherence={currentCoherence}
          />
          <TelemetryHashAnchorPanel
            telemetryRecords={firestoreTelemetry}
            userUid={user?.uid ?? null}
            isAuthenticated={Boolean(user)}
          />
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column: Sensors & Protection */}
          <div className="lg:col-span-3 flex flex-col gap-4">
            <div className="bg-white/[0.03] border border-white/10 p-5 rounded-lg flex-1 flex flex-col justify-between space-y-6">
              <div>
                <h3 className="text-[11px] font-bold text-white/70 uppercase tracking-widest mb-5">
                  Vigilancia Iónica
                </h3>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-mono tabular-nums">
                      <span className="text-white/60">Temp. Iónica</span>
                      <span className="text-[#00f0ff] font-semibold">
                        {hasRealTelemetry ? `${currentData.ionicTemp.toFixed(1)} MK` : '-- MK'}
                      </span>
                    </div>
                    <div className="h-24 bg-[#07090e] border border-white/10 rounded p-1.5">
                      {hasRealTelemetry ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={firestoreTelemetry}>
                            <YAxis domain={['auto', 'auto']} hide />
                            <Line
                              type="monotone"
                              dataKey="ionicTemp"
                              stroke="#00f0ff"
                              strokeWidth={2}
                              dot={false}
                              isAnimationActive={false}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: '#07090e',
                                border: '1px solid rgba(255,255,255,0.15)',
                                borderRadius: '6px',
                                fontSize: '11px',
                                fontFamily: 'var(--font-mono)',
                              }}
                              labelFormatter={() => 'Temp. Iónica'}
                              formatter={(val: unknown) => [`${Number(val).toFixed(1)} MK`, 'Temp']}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[10px] font-mono text-white/35">
                          Sin lecturas reales
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-mono tabular-nums">
                      <span className="text-white/60">Densidad Psiónica</span>
                      <span className="text-[#ff007a] font-semibold">
                        {hasRealTelemetry
                          ? `${(currentData.psionicDensity > 1.5
                              ? currentData.psionicDensity
                              : currentData.psionicDensity * 100
                            ).toFixed(1)} %`
                          : '-- %'}
                      </span>
                    </div>
                    <div className="h-24 bg-[#07090e] border border-white/10 rounded p-1.5">
                      {hasRealTelemetry ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={firestoreTelemetry}>
                            <YAxis domain={['auto', 'auto']} hide />
                            <Line
                              type="monotone"
                              dataKey="psionicDensity"
                              stroke="#ff007a"
                              strokeWidth={2}
                              dot={false}
                              isAnimationActive={false}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: '#07090e',
                                border: '1px solid rgba(255,255,255,0.15)',
                                borderRadius: '6px',
                                fontSize: '11px',
                                fontFamily: 'var(--font-mono)',
                              }}
                              labelFormatter={() => 'Psiónica'}
                              formatter={(val: unknown) => [Number(val).toFixed(3), 'Densidad']}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[10px] font-mono text-white/35">
                          Sin lecturas reales
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 text-[11px] font-mono text-white/50 flex items-center justify-between tabular-nums">
                <span>Suscripción Firestore</span>
                <span
                  className={
                    !user
                      ? 'text-white/40'
                      : isLiveStreaming
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                  }
                >
                  {!user ? 'Desconectado' : isLiveStreaming ? '● En vivo' : '❚❚ En pausa'}
                </span>
              </div>
            </div>
          </div>

          {/* Center Column: Mirror Core & Coherence Monitor */}
          <div className="lg:col-span-4 flex flex-col items-center justify-between gap-4">
            <div className="bg-white/[0.03] border border-white/10 rounded-lg p-6 w-full flex flex-col items-center justify-center flex-1">
              <div className="w-52 h-52 rounded-full border-2 border-[#00f0ff] p-3.5 flex items-center justify-center shadow-[0_0_40px_rgba(0,240,255,0.14)] mb-5">
                <div className="w-full h-full rounded-full border border-dashed border-white/20 flex items-center justify-center flex-col">
                  <span className="text-white font-mono text-4xl font-semibold tabular-nums">
                    {hasRealTelemetry ? currentData.spectralRate.toFixed(0) : '--'}
                  </span>
                  <span className="text-[10px] tracking-[0.25em] uppercase text-[#00f0ff] mt-1 font-mono">
                    Hz · Mirror Sync
                  </span>
                </div>
              </div>
              <h2 className="text-xl text-white font-light tracking-wide text-center">
                Lectura Espectral en Vivo
              </h2>
              <p className="text-[11px] text-white/50 text-center mt-1 max-w-xs">
                Valores numéricos leídos directamente de Firestore; sin inferencia emocional ni simulación.
              </p>
            </div>

            {/* Monitor de Coherencia */}
            <div className="bg-white/[0.03] border border-white/10 p-4 rounded-lg w-full">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-[11px] font-bold text-white/70 uppercase tracking-widest">
                  Monitor de Coherencia Neural
                </h3>
                <span className="text-sm font-mono font-semibold text-emerald-400 tabular-nums">
                  {hasRealTelemetry ? `${currentCoherence.toFixed(1)}%` : '-- %'}
                </span>
              </div>
              <div className="flex justify-center items-end gap-3 h-11">
                <div
                  title="Umbral Térmico Iónico (> 400 MK)"
                  className={`w-5 transition-colors ${
                    !hasRealTelemetry
                      ? 'bg-white/15'
                      : currentData.ionicTemp > 400
                        ? 'bg-emerald-500'
                        : 'bg-rose-500'
                  } h-full rounded-sm`}
                />
                <div
                  title="Umbral Densidad Psiónica (> 0.5)"
                  className={`w-5 transition-colors ${
                    !hasRealTelemetry
                      ? 'bg-white/15'
                      : currentData.psionicDensity > 0.5
                        ? 'bg-emerald-500'
                        : 'bg-rose-500'
                  } h-8 rounded-sm`}
                />
                <div
                  title="Umbral Tasa Espectral (> 90 Hz)"
                  className={`w-5 transition-colors ${
                    !hasRealTelemetry
                      ? 'bg-white/15'
                      : currentData.spectralRate > 90
                        ? 'bg-emerald-500'
                        : 'bg-rose-500'
                  } h-10 rounded-sm`}
                />
              </div>
            </div>

            {/* Detector de Firmas */}
            <div
              className={`p-4 border rounded-lg w-full transition-colors ${
                isTrapped
                  ? 'bg-red-950/25 border-red-500/50'
                  : isPeaceful
                    ? 'bg-emerald-950/25 border-emerald-500/50'
                    : 'bg-white/[0.03] border-white/10'
              }`}
            >
              <h3
                className={`text-[11px] font-bold uppercase tracking-widest text-center ${
                  isTrapped
                    ? 'text-red-400'
                    : isPeaceful
                      ? 'text-emerald-400'
                      : 'text-white/70'
                }`}
              >
                {!hasRealTelemetry
                  ? 'Estado de Señal: Sin Lectura Activa'
                  : isTrapped
                    ? 'Alerta de Umbral: Tasa < 20 Hz'
                    : isPeaceful
                      ? 'Rango Nominal: Tasa > 80 Hz'
                      : 'Estado de Señal: Estable'}
              </h3>
              <div
                className={`font-mono text-[11px] text-center mt-1.5 tabular-nums ${
                  isTrapped
                    ? 'text-red-300'
                    : isPeaceful
                      ? 'text-emerald-300'
                      : 'text-white/50'
                }`}
              >
                {hasRealTelemetry
                  ? `Tasa: ${currentData.spectralRate.toFixed(2)} Hz · Densidad: ${currentData.psionicDensity.toFixed(4)}`
                  : 'Requiere datos reales en Firestore'}
              </div>
            </div>
          </div>

          {/* Right Column: Recharts Dual-Axis Temporal Chart */}
          <div className="lg:col-span-5">
            <SpectralCoherenceChart
              data={temporalPoints}
              dataSourceLabel={dataSourceLabel}
              isLiveStreaming={isLiveStreaming}
              isAuthenticated={Boolean(user)}
              showRawOverlay={filterConfig.enabled && filterConfig.showRawOverlay}
              onToggleStream={() => setIsLiveStreaming((prev) => !prev)}
              onSignIn={handleSignIn}
              onOpenHistory24h={() => setShowHistoryModal(true)}
            />
          </div>
        </section>
        </div>
      )}

      {/* VIEW 2: Signal Clarity & Personal/Emotional vs Financial Separation */}
      {activeView === 'claridad' && (
        <div className="relative z-10">
          <SignalClarityComparison
            hasRealTelemetry={hasRealTelemetry}
            ionicTemp={currentData.ionicTemp}
            psionicDensity={currentData.psionicDensity}
            spectralRate={currentData.spectralRate}
            neuralCoherence={currentCoherence}
          />
        </div>
      )}

      {/* VIEW 3: Verified Regulatory Evidence & Edge Topology */}
      {activeView === 'regulatorio' && (
        <div className="relative z-10">
          <RegulatoryEvidencePanel />
        </div>
      )}

      {/* VIEW 4: LRI v3.0 Readiness, Smart Contracts, IIoT Remediation & PMO */}
      {activeView === 'madurez' && (
        <div className="relative z-10">
          <LriGovernancePanel />
        </div>
      )}

      {/* VIEW 5: Mineral Custody NI 43-101, 4 Vaults, DIAN & Security Shield */}
      {activeView === 'custodia' && (
        <div className="relative z-10">
          <CustodyFiscalShieldPanel />
        </div>
      )}

      {/* VIEW 6: SHA-256 Document Hash Vault, Metadata & Traceability */}
      {activeView === 'hashes' && (
        <div className="relative z-10">
          <DocumentHashVaultPanel
            isAuthenticated={Boolean(user)}
            userUid={user?.uid ?? null}
            operatorEmail={user?.email ?? null}
            onSignIn={handleSignIn}
          />
        </div>
      )}

      {/* Audit Compliance Export & Verification Modal */}
      <AuditExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        isAuthenticated={Boolean(user)}
        userUid={user?.uid ?? null}
        operatorEmail={user?.email ?? null}
        liveRecordsCount={firestoreTelemetry.length}
      />

      {/* 24h Historical Interval Aggregation Modal */}
      <TelemetryHistoryModal
        isOpen={showHistoryModal}
        onClose={() => setShowHistoryModal(false)}
        isAuthenticated={Boolean(user)}
        filterConfig={filterConfig}
        onSignIn={handleSignIn}
      />
    </main>
  );
}
