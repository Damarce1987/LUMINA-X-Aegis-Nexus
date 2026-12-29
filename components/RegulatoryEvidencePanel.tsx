'use client';

import React, { useMemo, useState } from 'react';
import {
  EDGE_TOPOLOGY_NODES,
  REGULATORY_EVIDENCE,
  REPORT_PDF_PATH,
  RegulatoryDomain,
} from '../lib/regulatory-data';
import { ExternalLink, FileText, Network, Scale, Search } from 'lucide-react';
import { HydrothermalRoadmapPanel } from './HydrothermalRoadmapPanel';

type FilterDomain = 'all' | RegulatoryDomain;

export function RegulatoryEvidencePanel() {
  const [selectedDomain, setSelectedDomain] = useState<FilterDomain>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showPdfEmbed, setShowPdfEmbed] = useState(false);

  const filteredEvidence = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return REGULATORY_EVIDENCE.filter((item) => {
      const matchesDomain = selectedDomain === 'all' || item.domain === selectedDomain;
      if (!matchesDomain) return false;
      if (!q) return true;
      return (
        item.normativeName.toLowerCase().includes(q) ||
        item.authority.toLowerCase().includes(q) ||
        item.jurisdiction.toLowerCase().includes(q) ||
        item.signalRelevance.toLowerCase().includes(q) ||
        item.mandatoryControl.toLowerCase().includes(q)
      );
    });
  }, [selectedDomain, searchTerm]);

  return (
    <div className="space-y-8">
      {/* 0. Regulación Paso a Paso y Futuro: Materias Primas y Vetas Hidrotermales */}
      <HydrothermalRoadmapPanel />

      {/* 1. Evidencias Regulatorias */}
      <section className="bg-white/[0.03] border border-white/10 rounded-lg p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-[#00f0ff] shrink-0" aria-hidden="true" />
              <h2 className="text-base font-semibold text-white tracking-tight">
                Matriz de Evidencias Regulatorias y Cumplimiento
              </h2>
            </div>
            <p className="text-xs text-white/60">
              Marcos jurídicos verificados aplicables a datos biométricos emocionales,
              neuroprivacidad, atribución de espectro y separación financiera.
            </p>
          </div>

          <div className="relative w-full lg:w-72">
            <Search
              className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar ley, autoridad o artículo..."
              aria-label="Buscar evidencia regulatoria"
              className="w-full bg-[#07090e] border border-white/15 rounded-md pl-9 pr-3 py-2 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#00f0ff]"
            />
          </div>
        </div>

        {/* Domain Filter Controls */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#07090e] border border-white/10 rounded-md w-fit">
          {(
            [
              { id: 'all', label: `Todas (${REGULATORY_EVIDENCE.length})` },
              { id: 'datos_emocionales', label: 'Datos Emocionales / Biométricos' },
              { id: 'neuroderechos', label: 'Neuroderechos' },
              { id: 'espectro', label: 'Espectro y Frecuencias' },
              { id: 'financiero', label: 'Separación Financiera' },
            ] as const
          ).map((filter) => (
            <button
              key={filter.id}
              type="button"
              onClick={() => setSelectedDomain(filter.id)}
              className={`px-3 py-1.5 rounded text-[11px] font-mono transition-colors whitespace-nowrap shrink-0 ${
                selectedDomain === filter.id
                  ? 'bg-[#00f0ff]/15 text-[#00f0ff]'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {/* Evidence Rows */}
        {filteredEvidence.length === 0 ? (
          <div className="bg-[#07090e] border border-white/10 rounded-md p-8 text-center">
            <p className="text-xs font-mono text-white/70">
              No se encontraron normas para los filtros actuales.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredEvidence.map((item) => (
              <article
                key={item.id}
                className="bg-[#07090e] border border-white/10 rounded-md p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-white/50">
                    <span className="text-[#00f0ff]">{item.domainLabel}</span>
                    <span>{item.jurisdiction}</span>
                  </div>

                  <h3 className="text-sm font-semibold text-white leading-snug">
                    {item.normativeName}
                  </h3>

                  <p className="text-[11px] font-mono text-white/60">
                    {item.authority} · {item.articlesOrScope}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-white/10 text-xs">
                  <div>
                    <span className="block text-[10px] font-mono uppercase tracking-wider text-white/40 mb-1">
                      Impacto sobre la Señal
                    </span>
                    <p className="text-white/75 leading-relaxed">{item.signalRelevance}</p>
                  </div>
                  <div>
                    <span className="block text-[10px] font-mono uppercase tracking-wider text-emerald-400/80 mb-1">
                      Control Obligatorio
                    </span>
                    <p className="text-white/85 leading-relaxed">{item.mandatoryControl}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 2. Topología de Antenas y Documento Probatorio PDF */}
      <section className="bg-white/[0.03] border border-white/10 rounded-lg p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Network className="w-4 h-4 text-[#00f0ff] shrink-0" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider">
                Topología de Antenas y Nodos de Borde (Reporte EtherPulse)
              </h3>
            </div>
            <p className="text-xs text-white/60">
              Referencias documentales del PDF adjunto (frecuencias como 44.82 THz o 7.83 Hz no
              están verificadas con instrumentación RF calibrada en esta app) · Titular: Jhoana
              Cabana (NIT 1042422227-1).
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowPdfEmbed((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/15 rounded text-[11px] font-mono text-white/90 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5 text-[#00f0ff]" aria-hidden="true" />
              <span>{showPdfEmbed ? 'Ocultar Visor PDF' : 'Ver PDF Integrado'}</span>
            </button>
            <a
              href={REPORT_PDF_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#00f0ff] text-[#050508] rounded text-[11px] font-mono font-bold hover:brightness-110 transition-all whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Abrir Archivo Original</span>
            </a>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[11px] font-mono uppercase text-white/50">
                <th className="py-2.5 pr-4 font-medium">Nodo Antena</th>
                <th className="py-2.5 pr-4 font-medium">Ubicación</th>
                <th className="py-2.5 pr-4 font-medium">Tipo</th>
                <th className="py-2.5 pr-4 font-medium">Frecuencia / Enlace</th>
                <th className="py-2.5 pr-4 font-medium text-right">Throughput</th>
                <th className="py-2.5 pr-4 font-medium text-right">Ping</th>
                <th className="py-2.5 font-medium text-right">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {EDGE_TOPOLOGY_NODES.map((node) => (
                <tr key={node.node} className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-3 pr-4 font-medium text-white">{node.node}</td>
                  <td className="py-3 pr-4 text-white/70">{node.location}</td>
                  <td className="py-3 pr-4 font-mono text-[11px] text-white/50">{node.type}</td>
                  <td className="py-3 pr-4 font-mono text-[#00f0ff]">{node.frequency}</td>
                  <td className="py-3 pr-4 font-mono tabular-nums text-right text-white/90">
                    {node.throughput}
                  </td>
                  <td className="py-3 pr-4 font-mono tabular-nums text-right text-white/75">
                    {node.ping}
                  </td>
                  <td className="py-3 font-mono text-[11px] text-emerald-400 text-right whitespace-nowrap">
                    {node.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {showPdfEmbed && (
          <div className="pt-4 border-t border-white/10">
            <iframe
              src={REPORT_PDF_PATH}
              title="Reporte Lumina EtherPulse"
              className="w-full h-[540px] rounded-md border border-white/15 bg-white"
            />
          </div>
        )}
      </section>
    </div>
  );
}
