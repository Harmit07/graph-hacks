import React, { useState } from 'react';
import { Database, Clock, BookOpen, RefreshCw } from 'lucide-react';
import type { MemoryData } from '../types';

interface MemoryPanelProps {
  memoryData: MemoryData | null;
  onRefresh?: () => void;
}

export const MemoryPanel: React.FC<MemoryPanelProps> = ({ memoryData, onRefresh }) => {
  const [activeTab, setActiveTab] = useState<'episodic' | 'semantic' | 'procedural'>('semantic');

  if (!memoryData) {
    return (
      <div className="flex items-center justify-center h-full text-slate-500 text-xs">
        Loading FalkorDB memory...
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-950/80 border border-slate-800 rounded-xl overflow-hidden">
      {/* Tab Switcher Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-slate-900/90 border-b border-slate-800">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setActiveTab('semantic')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'semantic'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Semantic Facts</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500/30 text-amber-200">
              {memoryData.semantic.active_count} active
            </span>
          </button>

          <button
            onClick={() => setActiveTab('procedural')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'procedural'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Procedural Runbooks</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-500/30 text-emerald-200">
              {memoryData.procedural.count}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('episodic')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'episodic'
                ? 'bg-pink-500/20 text-pink-300 border border-pink-500/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Episodic History</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-pink-500/30 text-pink-200">
              {memoryData.episodic.count}
            </span>
          </button>
        </div>

        {onRefresh && (
          <button
            onClick={onRefresh}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
            title="Refresh Memory"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Tab Body */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3 text-xs">
        {/* SEMANTIC TAB */}
        {activeTab === 'semantic' && (
          <div className="space-y-3">
            <div className="text-[11px] text-slate-400 bg-amber-950/20 border border-amber-800/30 rounded-lg p-2.5">
              Knowledge stays current through <code className="text-amber-300 font-mono">[:SUPERSEDES]</code> edges. Outdated facts get <code className="text-amber-300 font-mono">valid_to</code> set rather than deleted, preserving auditability.
            </div>

            {memoryData.semantic.items.map((fact) => (
              <div
                key={fact.id}
                className={`p-3 rounded-xl border ${
                  fact.is_active
                    ? 'bg-slate-900/90 border-amber-500/40 shadow-sm'
                    : 'bg-slate-950/60 border-slate-800 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-amber-400 text-[11px]">{fact.id}</span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-400">
                      Entity: {fact.entity}
                    </span>
                  </div>
                  {fact.is_active ? (
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      CURRENT
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-400">
                      SUPERSEDED
                    </span>
                  )}
                </div>

                <p className="text-slate-200 text-xs mb-2 leading-relaxed">{fact.statement}</p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-500 font-mono pt-1.5 border-t border-slate-800">
                  <span>Confidence: {fact.confidence * 100}%</span>
                  <span>Valid From: {fact.valid_from.slice(0, 10)}</span>
                  {fact.valid_to && <span className="text-rose-400">Valid To: {fact.valid_to.slice(0, 10)}</span>}
                  {fact.supersedes_fact_id && (
                    <span className="text-cyan-400 font-semibold">
                      ➜ Supersedes: {fact.supersedes_fact_id}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* PROCEDURAL TAB */}
        {activeTab === 'procedural' && (
          <div className="space-y-3">
            <div className="text-[11px] text-slate-400 bg-emerald-950/20 border border-emerald-800/30 rounded-lg p-2.5">
              Procedures scored dynamically by verified success rate: <code className="text-emerald-300 font-mono">success_count / (success_count + failure_count + 1)</code>. Updated after every incident.
            </div>

            {memoryData.procedural.items.map((proc) => (
              <div key={proc.id} className="p-3.5 bg-slate-900/90 border border-emerald-500/30 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-mono font-bold text-emerald-400 mr-2 text-[11px]">{proc.id}</span>
                    <span className="font-semibold text-slate-200 text-xs">{proc.name}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-mono">
                    {proc.success_rate} Success
                  </span>
                </div>

                <div className="text-[11px] text-slate-400">
                  <span className="text-slate-500">First Step: </span>
                  <span className="font-mono text-slate-300">{proc.first_step}</span>
                </div>

                <div className="flex items-center gap-3 text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-800">
                  <span className="text-emerald-400 font-semibold">{proc.success_count} Successes</span>
                  <span className="text-rose-400">{proc.failure_count} Failures</span>
                  <span>Type: {proc.incident_type}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* EPISODIC TAB */}
        {activeTab === 'episodic' && (
          <div className="space-y-3">
            <div className="text-[11px] text-slate-400 bg-pink-950/20 border border-pink-800/30 rounded-lg p-2.5">
              Episodic trace records who did what, when, and in which session. Converted to consolidated semantic facts upon incident closure.
            </div>

            {memoryData.episodic.items.map((ep) => (
              <div key={ep.id} className="p-3 bg-slate-900/90 border border-pink-500/20 rounded-xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-pink-400 text-[11px]">{ep.id}</span>
                  <span className="text-[10px] font-mono text-slate-500">{ep.timestamp.slice(0, 19)}</span>
                </div>
                <p className="text-slate-300 text-xs leading-relaxed">{ep.content}</p>
                <div className="flex items-center gap-2 text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-800">
                  <span>Author: {ep.agent}</span>
                  <span>•</span>
                  <span>Session: {ep.session_id}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
