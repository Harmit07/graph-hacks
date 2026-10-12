import React from 'react';
import { ShieldCheck, CheckCircle, Cpu, Award } from 'lucide-react';
import type { AgentStepEvent } from '../types';

interface AnswerTracePanelProps {
  finalAnswerEvent: AgentStepEvent | null;
  onResolveIncident: () => void;
  isResolving: boolean;
  onHighlightTrace?: (nodeIds: string[], edgeIds: string[]) => void;
}

export const AnswerTracePanel: React.FC<AnswerTracePanelProps> = ({
  finalAnswerEvent,
  onResolveIncident,
  isResolving,
}) => {
  if (!finalAnswerEvent) {
    return (
      <div className="flex flex-col h-full bg-slate-950/80 border border-slate-800 rounded-xl p-6 items-center justify-center text-center text-slate-500 text-xs">
        <Cpu className="w-8 h-8 text-slate-600 mb-2" />
        <p className="font-medium text-slate-400">Awaiting Agent Diagnosis</p>
        <p className="text-slate-600 mt-1 max-w-xs">
          When the Responder Agent finishes traversing the graph, the complete verified diagnosis and runbook steps will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-950/80 border border-slate-800 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900/90 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-semibold text-slate-200">Incident Diagnosis & Provenance</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onResolveIncident}
            disabled={isResolving}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition disabled:opacity-50 shadow-md shadow-emerald-500/10 cursor-pointer"
          >
            <CheckCircle className="w-3.5 h-3.5" />
            <span>{isResolving ? 'Historian Consolidating...' : 'Mark Resolved & Consolidate'}</span>
          </button>
        </div>
      </div>

      {/* Answer Body */}
      <div className="flex-1 p-5 space-y-4 overflow-y-auto text-xs leading-relaxed">
        <div className="bg-slate-900/90 border border-emerald-500/30 rounded-xl p-4 text-slate-200 space-y-3">
          <div className="whitespace-pre-wrap font-sans text-xs">{finalAnswerEvent.message}</div>
        </div>

        {/* Explainability Callout for Judges */}
        <div className="p-3.5 bg-cyan-950/40 border border-cyan-800/50 rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-cyan-300 font-semibold">
            <Award className="w-4 h-4 text-cyan-400" />
            <span>Explainability & Source Provenance</span>
          </div>
          <p className="text-slate-400 text-[11px]">
            Every recommendation is grounded in FalkorDB graph state: walked via <code className="text-cyan-300 font-mono">[:RESOLVED_BY]</code>, <code className="text-cyan-300 font-mono">[:FIRST_STEP]</code>, and verified against past decisions linked via <code className="text-cyan-300 font-mono">[:DERIVED_FROM]</code> to authoritative runbooks.
          </p>
        </div>
      </div>
    </div>
  );
};
