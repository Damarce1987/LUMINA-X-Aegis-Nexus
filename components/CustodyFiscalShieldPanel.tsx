'use client';

import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AGENT_CONSENSUS,
  ANM_REGISTRATION_STATUS,
  DIAN_CREDENTIALS,
  NI43101_PREVALIDATION,
  PERIMETER_RINGS,
  SECURITY_ARCHITECTURES,
  SOURCE_DOCUMENTS,
  SOVEREIGN_ASSETS,
  USD_COP_REFERENCE_RATE,
  VAULT_ALLOCATION_SPEC,
} from '../lib/ecosystem-data';
import {
  AlertTriangle,
  ExternalLink,
  FileSpreadsheet,
  FolderOpen,
  Landmark,
  Pickaxe,
  Shield,
  Vault,
} from 'lucide-react';

type AssetCategoryFilter = 'all' | 'token' | 'rwa' | 'fx';

export function CustodyFiscalShieldPanel() {
  const [vaultCapitalM, setVaultCapitalM] = useState<number>(22994.55);
  const [currencyMode, setCurrencyMode] = useState<'USD' | 'COP'>('USD');
  const [assetCategory, setAssetCategory] = useState<AssetCategoryFilter>('all');

  const niTotalValueUsd = useMemo(
    () => NI43101_PREVALIDATION.metals.reduce((acc, m) => acc + m.valueUsd, 0),
    []
  );

  const computedVaults = useMemo(() => {
    const isBaseline = Math.abs(vaultCapitalM - 22994.55) < 0.005;
    return VAULT_ALLOCATION_SPEC.map((v) => {
      const amountUsdM = isBaseline
        ? v.baselineMillionsUsd
        : Number(((vaultCapitalM * v.percentage) / 100).toFixed(2));
      const amountCopM = Number((amountUsdM * USD_COP_REFERENCE_RATE).toFixed(2));
      return {
        ...v,
        amountUsdM,
        amountCopM,
      };
    });
  }, [vaultCapitalM]);

  const filteredSovereignAssets = useMemo(
    () =>
      SOVEREIGN_ASSETS.filter((item) =>
        assetCategory === 'all' ? true : item.category === assetCategory
      ),
    [assetCategory]
  );

  const formatMoney = (usdAmount: number, isFx = false) => {
    if (isFx) {
      return `$${usdAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} COP`;
    }
    if (currencyMode === 'COP') {
      return `COP $${(usdAmount * USD_COP_REFERENCE_RATE).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    }
    return `$${usdAmount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} USD`;
  };

  return (
    <div className="space-y-8">
      {/* 1. Prevalidación NI 43-101 & Trazabilidad ALS */}
      <section className="bg-white/[0.03] border border-white/10 rounded-lg p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Pickaxe className="w-4 h-4 text-[#00f0ff] shrink-0" aria-hidden="true" />
              <h2 className="text-base font-semibold text-white tracking-tight">
                Prevalidación Mineral NI 43-101 · {NI43101_PREVALIDATION.project}
              </h2>
            </div>
            <p className="text-xs font-mono text-white/60">
              Jurisdicción: {NI43101_PREVALIDATION.jurisdiction} · Lab:{' '}
              {NI43101_PREVALIDATION.labCertificate} · Lote: {NI43101_PREVALIDATION.batchId}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs font-mono text-emerald-400 tabular-nums">
              Readiness NI 43-101: {NI43101_PREVALIDATION.readinessPct}%
            </span>
            <a
              href="/assets/aistudio/LuminaX_NI43-101_LMX-MIN-2026-0001__1__85b99c37.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/15 rounded text-[11px] font-mono text-white/90 hover:bg-white/10 whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#00f0ff]" aria-hidden="true" />
              <span>Abrir Certificado PDF</span>
            </a>
          </div>
        </div>

        {/* Technical Metadata Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono bg-[#07090e] border border-white/10 rounded-md p-4">
          <div>
            <span className="block text-[10px] uppercase text-white/45">Método Analítico</span>
            <span className="text-white/90">{NI43101_PREVALIDATION.method}</span>
          </div>
          <div>
            <span className="block text-[10px] uppercase text-white/45">Firma Prevalidación</span>
            <span className="text-[#00f0ff] break-all">
              {NI43101_PREVALIDATION.prevalidationSignature}
            </span>
          </div>
          <div>
            <span className="block text-[10px] uppercase text-white/45">Hash SHA-256 Verificado</span>
            <span className="text-white/75 break-all">{NI43101_PREVALIDATION.sha256}</span>
          </div>
        </div>

        {/* 6 Metals Table */}
        <div className="overflow-x-auto bg-[#07090e] border border-white/10 rounded-md p-4">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[11px] font-mono uppercase text-white/50">
                <th className="py-2 pr-4 font-medium">Metal</th>
                <th className="py-2 pr-4 font-medium text-right">Ley</th>
                <th className="py-2 pr-4 font-medium text-right">Recup. %</th>
                <th className="py-2 pr-4 font-medium text-right">Contenido Recup.</th>
                <th className="py-2 pr-4 font-medium text-right">Spot Ref. USD</th>
                <th className="py-2 font-medium text-right">Valor Bruto Ref. (USD)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {NI43101_PREVALIDATION.metals.map((m) => (
                <tr key={m.metal} className="hover:bg-white/[0.02]">
                  <td className="py-2.5 pr-4 font-medium text-white">{m.metal}</td>
                  <td className="py-2.5 pr-4 font-mono tabular-nums text-right text-white/80">
                    {m.grade}
                  </td>
                  <td className="py-2.5 pr-4 font-mono tabular-nums text-right text-[#00f0ff]">
                    {m.recoveryPct}%
                  </td>
                  <td className="py-2.5 pr-4 font-mono tabular-nums text-right text-white/80">
                    {m.recoveredContent}
                  </td>
                  <td className="py-2.5 pr-4 font-mono tabular-nums text-right text-white/75">
                    {m.spotUsd}
                  </td>
                  <td className="py-2.5 font-mono tabular-nums text-right text-emerald-400">
                    {m.valueFormatted}
                  </td>
                </tr>
              ))}
              <tr className="border-t border-white/20 bg-white/[0.02]">
                <td colSpan={5} className="py-2.5 pr-4 font-mono text-right text-white/80">
                  Total Contenido Recuperable Prevalidado (Lote ALS-MDE-2026-86933-B04)
                </td>
                <td className="py-2.5 font-mono tabular-nums text-right font-bold text-white">
                  ${niTotalValueUsd.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Chained Events + Mandatory QP/CP Technical Notice */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-6 bg-[#07090e] border border-white/10 rounded-md p-4 space-y-2">
            <span className="block text-[11px] font-mono uppercase text-white/50">
              Eventos Encadenados de Prevalidación
            </span>
            {NI43101_PREVALIDATION.auditEvents.map((ev) => (
              <div
                key={ev.eventId}
                className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono border-t border-white/10 pt-2"
              >
                <span className="text-[#00f0ff]">{ev.eventId}</span>
                <span className="text-white/75">{ev.action}</span>
                <span className="text-white/50 tabular-nums">{ev.timestamp}</span>
                <span className="text-white/50">{ev.chainedHash}</span>
              </div>
            ))}
          </div>

          <div className="lg:col-span-6 bg-amber-950/20 border border-amber-500/35 rounded-md p-4 flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" aria-hidden="true" />
            <p className="text-xs text-amber-100/90 leading-relaxed">
              {NI43101_PREVALIDATION.technicalDisclaimer}
            </p>
          </div>
        </div>
      </section>

      {/* 2. Matriz Determinística de las 4 Bóvedas & Referencia RWA Sovereign Engine */}
      <section className="bg-white/[0.03] border border-white/10 rounded-lg p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Vault className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <h3 className="text-base font-semibold text-white tracking-tight">
                Matriz Determinística de las 4 Bóvedas y Suelo RWA (50 / 25 / 15 / 10)
              </h3>
            </div>
            <p className="text-xs text-white/60">
              Segregación fija de capital: 50% Bóveda Familiar inembargable fuera de riesgo comercial.
              Cálculo determinístico sin ticks aleatorios sintéticos.
            </p>
          </div>

          <a
            href="/assets/aistudio/Ticker_Board_RWA_Lumina_Sovereign_Engine_c4681b5e.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/15 rounded text-[11px] font-mono text-white/90 hover:bg-white/10 whitespace-nowrap shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#00f0ff]" aria-hidden="true" />
            <span>Abrir Tablero HTML Original</span>
          </a>
        </div>

        {/* Deterministic Vault Calculator Controls */}
        <div className="bg-[#07090e] border border-white/10 rounded-md p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <label className="md:col-span-6 space-y-1.5 text-xs font-mono">
              <span className="text-white/70 block">
                Capital Colateral o Flujo a Segregar (Millones USD)
              </span>
              <input
                type="range"
                min={1}
                max={30000}
                step={0.05}
                value={Math.min(30000, Math.max(1, vaultCapitalM))}
                onChange={(e) => setVaultCapitalM(Number(e.target.value))}
                className="w-full accent-[#00f0ff] cursor-pointer"
              />
            </label>

            <label className="md:col-span-3 space-y-1.5 text-xs font-mono">
              <span className="text-white/70 block">Monto Exacto (M USD)</span>
              <input
                type="number"
                min={0.1}
                step={0.01}
                value={vaultCapitalM}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val) && val > 0) setVaultCapitalM(val);
                }}
                className="w-full bg-[#050508] border border-white/15 rounded px-3 py-2 text-white font-mono tabular-nums focus:outline-none focus:border-[#00f0ff]"
              />
            </label>

            <div className="md:col-span-3 flex items-center gap-1 p-1 bg-[#050508] border border-white/10 rounded-md">
              {(['USD', 'COP'] as const).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => setCurrencyMode(curr)}
                  className={`flex-1 px-3 py-2 rounded text-[11px] font-mono transition-colors whitespace-nowrap ${
                    currencyMode === curr
                      ? 'bg-[#00f0ff] text-[#050508] font-bold'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  {curr}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { label: 'Suelo Colateral ($22,994.55M)', val: 22994.55 },
              { label: 'Flujo Mensual Ledger ($18.49M)', val: 18.49 },
              { label: 'Ronda Relámpago ($1.20M)', val: 1.2 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setVaultCapitalM(preset.val)}
                className={`px-3 py-1.5 rounded text-[11px] font-mono border transition-colors whitespace-nowrap shrink-0 ${
                  Math.abs(vaultCapitalM - preset.val) < 0.02
                    ? 'bg-[#00f0ff]/15 border-[#00f0ff] text-[#00f0ff]'
                    : 'bg-white/[0.02] border-white/15 text-white/75 hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {computedVaults.map((vault) => (
              <article
                key={vault.id}
                className="bg-[#07090e] border border-white/10 rounded-md p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-white/65">{vault.name}</span>
                  <span className="text-[#00f0ff] font-bold tabular-nums">{vault.percentage}%</span>
                </div>
                <div className="text-xl font-mono font-bold text-white tabular-nums">
                  ${vault.amountUsdM.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                  M USD
                </div>
                <div className="text-[11px] font-mono text-white/50 tabular-nums">
                  COP ${vault.amountCopM.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                  M
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${vault.percentage}%`, backgroundColor: vault.colorHex }}
                  />
                </div>
                <p className="text-xs text-white/65 leading-relaxed">{vault.purpose}</p>
              </article>
            ))}
          </div>

          <div className="lg:col-span-5 bg-[#07090e] border border-white/10 rounded-md p-4 space-y-3">
            <span className="block text-xs font-mono font-semibold text-white/80">
              Asignación Determinística (M USD)
            </span>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={computedVaults}
                  layout="vertical"
                  margin={{ top: 8, right: 18, left: 10, bottom: 8 }}
                >
                  <CartesianGrid stroke="rgba(255,255,255,0.08)" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fill: '#94a3b8', fontSize: 10, fontFamily: 'var(--font-mono)' }}
                  />
                  <YAxis
                    dataKey="percentage"
                    type="category"
                    width={46}
                    tickFormatter={(val) => `${val}%`}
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
                    formatter={(val: unknown) => [
                      `$${Number(val).toLocaleString('en-US', { minimumFractionDigits: 2 })}M USD`,
                      'Asignación',
                    ]}
                  />
                  <Bar dataKey="amountUsdM" radius={[0, 4, 4, 0]}>
                    {computedVaults.map((v) => (
                      <Cell key={v.id} fill={v.colorHex} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* 10 Sovereign Engine Reference Layers */}
        <div className="space-y-3 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-white/80">
              Catálogo de Capas Tokenómicas y Colateral RWA (Valores de Referencia Documentados)
            </h4>
            <div className="flex items-center gap-1 p-1 bg-[#07090e] border border-white/10 rounded-md">
              {(
                [
                  { id: 'all', label: 'Todos (10)' },
                  { id: 'token', label: 'Tokenómica (5)' },
                  { id: 'rwa', label: 'Colateral RWA (4)' },
                  { id: 'fx', label: 'FX (1)' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setAssetCategory(cat.id)}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors whitespace-nowrap shrink-0 ${
                    assetCategory === cat.id
                      ? 'bg-[#00f0ff]/15 text-[#00f0ff]'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto bg-[#07090e] border border-white/10 rounded-md p-4">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[11px] font-mono uppercase text-white/50">
                  <th className="py-2 pr-3 font-medium">Activo / Capa</th>
                  <th className="py-2 pr-3 font-medium text-right">Ref. Base</th>
                  <th className="py-2 pr-3 font-medium text-right">Suelo Ref.</th>
                  <th className="py-2 pr-3 font-medium">Respaldo Auditado</th>
                  <th className="py-2 pr-3 font-medium">Estándar</th>
                  <th className="py-2 font-medium text-right">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filteredSovereignAssets.map((a) => (
                  <tr key={a.id} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-white">
                        <span className="font-mono text-[#00f0ff]">{a.symbol}</span> · {a.name}
                      </div>
                      <div className="text-[11px] text-white/50">{a.layer}</div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-right text-white">
                      {formatMoney(a.referenceSpotUsd, a.category === 'fx')}
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-right text-white/75">
                      {formatMoney(a.collateralFloorUsd, a.category === 'fx')}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-white/80">{a.backingLabel}</td>
                    <td className="py-2.5 pr-3 text-white/65">{a.standard}</td>
                    <td className="py-2.5 font-mono text-[11px] text-amber-300 text-right whitespace-nowrap">
                      {a.oracleState}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 3. Estado Real de Trámites Oficiales: DIAN Software Propio y ANM AnnA Minería */}
      <section className="bg-white/[0.03] border border-white/10 rounded-lg p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Landmark className="w-4 h-4 text-[#00f0ff] shrink-0" aria-hidden="true" />
              <h3 className="text-base font-semibold text-white tracking-tight">
                Estado Real de Trámites: DIAN Software Propio y ANM AnnA Minería
              </h3>
            </div>
            <p className="text-xs text-white/60">
              Conciliado con correos oficiales recibidos en diciembre de 2026 (sin almacenar PIN,
              contraseñas temporales ni certificados .p12/.pfx).
            </p>
          </div>
          <a
            href="/assets/aistudio/DIAN_Software_Propio_Credenciales_1796946848668_a8adfe37.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/15 rounded text-[11px] font-mono text-white/90 hover:bg-white/10 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#00f0ff]" aria-hidden="true" />
            <span>Ver PDF Histórico (Ref.)</span>
          </a>
        </div>

        <div className="bg-amber-950/20 border border-amber-500/35 rounded-md p-3.5 flex items-start gap-2.5 text-xs text-amber-100/90">
          <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" aria-hidden="true" />
          <span>{DIAN_CREDENTIALS.pdfDiscrepancyNote}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <dl className="bg-[#07090e] border border-white/10 rounded-md p-4 divide-y divide-white/10 text-xs">
            <div className="py-2 flex justify-between gap-4">
              <dt className="font-mono text-white/50">DIAN — Emisor</dt>
              <dd className="text-white text-right font-medium">{DIAN_CREDENTIALS.emitterName}</dd>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <dt className="font-mono text-white/50">NIT / Matrícula Mercantil</dt>
              <dd className="font-mono text-white text-right tabular-nums">
                {DIAN_CREDENTIALS.nit} · Mat. {DIAN_CREDENTIALS.mercantileRegistration}
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <dt className="font-mono text-white/50">Remitente Oficial</dt>
              <dd className="font-mono text-[#00f0ff] text-right">
                {DIAN_CREDENTIALS.officialEmailSender}
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <dt className="font-mono text-white/50">Estado Real</dt>
              <dd className="font-mono text-amber-300 text-right">
                {DIAN_CREDENTIALS.approvalStatus}
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <dt className="font-mono text-white/50">Set de Pruebas / Entorno</dt>
              <dd className="font-mono text-white/75 text-right">
                {DIAN_CREDENTIALS.connectionEnv}
              </dd>
            </div>
          </dl>

          <dl className="bg-[#07090e] border border-white/10 rounded-md p-4 divide-y divide-white/10 text-xs">
            <div className="py-2 flex justify-between gap-4">
              <dt className="font-mono text-white/50">Entidad Minera</dt>
              <dd className="text-white text-right font-medium">{ANM_REGISTRATION_STATUS.entity}</dd>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <dt className="font-mono text-white/50">Evento / Usuario (Client ID)</dt>
              <dd className="font-mono text-[#00f0ff] text-right tabular-nums">
                Evento {ANM_REGISTRATION_STATUS.eventId} · ID {ANM_REGISTRATION_STATUS.clientId}
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <dt className="font-mono text-white/50">Fecha de Registro</dt>
              <dd className="font-mono text-white/80 text-right tabular-nums">
                {ANM_REGISTRATION_STATUS.registeredAt}
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <dt className="font-mono text-white/50">Estado de la Cuenta</dt>
              <dd className="font-mono text-amber-300 text-right">
                {ANM_REGISTRATION_STATUS.status}
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <dt className="font-mono text-white/50">Resguardo</dt>
              <dd className="text-white/70 text-right">
                Sin contraseñas almacenadas · Activar en anm.gov.co
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* 4. Arquitectura de Seguridad y Blindaje (Sentinel Core + Ágora-Blindaje + 3 Anillos) */}
      <section className="bg-white/[0.03] border border-white/10 rounded-lg p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#00f0ff] shrink-0" aria-hidden="true" />
              <h3 className="text-base font-semibold text-white tracking-tight">
                Arquitectura de Blindaje Soberano (Sentinel Core, Ágora-Blindaje y 3 Anillos)
              </h3>
            </div>
            <p className="text-xs text-white/60">
              Contención perimetral en kernel eBPF, saneamiento LangSec, memoria volátil sin
              retención de intenciones y consenso de agentes auditores.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {SECURITY_ARCHITECTURES.map((arch) => (
            <article
              key={arch.id}
              className="bg-[#07090e] border border-white/10 rounded-md p-5 space-y-4"
            >
              <div>
                <h4 className="text-sm font-semibold text-white">{arch.title}</h4>
                <p className="text-xs text-white/60 mt-1">{arch.subtitle}</p>
              </div>

              <div className="space-y-1.5 border-t border-white/10 pt-3">
                <span className="block text-[10px] font-mono uppercase text-[#00f0ff]">
                  Stack Tecnológico
                </span>
                <dl className="space-y-1 text-xs">
                  {arch.stack.map((item) => (
                    <div key={item.layer} className="flex justify-between gap-3">
                      <dt className="font-mono text-white/50">{item.layer}</dt>
                      <dd className="text-white/85 text-right">{item.detail}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="space-y-1.5 border-t border-white/10 pt-3">
                <span className="block text-[10px] font-mono uppercase text-emerald-400">
                  Capacidades Clave y Arquitectura
                </span>
                <p className="text-xs text-white/75 leading-relaxed">{arch.architectureSummary}</p>
                <ul className="space-y-1 text-xs text-white/65 list-disc pl-4">
                  {arch.coreFeatures.map((feat) => (
                    <li key={feat}>{feat}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1.5 border-t border-white/10 pt-3">
                <span className="block text-[10px] font-mono uppercase text-white/50">
                  Hoja de Ruta de Implementación
                </span>
                <ul className="space-y-1 text-[11px] font-mono text-white/70">
                  {arch.roadmap.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>

        {/* 3 Rings + 4 Agent Consensus */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            <span className="block text-xs font-mono uppercase tracking-wider text-white/65">
              3 Anillos de Contención Perimetral (Sovereign Engine)
            </span>
            {PERIMETER_RINGS.map((ring) => (
              <div
                key={ring.ring}
                className="bg-[#07090e] border border-white/10 rounded-md p-3.5 space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-white">{ring.ring}</span>
                  <span className="font-mono text-[#00f0ff]">{ring.metric}</span>
                </div>
                <p className="text-xs text-white/65">{ring.description}</p>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 space-y-3">
            <span className="block text-xs font-mono uppercase tracking-wider text-white/65">
              Consenso de Agentes Auditores (Control Humano Central)
            </span>
            <div className="bg-[#07090e] border border-white/10 rounded-md divide-y divide-white/10">
              {AGENT_CONSENSUS.map((ag) => (
                <div key={ag.agent} className="p-3.5 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <div className="font-mono font-semibold text-white">{ag.agent}</div>
                    <div className="text-white/60 mt-0.5">{ag.role}</div>
                  </div>
                  <span className="font-mono text-[11px] text-emerald-400 whitespace-nowrap shrink-0">
                    {ag.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Repositorio Verificado de Documentos Fuente */}
      <section className="bg-white/[0.03] border border-white/10 rounded-lg p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <FolderOpen className="w-4 h-4 text-[#00f0ff] shrink-0" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider">
            Bóveda de Fuentes Documentales Integradas ({SOURCE_DOCUMENTS.length} Archivos)
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SOURCE_DOCUMENTS.map((doc) => (
            <article
              key={doc.id}
              className="bg-[#07090e] border border-white/10 rounded-md p-4 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-white/50">
                  <span className="text-[#00f0ff]">{doc.category}</span>
                  <span>
                    {doc.fileType} · {doc.dateLabel}
                  </span>
                </div>
                <h4 className="text-xs font-semibold text-white leading-snug">{doc.title}</h4>
                <p className="text-xs text-white/65 leading-relaxed">{doc.summary}</p>
              </div>
              <a
                href={doc.filePath}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/15 rounded text-[11px] font-mono text-white/90 hover:bg-white/10 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#00f0ff]" aria-hidden="true" />
                <span>Abrir Fuente {doc.fileType}</span>
              </a>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
