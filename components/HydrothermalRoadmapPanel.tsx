'use client';

import React, { useState } from 'react';
import {
  HYDROTHERMAL_REGULATORY_ROADMAP,
  HydrothermalRoadmapStep,
} from '../lib/regulatory-data';
import { Compass, Layers } from 'lucide-react';

type HorizonFilter = 'all' | 'actual' | 'futuro';

export function HydrothermalRoadmapPanel() {
  const [horizonFilter, setHorizonFilter] = useState<HorizonFilter>('all');
  const [selectedStepNumber, setSelectedStepNumber] = useState<number>(1);

  const visibleSteps = HYDROTHERMAL_REGULATORY_ROADMAP.filter((step) =>
    horizonFilter === 'all' ? true : step.horizon === horizonFilter
  );

  const activeStep: HydrothermalRoadmapStep =
    visibleSteps.find((s) => s.stepNumber === selectedStepNumber) ??
    visibleSteps[0] ??
    HYDROTHERMAL_REGULATORY_ROADMAP[0];

  return (
    <section
      aria-label="Regulación paso a paso y futuro para materias primas y vetas hidrotermales"
      className="bg-white/[0.03] border border-white/10 rounded-lg p-6 space-y-6"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#00f0ff] shrink-0" aria-hidden="true" />
            <h2 className="text-base font-semibold text-white tracking-tight">
              Regulación Paso a Paso y Futuro: Materias Primas y Vetas Hidrotermales
            </h2>
          </div>
          <p className="text-xs text-white/60 max-w-3xl">
            Ruta jurídica, geológica y ambiental obligatoria para proyectos vetiformes (oro, plata,
            cobre y minerales críticos asociados) desde el catastro minero vigente hasta la
            trazabilidad internacional 2026–2030+.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#07090e] border border-white/10 rounded-md w-fit shrink-0">
          {(
            [
              { id: 'all', label: 'Ruta Completa (1–5)' },
              { id: 'actual', label: 'Vigente (Pasos 1–4)' },
              { id: 'futuro', label: 'Futuro (2026–2030+)' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setHorizonFilter(tab.id)}
              className={`px-3 py-1.5 rounded text-[11px] font-mono transition-colors whitespace-nowrap shrink-0 ${
                horizonFilter === tab.id
                  ? 'bg-[#00f0ff]/15 text-[#00f0ff]'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Step Selector + Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Steps List */}
        <div className="lg:col-span-5 space-y-2.5">
          {visibleSteps.map((step) => {
            const isSelected = step.stepNumber === activeStep.stepNumber;
            return (
              <button
                key={step.stepNumber}
                type="button"
                onClick={() => setSelectedStepNumber(step.stepNumber)}
                className={`w-full text-left p-4 rounded-md border transition-colors ${
                  isSelected
                    ? 'bg-[#00f0ff]/10 border-[#00f0ff]/60'
                    : 'bg-[#07090e] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono mb-1">
                  <span
                    className={
                      step.horizon === 'futuro' ? 'text-amber-300' : 'text-[#00f0ff]'
                    }
                  >
                    {step.horizonLabel}
                  </span>
                  <span className="text-white/45">Paso 0{step.stepNumber}</span>
                </div>
                <div className="text-xs font-semibold text-white leading-snug">
                  {step.phaseTitle}
                </div>
                <div className="text-[11px] font-mono text-white/50 mt-1">
                  {step.normativeBase}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Step Detail */}
        <div className="lg:col-span-7 bg-[#07090e] border border-white/10 rounded-md p-6 space-y-5">
          <div className="space-y-1.5 border-b border-white/10 pb-4">
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
              <span
                className={
                  activeStep.horizon === 'futuro' ? 'text-amber-300' : 'text-[#00f0ff]'
                }
              >
                {activeStep.horizonLabel}
              </span>
              <span className="text-white/50">{activeStep.authority}</span>
            </div>
            <h3 className="text-base font-semibold text-white">
              {activeStep.stepNumber}. {activeStep.phaseTitle}
            </h3>
            <p className="text-xs font-mono text-white/60">{activeStep.normativeBase}</p>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[10px] font-mono uppercase tracking-wider text-white/45">
              Objetivo Regulatorio y Técnico
            </span>
            <p className="text-xs text-white/85 leading-relaxed">{activeStep.objective}</p>
          </div>

          <div className="space-y-2">
            <span className="block text-[10px] font-mono uppercase tracking-wider text-emerald-400/85">
              Entregables y Requisitos Auditables
            </span>
            <ul className="space-y-1.5 text-xs text-white/80">
              {activeStep.deliverables.map((deliverable) => (
                <li key={deliverable} className="flex items-start gap-2">
                  <Compass
                    className="w-3.5 h-3.5 text-[#00f0ff] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{deliverable}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-3 border-t border-white/10 space-y-1">
            <span className="block text-[10px] font-mono uppercase tracking-wider text-rose-400/90">
              Riesgo por Incumplimiento
            </span>
            <p className="text-xs text-white/75 leading-relaxed">
              {activeStep.complianceRisk}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
