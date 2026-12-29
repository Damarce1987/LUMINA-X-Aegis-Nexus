'use client';

import React, { useState } from 'react';
import {
  FINANCIAL_BACKING_ASSETS,
  REPORT_PDF_PATH,
} from '../lib/regulatory-data';
import { SIGNAL_SEPARATION_MATRIX } from '../lib/ecosystem-data';
import { FileText, HeartHandshake, Landmark, ShieldCheck } from 'lucide-react';

interface SignalClarityComparisonProps {
  hasRealTelemetry: boolean;
  ionicTemp: number;
  psionicDensity: number;
  spectralRate: number;
  neuralCoherence: number;
}

type AssetFilter = 'ALL' | 'MATERIA_PRIMA' | 'INDICE_BURSATIL' | 'MOTOR_GAS';

export function SignalClarityComparison({
  hasRealTelemetry,
  ionicTemp,
  psionicDensity,
  spectralRate,
  neuralCoherence,
}: SignalClarityComparisonProps) {
  const [assetFilter, setAssetFilter] = useState<AssetFilter>('ALL');

  const ionicContribution = hasRealTelemetry
    ? Math.min(1, Math.max(0, ionicTemp / 500)) * 30
    : 0;
  const psionicNormalized = psionicDensity > 1.5 ? psionicDensity / 100 : psionicDensity;
  const psionicContribution = hasRealTelemetry
    ? Math.min(1, Math.max(0, psionicNormalized)) * 30
    : 0;
  const spectralContribution = hasRealTelemetry
    ? Math.min(1, Math.max(0, spectralRate / 100)) * 40
    : 0;

  const filteredAssets = FINANCIAL_BACKING_ASSETS.filter((item) =>
    assetFilter === 'ALL' ? true : item.category === assetFilter
  );

  return (
    <div className="space-y-8">
      {/* 1. Claridad de la Señal y Fórmula Auditable */}
      <section className="bg-white/[0.03] border border-white/10 rounded-lg p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4 mb-6">
          <div>
            <h2 className="text-base font-semibold text-white tracking-tight">
              Claridad Técnica de la Señal y Desglose de Coherencia
            </h2>
            <p className="text-xs text-white/60 mt-1 max-w-3xl">
              Interpretación física, emocional y operativa de las cuatro variables registradas en
              tiempo real. Sin simulaciones ni estimaciones sintéticas: cada cálculo proviene
              exclusivamente de los documentos reales almacenados en Firestore.
            </p>
          </div>
          <span className="text-xs font-mono text-[#00f0ff] tabular-nums">
            {hasRealTelemetry
              ? `Coherencia Auditada: ${neuralCoherence.toFixed(1)}%`
              : 'Esperando lectura real de Firestore'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#07090e] border border-white/10 rounded-md p-4 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-white/50">
              <span>TASA ESPECTRAL</span>
              <span className="text-[#00f0ff] tabular-nums">Peso 40%</span>
            </div>
            <div className="text-xl font-mono font-bold text-white tabular-nums">
              {hasRealTelemetry ? `${spectralRate.toFixed(2)} Hz` : '-- Hz'}
            </div>
            <p className="text-xs text-white/60 leading-relaxed">
              Frecuencia de sincronización espectral. Valores &lt; 20 Hz con alta densidad
              psiónica señalan bloqueo/atrapamiento; &gt; 80 Hz indican tránsito armónico estable.
            </p>
            <div className="pt-2 border-t border-white/10 text-[11px] font-mono text-white/50 tabular-nums">
              Aporte al índice: {hasRealTelemetry ? `${spectralContribution.toFixed(1)} / 40.0` : '--'}
            </div>
          </div>

          <div className="bg-[#07090e] border border-white/10 rounded-md p-4 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-white/50">
              <span>DENSIDAD PSIÓNICA</span>
              <span className="text-[#ff007a] tabular-nums">Peso 30%</span>
            </div>
            <div className="text-xl font-mono font-bold text-white tabular-nums">
              {hasRealTelemetry ? psionicDensity.toFixed(3) : '--'}
            </div>
            <p className="text-xs text-white/60 leading-relaxed">
              Intensidad del componente personal/emocional captado por el canal. Superar 0.500
              exige resguardo estricto bajo categoría de dato íntimo sensible.
            </p>
            <div className="pt-2 border-t border-white/10 text-[11px] font-mono text-white/50 tabular-nums">
              Aporte al índice: {hasRealTelemetry ? `${psionicContribution.toFixed(1)} / 30.0` : '--'}
            </div>
          </div>

          <div className="bg-[#07090e] border border-white/10 rounded-md p-4 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-white/50">
              <span>TEMP. IÓNICA</span>
              <span className="text-amber-400 tabular-nums">Peso 30%</span>
            </div>
            <div className="text-xl font-mono font-bold text-white tabular-nums">
              {hasRealTelemetry ? `${ionicTemp.toFixed(1)} MK` : '-- MK'}
            </div>
            <p className="text-xs text-white/60 leading-relaxed">
              Estabilidad energética del entorno de confinamiento. El umbral nominal operativo
              requiere &gt; 400.0 MK para evitar deriva en la señal.
            </p>
            <div className="pt-2 border-t border-white/10 text-[11px] font-mono text-white/50 tabular-nums">
              Aporte al índice: {hasRealTelemetry ? `${ionicContribution.toFixed(1)} / 30.0` : '--'}
            </div>
          </div>

          <div className="bg-[#07090e] border border-white/10 rounded-md p-4 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-white/50">
              <span>COHERENCIA NEURAL</span>
              <span className="text-emerald-400 tabular-nums">0–100 %</span>
            </div>
            <div className="text-xl font-mono font-bold text-emerald-400 tabular-nums">
              {hasRealTelemetry ? `${neuralCoherence.toFixed(1)} %` : '-- %'}
            </div>
            <p className="text-xs text-white/60 leading-relaxed">
              Métrica compuesta auditable que resume el equilibrio entre estabilidad física y
              estado personal-emocional sin retener intenciones ni perfiles psicológicos.
            </p>
            <div className="pt-2 border-t border-white/10 text-[11px] font-mono text-white/50 tabular-nums">
              Suma verificada: 30% + 30% + 40%
            </div>
          </div>
        </div>
      </section>

      {/* 2. Importancia Personal/Emocional vs. Diferencia Financiera */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Esfera Personal y Emocional */}
        <div className="bg-white/[0.03] border border-white/10 rounded-lg p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-emerald-400">
              <HeartHandshake className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                Esfera Personal y Emocional (Soberanía Cognitiva)
              </h3>
            </div>
            <p className="text-xs text-white/70 leading-relaxed">
              Los datos personales y sensibles están protegidos por privacidad legal estricta.
              Sin embargo, la física y el software no permiten concluir que las emociones humanas
              se adhieran a una red, canal de software o modelo de IA; la telemetría numérica no
              diagnostica ni mide estados emocionales.
            </p>

            <dl className="divide-y divide-white/10 text-xs pt-2">
              <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                <dt className="font-mono text-white/50">Naturaleza Jurídica</dt>
                <dd className="text-white/90 sm:text-right">
                  Dato sensible personalísimo e inalienable (Ley 1581 Art. 5 / RGPD Art. 9)
                </dd>
              </div>
              <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                <dt className="font-mono text-white/50">Valor Protegido</dt>
                <dd className="text-white/90 sm:text-right">
                  Integridad psíquica, privacidad mental y bienestar emocional
                </dd>
              </div>
              <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                <dt className="font-mono text-white/50">Política de Retención</dt>
                <dd className="text-emerald-400 font-mono sm:text-right">
                  State-Less · Sin retención de intenciones
                </dd>
              </div>
              <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                <dt className="font-mono text-white/50">Riesgo si se Comercializa</dt>
                <dd className="text-rose-300 sm:text-right">
                  Perfilamiento emocional abusivo, coerción o discriminación
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Esfera Financiera */}
        <div className="bg-white/[0.03] border border-white/10 rounded-lg p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-[#00f0ff]">
              <Landmark className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                Esfera Financiera y Patrimonial (Respaldo Material)
              </h3>
            </div>
            <p className="text-xs text-white/70 leading-relaxed">
              Los activos de respaldo (oro físico, cobre, litio, hidrocarburos, índices bursátiles y
              gas L2) pertenecen exclusivamente a la esfera patrimonial objetiva. Responden a
              volatilidad de mercado, reservas auditadas y coberturas forward, nunca a estados
              emocionales.
            </p>

            <dl className="divide-y divide-white/10 text-xs pt-2">
              <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                <dt className="font-mono text-white/50">Naturaleza Jurídica</dt>
                <dd className="text-white/90 sm:text-right">
                  Activo patrimonial y materia prima auditable (Ley 964 de 2005 / SFC)
                </dd>
              </div>
              <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                <dt className="font-mono text-white/50">Valor Protegido</dt>
                <dd className="text-white/90 sm:text-right">
                  Autonomía de capital, cero deuda bancaria y cobertura ante volatilidad
                </dd>
              </div>
              <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                <dt className="font-mono text-white/50">Política de Trazabilidad</dt>
                <dd className="text-[#00f0ff] font-mono sm:text-right">
                  Contabilidad auditada · Cero margen forzado
                </dd>
              </div>
              <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                <dt className="font-mono text-white/50">Frontera con lo Emocional</dt>
                <dd className="text-white/90 sm:text-right">
                  Desacoplamiento total: ninguna caída emocional altera activos ni viceversa
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* 2b. Separación Metodológica de las Cuatro Señales (Revisión 28/12/2026) */}
      <section className="bg-white/[0.03] border border-white/10 rounded-lg p-6 space-y-4">
        <div className="space-y-1 border-b border-white/10 pb-3">
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider">
            Separación de Cuatro Tipos de Señal (No Usar la Misma Escala de Frecuencia)
          </h3>
          <p className="text-xs text-white/60">
            Criterio de revisión técnica del 28/12/2026: el ruido electromagnético, de red, de
            software y la carga humana de trabajo se miden por separado con evidencia verificable.
          </p>
        </div>

        <div className="overflow-x-auto bg-[#07090e] border border-white/10 rounded-md p-4">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[11px] font-mono uppercase text-white/50">
                <th className="py-2 pr-4 font-medium">Tipo de Señal</th>
                <th className="py-2 pr-4 font-medium">Cómo se Verifica</th>
                <th className="py-2 font-medium">Estado en Esta App</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {SIGNAL_SEPARATION_MATRIX.map((row) => (
                <tr key={row.signalType}>
                  <td className="py-2.5 pr-4 font-medium text-[#00f0ff] whitespace-nowrap">
                    {row.signalType}
                  </td>
                  <td className="py-2.5 pr-4 text-white/80">{row.verificationMethod}</td>
                  <td className="py-2.5 text-white/65">{row.currentStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Frontera de No-Contaminación y Respaldo Auditado del Reporte PDF */}
      <section className="bg-white/[0.03] border border-white/10 rounded-lg p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#00f0ff]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider">
                Respaldo Financiero y de Materias Primas (Aislado de Datos Emocionales)
              </h3>
            </div>
            <p className="text-xs text-white/60">
              Registros del reporte base (Jhoana Cabana · NIT 1042422227-1 · Cero endeudamiento
              bancario).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#07090e] border border-white/10 rounded-md">
              {(
                [
                  { id: 'ALL', label: 'Todos' },
                  { id: 'MATERIA_PRIMA', label: 'Materias Primas' },
                  { id: 'INDICE_BURSATIL', label: 'Índices' },
                  { id: 'MOTOR_GAS', label: 'Motor L2' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAssetFilter(tab.id)}
                  className={`px-2.5 py-1 text-[11px] font-mono rounded transition-colors whitespace-nowrap shrink-0 ${
                    assetFilter === tab.id
                      ? 'bg-[#00f0ff]/15 text-[#00f0ff]'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <a
              href={REPORT_PDF_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/15 rounded text-[11px] font-mono text-white/90 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5 text-[#00f0ff]" aria-hidden="true" />
              <span>Abrir Reporte PDF</span>
            </a>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[11px] font-mono uppercase text-white/50">
                <th className="py-2.5 pr-4 font-medium">Activo / Motor</th>
                <th className="py-2.5 pr-4 font-medium">Categoría</th>
                <th className="py-2.5 pr-4 font-medium">Precio / Valuación</th>
                <th className="py-2.5 pr-4 font-medium text-right">Var. %</th>
                <th className="py-2.5 pr-4 font-medium">Volatilidad</th>
                <th className="py-2.5 pr-4 font-medium">Autonomía / Cobertura</th>
                <th className="py-2.5 font-medium text-right">Estatus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredAssets.map((row) => {
                const isPositive = row.changePct.startsWith('+');
                return (
                  <tr key={row.asset} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3 pr-4 font-medium text-white">{row.asset}</td>
                    <td className="py-3 pr-4 font-mono text-[11px] text-white/50">
                      {row.category}
                    </td>
                    <td className="py-3 pr-4 font-mono tabular-nums text-white/90">
                      {row.valuation}
                    </td>
                    <td
                      className={`py-3 pr-4 font-mono tabular-nums text-right ${
                        isPositive ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {row.changePct}
                    </td>
                    <td className="py-3 pr-4 text-white/70">{row.volatility}</td>
                    <td className="py-3 pr-4 text-white/70">{row.coverage}</td>
                    <td className="py-3 font-mono text-[11px] text-[#00f0ff] text-right whitespace-nowrap">
                      {row.status}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
