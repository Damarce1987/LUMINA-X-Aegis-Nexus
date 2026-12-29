'use client';

import React, { useState } from 'react';
import { NON_MEDICAL_PRIVACY_DISCLAIMER } from '../lib/regulatory-data';
import { ChevronDown, ChevronUp, ShieldAlert } from 'lucide-react';

export function NeuroDisclaimerBanner() {
  const [expanded, setExpanded] = useState(false);

  return (
    <aside
      aria-label="Aviso legal y descargo de responsabilidad no médico"
      className="bg-[#090d16] border border-amber-500/35 rounded-lg p-4 mb-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 max-w-4xl">
          <ShieldAlert
            className="w-5 h-5 text-amber-400 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-amber-300">
              {NON_MEDICAL_PRIVACY_DISCLAIMER.title}
            </h2>
            <p className="text-xs text-white/80 leading-relaxed">
              {NON_MEDICAL_PRIVACY_DISCLAIMER.summary}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] font-mono bg-white/5 border border-white/15 text-white/80 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
        >
          <span>{expanded ? 'Ocultar Alcance Legal' : 'Ver Alcance Legal'}</span>
          {expanded ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {expanded && (
        <ul className="mt-3 pt-3 border-t border-white/10 space-y-2 text-xs text-white/70 list-disc pl-8">
          {NON_MEDICAL_PRIVACY_DISCLAIMER.clauses.map((clause) => (
            <li key={clause} className="leading-relaxed">
              {clause}
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
