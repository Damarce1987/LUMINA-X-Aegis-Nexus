'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AUD_GOV_NORMS,
  CRITICAL_BLOCKERS_CHECKLIST,
  EDGE_BRIDGE_DEPLOY_STEPS,
  EXTERNAL_PROVIDER_AUDIT,
  IIOT_BOTTLENECKS,
  JURISDICTION_PATH,
  LRI_DOMAINS,
  LRI_OVERVIEW,
  MODULE_TRIAGE_SUMMARY,
  PMO_MILESTONES,
  SMART_CONTRACTS_REGISTRY,
  STABILITY_AUDIT_2026_12_28,
} from '../lib/ecosystem-data';
import {
  CheckSquare,
  ExternalLink,
  FileCheck2,
  Layers,
  Lock,
  ShieldAlert,
  Square,
} from 'lucide-react';

type LriSubView = 'estabilidad' | 'bloqueantes' | 'contratos' | 'norma' | 'iiot' | 'pmo';
type BlockerPriorityFilter = 'TODAS' | 'CRITICA' | 'ALTA' | 'MEDIA';
type ContractFilter = 'TODOS' | 'Testing' | 'Diseñado' | 'Idea';

const LOCAL_STORAGE_KEY = 'lumina_blocker_checks_v1';
const LRI_PDF_PATH =
  '/assets/aistudio/LuminaOfSol_LRI_Readiness_v3_NIT_1042422227_2026-12-13_3536925a.pdf';

export function LriGovernancePanel() {
  const [subView, setSubView] = useState<LriSubView>('bloqueantes');
  const [priorityFilter, setPriorityFilter] = useState<BlockerPriorityFilter>('TODAS');
  const [contractFilter, setContractFilter] = useState<ContractFilter>('TODOS');
  const [checkedBlockers, setCheckedBlockers] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Record<string, boolean>;
          if (parsed && typeof parsed === 'object') {
            setCheckedBlockers(parsed);
          }
        }
      } catch {
        // Ignore storage read failures cleanly
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const toggleBlockerCheck = (id: string) => {
    setCheckedBlockers((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage write failures cleanly
      }
      return next;
    });
  };

  const resetBlockerChecks = () => {
    setCheckedBlockers({});
    try {
      window.localStorage.removeItem(LOCAL_STORAGE_KEY);
    } catch {
      // Ignore storage remove failures cleanly
    }
  };

  const filteredBlockers = useMemo(() => {
    return CRITICAL_BLOCKERS_CHECKLIST.filter((item) =>
      priorityFilter === 'TODAS' ? true : item.priority === priorityFilter
    );
  }, [priorityFilter]);

  const filteredContracts = useMemo(() => {
    return SMART_CONTRACTS_REGISTRY.filter((item) =>
      contractFilter === 'TODOS' ? true : item.status === contractFilter
    );
  }, [contractFilter]);

  const completedLocalCount = useMemo(
    () => CRITICAL_BLOCKERS_CHECKLIST.filter((b) => Boolean(checkedBlockers[b.id])).length,
    [checkedBlockers]
  );

  return (
    <div className="space-y-8">
      {/* 1. Estado Global LRI & Gate de Emisión RWA */}
      <section className="bg-white/[0.03] border border-white/10 rounded-lg p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <h2 className="text-base font-semibold text-white tracking-tight">
                Lumina Readiness Index (LRI) &amp; Control de Bloqueo RWA
              </h2>
            </div>
            <p className="text-xs text-white/60">
              Titular: {LRI_OVERVIEW.holder} · NIT {LRI_OVERVIEW.nit} · Auditoría v3.0 (
              {LRI_OVERVIEW.auditDate}) · Fuente verificada adjunta.
            </p>
          </div>

          <a
            href={LRI_PDF_PATH}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/15 rounded text-[11px] font-mono text-white/90 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#00f0ff]" aria-hidden="true" />
            <span>Abrir Reporte LRI v3.0</span>
          </a>
        </div>

        {/* 4 KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#07090e] border border-white/10 rounded-md p-4 space-y-1.5">
            <span className="block text-[11px] font-mono text-white/50">LRI Global Actual</span>
            <div className="text-2xl font-mono font-bold text-amber-300 tabular-nums">
              {LRI_OVERVIEW.globalScore.toFixed(1)} / 100
            </div>
            <span className="block text-[11px] font-mono text-white/60 tabular-nums">
              {LRI_OVERVIEW.globalBps} / {LRI_OVERVIEW.requiredGateBps} bps ·{' '}
              {LRI_OVERVIEW.classification}
            </span>
          </div>

          <div className="bg-[#07090e] border border-rose-500/35 rounded-md p-4 space-y-1.5">
            <span className="block text-[11px] font-mono text-white/50">
              Emisión Tokenizada RWA
            </span>
            <div className="text-2xl font-mono font-bold text-rose-400 tabular-nums">
              BLOQUEADA
            </div>
            <span className="block text-[11px] font-mono text-rose-200/80">
              Requiere LRI &ge; {LRI_OVERVIEW.requiredGatePct}% y auditoría externa
            </span>
          </div>

          <div className="bg-[#07090e] border border-white/10 rounded-md p-4 space-y-1.5">
            <span className="block text-[11px] font-mono text-white/50">
              Consolidación de Módulos
            </span>
            <div className="text-2xl font-mono font-bold text-[#00f0ff] tabular-nums">
              21 Core / 110
            </div>
            <span className="block text-[11px] font-mono text-white/60 tabular-nums">
              66 por consolidar · 22 prototipos internos
            </span>
          </div>

          <div className="bg-[#07090e] border border-white/10 rounded-md p-4 space-y-1.5">
            <span className="block text-[11px] font-mono text-white/50">
              PMO 90 Días (Ene–Mar 2027)
            </span>
            <div className="text-2xl font-mono font-bold text-white tabular-nums">
              ${LRI_OVERVIEW.pmoBudgetTotalUsd.toLocaleString('en-US')} USD
            </div>
            <span className="block text-[11px] font-mono text-white/60 tabular-nums">
              {LRI_OVERVIEW.pmoCompleted}/{LRI_OVERVIEW.pmoTotal} hitos · Observabilidad{' '}
              {LRI_OVERVIEW.observabilityPct}%
            </span>
          </div>
        </div>

        {/* Chart + 7 Domains Table */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-[#07090e] border border-white/10 rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-white/80 font-semibold">Puntaje por Dominio vs. Gate 80%</span>
              <span className="text-amber-300 tabular-nums">Umbral: 80.0</span>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={LRI_DOMAINS}
                  layout="vertical"
                  margin={{ top: 8, right: 16, left: 10, bottom: 8 }}
                >
                  <CartesianGrid stroke="rgba(255,255,255,0.08)" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tick={{ fill: '#94a3b8', fontSize: 10, fontFamily: 'var(--font-mono)' }}
                  />
                  <YAxis
                    dataKey="domain"
                    type="category"
                    width={96}
                    tick={{ fill: '#e2e8f0', fontSize: 11, fontFamily: 'var(--font-mono)' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#07090e',
                      border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontFamily: 'var(--font-mono)',
                    }}
                    formatter={(val: unknown) => [`${Number(val).toFixed(1)} / 100`, 'Score']}
                  />
                  <ReferenceLine
                    x={80}
                    stroke="#f59e0b"
                    strokeDasharray="4 4"
                    label={{
                      value: 'Gate 80%',
                      position: 'top',
                      fill: '#f59e0b',
                      fontSize: 10,
                    }}
                  />
                  <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                    {LRI_DOMAINS.map((entry) => (
                      <Cell
                        key={entry.domain}
                        fill={
                          entry.score >= 80
                            ? '#10b981'
                            : entry.score >= 40
                              ? '#00f0ff'
                              : '#f43f5e'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-7 overflow-x-auto bg-[#07090e] border border-white/10 rounded-md p-4">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[11px] font-mono uppercase text-white/50">
                  <th className="py-2 pr-3 font-medium">Dominio</th>
                  <th className="py-2 pr-3 font-medium text-right">Peso</th>
                  <th className="py-2 pr-3 font-medium text-right">Score</th>
                  <th className="py-2 pr-3 font-medium text-right">Aporte</th>
                  <th className="py-2 font-medium">Diagnóstico Auditado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {LRI_DOMAINS.map((row) => (
                  <tr key={row.domain} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-3 font-medium text-white whitespace-nowrap">
                      {row.domain}
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-right text-white/70">
                      {row.weightPct}%
                    </td>
                    <td
                      className={`py-2.5 pr-3 font-mono tabular-nums text-right font-semibold ${
                        row.score >= 80
                          ? 'text-emerald-400'
                          : row.score >= 40
                            ? 'text-[#00f0ff]'
                            : 'text-rose-400'
                      }`}
                    >
                      {row.score.toFixed(1)}
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-right text-white/85">
                      {row.contribution.toFixed(2)}
                    </td>
                    <td className="py-2.5 text-white/70 leading-relaxed">{row.diagnosis}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 2. Sub-navegación Operativa para Consolidación (Sin perder ningún detalle) */}
      <section className="bg-white/[0.03] border border-white/10 rounded-lg p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#07090e] border border-white/10 rounded-md">
            {(
              [
                { id: 'estabilidad', label: 'Estabilidad 28/12' },
                { id: 'bloqueantes', label: `Control de Bloqueantes (${CRITICAL_BLOCKERS_CHECKLIST.length})` },
                { id: 'contratos', label: 'Smart Contracts (SC-001..SC-010)' },
                { id: 'norma', label: 'Norma LUM-AUD-GOV-001' },
                { id: 'iiot', label: 'Remediación IIoT 180d' },
                { id: 'pmo', label: 'PMO 90 Días y Ruta Jurídica' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubView(tab.id)}
                className={`px-3 py-1.5 rounded text-[11px] font-mono transition-colors whitespace-nowrap shrink-0 ${
                  subView === tab.id
                    ? 'bg-[#00f0ff] text-[#050508] font-bold'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="text-[11px] font-mono text-white/50 tabular-nums">
            Revisión local de bloqueantes: {completedLocalCount} /{' '}
            {CRITICAL_BLOCKERS_CHECKLIST.length}
          </span>
        </div>

        {/* Subview A: Critical Blockers Checklist + Module Triage */}
        {subView === 'bloqueantes' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-white">
                  Lista Maestra de Requisitos Críticos (Nada por Fuera)
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-[#07090e] border border-white/10 rounded-md">
                  {(['TODAS', 'CRITICA', 'ALTA', 'MEDIA'] as const).map((prio) => (
                    <button
                      key={prio}
                      type="button"
                      onClick={() => setPriorityFilter(prio)}
                      className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors whitespace-nowrap shrink-0 ${
                        priorityFilter === prio
                          ? 'bg-[#00f0ff]/15 text-[#00f0ff]'
                          : 'text-white/60 hover:text-white'
                      }`}
                    >
                      {prio}
                    </button>
                  ))}
                </div>
                {completedLocalCount > 0 && (
                  <button
                    type="button"
                    onClick={resetBlockerChecks}
                    className="px-2.5 py-1.5 bg-white/5 border border-white/15 rounded text-[11px] font-mono text-white/75 hover:bg-white/10 whitespace-nowrap shrink-0"
                  >
                    Reiniciar marcas
                  </button>
                )}
              </div>
            </div>

            <div className="divide-y divide-white/10 bg-[#07090e] border border-white/10 rounded-md">
              {filteredBlockers.map((item) => {
                const isChecked = Boolean(checkedBlockers[item.id]);
                return (
                  <div
                    key={item.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-white/[0.02] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => toggleBlockerCheck(item.id)}
                      className="flex items-start gap-3 text-left flex-1"
                    >
                      {isChecked ? (
                        <CheckSquare
                          className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <Square
                          className="w-4 h-4 text-white/40 mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-white/50">
                          <span className="text-[#00f0ff]">{item.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.domain}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.sourceDoc}</span>
                        </div>
                        <p
                          className={`text-sm font-medium ${
                            isChecked ? 'line-through text-white/45' : 'text-white'
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="text-xs text-white/65 leading-relaxed">{item.requirement}</p>
                      </div>
                    </button>

                    <div className="flex items-center gap-3 text-[11px] font-mono shrink-0">
                      <span
                        className={
                          item.priority === 'CRITICA'
                            ? 'text-rose-400'
                            : item.priority === 'ALTA'
                              ? 'text-amber-300'
                              : 'text-white/60'
                        }
                      >
                        Prioridad {item.priority}
                      </span>
                      <span aria-hidden="true" className="text-white/25">
                        /
                      </span>
                      <span
                        className={
                          item.auditedStatus === 'BLOQUEANTE'
                            ? 'text-rose-400'
                            : item.auditedStatus === 'PREVALIDADO'
                              ? 'text-emerald-400'
                              : 'text-amber-300'
                        }
                      >
                        {item.auditedStatus}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Module Consolidation Triage */}
            <div className="bg-[#07090e] border border-white/10 rounded-md p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#00f0ff] shrink-0" aria-hidden="true" />
                <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-white">
                  Consolidación de los 110 Módulos Existentes
                </h4>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] font-mono uppercase text-white/50">
                      <th className="py-2 pr-4 font-medium">Categoría de Gestión</th>
                      <th className="py-2 pr-4 font-medium text-right">Cantidad</th>
                      <th className="py-2 font-medium">Objetivo Operativo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {MODULE_TRIAGE_SUMMARY.map((row) => (
                      <tr key={row.category}>
                        <td className="py-2.5 pr-4 font-medium text-white">{row.category}</td>
                        <td className="py-2.5 pr-4 font-mono tabular-nums text-right text-[#00f0ff]">
                          {row.count}
                        </td>
                        <td className="py-2.5 text-white/70">{row.objective}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Subview B: Smart Contract Registry + Lumina-Edge-Bridge */}
        {subView === 'contratos' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Smart Contract Registry (0/10 Auditados · Cuello de Botella Principal)
                </h3>
                <p className="text-xs text-white/60">
                  Núcleo SC-001..SC-003 en disco con hashes verificados; SC-004..SC-010 en diseño
                  e ideación.
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-[#07090e] border border-white/10 rounded-md">
                {(['TODOS', 'Testing', 'Diseñado', 'Idea'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setContractFilter(status)}
                    className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors whitespace-nowrap shrink-0 ${
                      contractFilter === status
                        ? 'bg-[#00f0ff]/15 text-[#00f0ff]'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto bg-[#07090e] border border-white/10 rounded-md p-4">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[11px] font-mono uppercase text-white/50">
                    <th className="py-2 pr-3 font-medium">ID</th>
                    <th className="py-2 pr-3 font-medium">Contrato</th>
                    <th className="py-2 pr-3 font-medium">Resp.</th>
                    <th className="py-2 pr-3 font-medium">Estado</th>
                    <th className="py-2 pr-3 font-medium">Repo / Audit</th>
                    <th className="py-2 pr-3 font-medium text-right">Madurez</th>
                    <th className="py-2 font-medium">Hash / Controles Verificados</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredContracts.map((sc) => (
                    <tr key={sc.id} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 pr-3 font-mono text-[#00f0ff] whitespace-nowrap">
                        {sc.id}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-white font-medium whitespace-nowrap">
                        {sc.contract}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-white/60">{sc.owner}</td>
                      <td className="py-2.5 pr-3 font-mono text-amber-300">{sc.status}</td>
                      <td className="py-2.5 pr-3 font-mono text-white/70 whitespace-nowrap">
                        {sc.inRepo ? 'Repo: SÍ' : 'Repo: NO'} ·{' '}
                        <span className="text-rose-400">
                          {sc.audited ? 'Audit: SÍ' : 'Audit: NO'}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 font-mono tabular-nums text-right text-white">
                        {sc.maturityPct}%
                      </td>
                      <td className="py-2.5 text-white/70">
                        {sc.sha256 ? (
                          <div className="space-y-0.5">
                            <div className="font-mono text-[11px] text-emerald-400">
                              {sc.lines} lín. · {sc.sha256}
                            </div>
                            <div className="text-[11px] text-white/65">{sc.controls}</div>
                          </div>
                        ) : (
                          <span className="text-white/40">Pendiente de implementación en disco</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-[#07090e] border border-white/10 rounded-md p-4 space-y-3">
              <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-white">
                Secuencia de Despliegue y Validación Operativa (Lumina-Edge-Bridge)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {EDGE_BRIDGE_DEPLOY_STEPS.map((st) => (
                  <div key={st.step} className="border border-white/10 rounded p-3 space-y-1">
                    <div className="text-xs font-mono text-[#00f0ff]">
                      {st.step} · {st.phase}
                    </div>
                    <p className="text-xs text-white/70 leading-relaxed">{st.scope}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Subview C: Norma LUM-AUD-GOV-001 */}
        {subView === 'norma' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Norma LUM-AUD-GOV-001 · Secreto Industrial L3/L4 y Reclasificación (AUD-001..AUD-008)
              </h3>
              <p className="text-xs text-white/60">
                Separa los activos protegidos por secreto comercial L4 (Tipo A) e I+D cuántica (Tipo
                E) de los hallazgos técnicos reales bloqueantes (Tipo G / R-03).
              </p>
            </div>
            <div className="overflow-x-auto bg-[#07090e] border border-white/10 rounded-md p-4">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[11px] font-mono uppercase text-white/50">
                    <th className="py-2 pr-3 font-medium">ID</th>
                    <th className="py-2 pr-3 font-medium">Tipo</th>
                    <th className="py-2 pr-3 font-medium">Criterio de Reclasificación (AUD-REC-001)</th>
                    <th className="py-2 pr-3 font-medium">Evidencia Auditable</th>
                    <th className="py-2 font-medium text-right">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {AUD_GOV_NORMS.map((item) => (
                    <tr key={item.id} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 pr-3 font-mono text-[#00f0ff] whitespace-nowrap">
                        {item.id}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-white/75 whitespace-nowrap">
                        {item.type}
                      </td>
                      <td className="py-2.5 pr-3 text-white/85">{item.criterion}</td>
                      <td className="py-2.5 pr-3 text-white/65">{item.evidence}</td>
                      <td
                        className={`py-2.5 font-mono text-[11px] text-right whitespace-nowrap ${
                          item.status === 'APROBADO'
                            ? 'text-emerald-400'
                            : item.status === 'RECLASIFICADO'
                              ? 'text-[#00f0ff]'
                              : 'text-amber-300'
                        }`}
                      >
                        {item.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Subview D: IIoT Oracle 180-Day Remediation */}
        {subView === 'iiot' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Plan Maestro LUMINA IIoT Oracle — Remediación de Cuellos de Botella (180 Días)
              </h3>
              <p className="text-xs text-white/60">
                Metas de ingeniería para TSS adaptativo, Multi-Raft, rotación VRF, filtro EWMA/MAD y
                liquidación L2 con agregación Merkle.
              </p>
            </div>
            <div className="overflow-x-auto bg-[#07090e] border border-white/10 rounded-md p-4">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[11px] font-mono uppercase text-white/50">
                    <th className="py-2 pr-3 font-medium">ID</th>
                    <th className="py-2 pr-3 font-medium">Componente</th>
                    <th className="py-2 pr-3 font-medium">Cuello de Botella Actual</th>
                    <th className="py-2 pr-3 font-medium">Remediación Objetivo</th>
                    <th className="py-2 font-medium text-right">SLA Meta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {IIOT_BOTTLENECKS.map((bn) => (
                    <tr key={bn.id} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 pr-3 font-mono text-[#00f0ff] whitespace-nowrap">
                        {bn.id}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-white whitespace-nowrap">
                        {bn.component}
                      </td>
                      <td className="py-2.5 pr-3 text-white/65">{bn.bottleneck}</td>
                      <td className="py-2.5 pr-3 text-white/85">{bn.remediation}</td>
                      <td className="py-2.5 font-mono tabular-nums text-emerald-400 text-right whitespace-nowrap">
                        {bn.targetSla}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Subview E: PMO 90 Days & Jurisdiction Path */}
        {subView === 'pmo' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Programa PMO 90 Días (Ene–Mar 2027) · Presupuesto Ejecutivo USD $54,000
                </h3>
                <p className="text-xs text-white/60">
                  Base: USD $45,000 + Contingencia 20%: USD $9,000 · Secuencia crítica H-01 a H-10.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono text-[#00f0ff]">
                <FileCheck2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Smart Contracts Ready: 0% · Testing: 0%</span>
              </div>
            </div>

            <div className="overflow-x-auto bg-[#07090e] border border-white/10 rounded-md p-4">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[11px] font-mono uppercase text-white/50">
                    <th className="py-2 pr-3 font-medium">Hito</th>
                    <th className="py-2 pr-3 font-medium">Entregable 90 Días</th>
                    <th className="py-2 pr-3 font-medium">Resp.</th>
                    <th className="py-2 pr-3 font-medium">Meta</th>
                    <th className="py-2 pr-3 font-medium">Dependencia</th>
                    <th className="py-2 font-medium text-right">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {PMO_MILESTONES.map((h) => (
                    <tr key={h.id} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 pr-3 font-mono text-[#00f0ff] whitespace-nowrap">
                        {h.id}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-white">{h.deliverable}</td>
                      <td className="py-2.5 pr-3 font-mono text-white/70">{h.owner}</td>
                      <td className="py-2.5 pr-3 font-mono tabular-nums text-white/75 whitespace-nowrap">
                        {h.targetDate}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-white/60">{h.dependency}</td>
                      <td className="py-2.5 font-mono text-[11px] text-amber-300 text-right whitespace-nowrap">
                        {h.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-[#07090e] border border-white/10 rounded-md p-4 space-y-3">
              <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-white">
                Ruta Jurídica Escalonada y Contratos Objetivo
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] font-mono uppercase text-white/50">
                      <th className="py-2 pr-4 font-medium">Paso / Tipo</th>
                      <th className="py-2 pr-4 font-medium">Jurisdicción / Contrato</th>
                      <th className="py-2 font-medium">Rol y Alcance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {JURISDICTION_PATH.map((row) => (
                      <tr key={row.jurisdictionOrContract}>
                        <td className="py-2.5 pr-4 font-mono text-[#00f0ff] whitespace-nowrap">
                          {row.step}
                        </td>
                        <td className="py-2.5 pr-4 font-medium text-white whitespace-nowrap">
                          {row.jurisdictionOrContract}
                        </td>
                        <td className="py-2.5 text-white/70">{row.scope}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Subview F: Informe de Estabilidad Ambiental y Técnica (28/12/2026) */}
        {subView === 'estabilidad' && (
          <div className="space-y-6">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-white">
                Informe de Estabilidad Ambiental y Técnica — {STABILITY_AUDIT_2026_12_28.reviewDate}
              </h3>
              <p className="text-xs text-white/70">{STABILITY_AUDIT_2026_12_28.decision}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {STABILITY_AUDIT_2026_12_28.findings.map((finding) => (
                <article
                  key={finding.component}
                  className="bg-[#07090e] border border-white/10 rounded-md p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2 text-xs">
                    <span className="font-medium text-white">{finding.component}</span>
                    <span
                      className={`font-mono text-[11px] whitespace-nowrap shrink-0 ${
                        finding.status === 'LIMPIO EN CÓDIGO'
                          ? 'text-emerald-400'
                          : finding.status === 'PRIORITARIO'
                            ? 'text-rose-400'
                            : 'text-amber-300'
                      }`}
                    >
                      {finding.status}
                    </span>
                  </div>
                  <p className="text-xs text-white/70 leading-relaxed">{finding.summary}</p>
                </article>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 overflow-x-auto bg-[#07090e] border border-white/10 rounded-md p-4 space-y-3">
                <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-white">
                  Matriz de Proveedores y Dependencias (Qué Falta Comprobar)
                </h4>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] font-mono uppercase text-white/50">
                      <th className="py-2 pr-3 font-medium">Proveedor</th>
                      <th className="py-2 pr-3 font-medium">Función</th>
                      <th className="py-2 font-medium">Pendiente de Verificación</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {EXTERNAL_PROVIDER_AUDIT.map((row) => (
                      <tr key={row.provider}>
                        <td className="py-2 pr-3 font-mono text-[#00f0ff] whitespace-nowrap">
                          {row.provider}
                        </td>
                        <td className="py-2 pr-3 text-white/80">{row.role}</td>
                        <td className="py-2 text-white/65">{row.pendingCheck}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="lg:col-span-5 bg-[#07090e] border border-white/10 rounded-md p-4 space-y-3">
                <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-white">
                  Orden de Estabilización (Sin Ampliar Arquitectura)
                </h4>
                <ul className="space-y-2 text-xs text-white/75 leading-relaxed">
                  {STABILITY_AUDIT_2026_12_28.stabilizationOrder.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
