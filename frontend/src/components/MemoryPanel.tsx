import React, { useState } from 'react';
import { 
  DatabaseIcon, 
  ClockIcon, 
  BookIcon, 
  RotateIcon, 
  GitForkIcon,
  LinearAgentAvatar,
  ThumbUpIcon,
  ThumbDownIcon
} from './LinearIcons';
import type { MemoryData } from '../types';

interface MemoryPanelProps {
  memoryData: MemoryData | null;
  currentTenant?: string;
  onRefresh?: () => void;
}

export const MemoryPanel: React.FC<MemoryPanelProps> = ({ 
  memoryData, 
  currentTenant = 'acme',
  onRefresh 
}) => {
  const [activeTab, setActiveTab] = useState<'episodic' | 'semantic' | 'procedural'>('semantic');
  const [votedProcedures, setVotedProcedures] = useState<Record<string, 'up' | 'down'>>({});
  const [localProcs, setLocalProcs] = useState<Record<string, { sc: number; fc: number; rate: string }>>({});

  if (!memoryData) {
    return (
      <div className="flex items-center justify-center h-full text-[#8a8f98] text-xs linear-surface rounded-xl p-8">
        Loading FalkorDB memory graph...
      </div>
    );
  }

  const handleVoteProcedure = async (procId: string, vote: 'up' | 'down') => {
    setVotedProcedures((prev) => ({ ...prev, [procId]: vote }));
    try {
      const res = await fetch(`/api/procedures/${currentTenant}/${procId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vote }),
      });
      if (res.ok) {
        const data = await res.json();
        setLocalProcs((prev) => ({
          ...prev,
          [procId]: { sc: data.success_count, fc: data.failure_count, rate: data.win_rate },
        }));
      }
    } catch (err) {
      console.error('Failed to vote procedure:', err);
    }
  };

  return (
    <div className="flex flex-col h-full linear-surface rounded-xl overflow-hidden">
      {/* Linear Segmented Tab Switcher */}
      <div className="flex items-center justify-between px-3 py-2 bg-[#101114] border-b border-white/[0.06]">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setActiveTab('semantic')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeTab === 'semantic'
                ? 'bg-white/[0.08] text-white shadow-sm font-semibold'
                : 'text-[#8a8f98] hover:text-[#d0d6e0] hover:bg-white/[0.04]'
            }`}
          >
            <DatabaseIcon size={12} className="text-[#eab308]" />
            <span>Semantic Knowledge</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-white/[0.06] text-[#d0d6e0]">
              {memoryData.semantic.active_count} active
            </span>
          </button>

          <button
            onClick={() => setActiveTab('procedural')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeTab === 'procedural'
                ? 'bg-white/[0.08] text-white shadow-sm font-semibold'
                : 'text-[#8a8f98] hover:text-[#d0d6e0] hover:bg-white/[0.04]'
            }`}
          >
            <BookIcon size={12} className="text-[#3F9C96]" />
            <span>Runbook Registry</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-white/[0.06] text-[#d0d6e0]">
              {memoryData.procedural.count}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('episodic')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeTab === 'episodic'
                ? 'bg-white/[0.08] text-white shadow-sm font-semibold'
                : 'text-[#8a8f98] hover:text-[#d0d6e0] hover:bg-white/[0.04]'
            }`}
          >
            <ClockIcon size={12} className="text-[#ec4899]" />
            <span>Audit Lineage</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-white/[0.06] text-[#d0d6e0]">
              {memoryData.episodic.count}
            </span>
          </button>
        </div>

        {onRefresh && (
          <button
            onClick={onRefresh}
            className="p-1 rounded-md text-[#8a8f98] hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
            title="Sync graph memory"
          >
            <RotateIcon size={12} />
          </button>
        )}
      </div>

      {/* Tab Body */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3 text-xs">
        {/* SEMANTIC TAB */}
        {activeTab === 'semantic' && (
          <div className="space-y-2.5">
            <div className="text-[11px] text-[#8a8f98] bg-[#08090a] border border-white/[0.06] rounded-lg p-2.5 leading-relaxed">
              Knowledge stays current through <code className="text-[#f7f8f8] font-mono">[:SUPERSEDES]</code> edges. Outdated facts receive <code className="text-[#f7f8f8] font-mono">valid_to</code> timestamps rather than being deleted, preserving forensic auditability.
            </div>

            {memoryData.semantic.items.map((fact) => (
              <div
                key={fact.id}
                className={`p-3 rounded-lg border transition-all ${
                  fact.is_active
                    ? 'bg-[#121316] border-white/[0.08] hover:border-white/[0.14]'
                    : 'bg-[#08090a]/60 border-white/[0.04] opacity-60'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-[#8a8f98] bg-white/[0.04] px-1.5 py-0.5 rounded border border-white/[0.06]">
                      {fact.id}
                    </span>
                    {fact.is_active ? (
                      <span className="flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-white/[0.05] text-[#f7f8f8] border border-white/[0.08]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#3F9C96]" />
                        <span>Active Truth</span>
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/[0.04] text-[#62666d]">
                        Superseded ({fact.valid_to ? fact.valid_to.slice(0, 10) : 'Expired'})
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-[#62666d]">
                    Conf: {Math.round(fact.confidence * 100)}%
                  </span>
                </div>

                <p className="text-[#f7f8f8] leading-snug">{fact.statement}</p>

                {/* Lineage */}
                {fact.supersedes_fact_id && (
                  <div className="mt-2 p-2 bg-[#08090a] rounded border border-white/[0.04] text-[10px] font-mono space-y-0.5">
                    <div className="text-[#8a8f98] flex items-center gap-1.5">
                      <GitForkIcon size={11} className="text-[#3F9C96]" />
                      <span>Superseded Prior Fact ID:</span>
                      <span className="text-[#f7f8f8]">{fact.supersedes_fact_id}</span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* PROCEDURAL TAB WITH HUMAN FEEDBACK VOTING */}
        {activeTab === 'procedural' && (
          <div className="space-y-2.5">
            <div className="text-[11px] text-[#8a8f98] bg-[#08090a] border border-white/[0.06] rounded-lg p-2.5 leading-relaxed">
              Runbooks are scored by historical outcome: <code className="text-[#f7f8f8] font-mono">success_count / (success_count + failure_count + 1)</code>. Engineers can upvote or downvote runbook efficacy to tune prioritization directly in FalkorDB.
            </div>

            {memoryData.procedural.items.map((proc) => {
              const local = localProcs[proc.id];
              const wins = local ? local.sc : proc.success_count;
              const fails = local ? local.fc : proc.failure_count;
              const winRate = local ? local.rate : proc.success_rate;
              const voted = votedProcedures[proc.id];

              return (
                <div
                  key={proc.id}
                  className="p-3 bg-[#121316] border border-white/[0.08] hover:border-white/[0.14] rounded-lg space-y-2 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-[#8a8f98] bg-white/[0.04] px-1.5 py-0.5 rounded border border-white/[0.06]">
                        {proc.id}
                      </span>
                      <span className="font-medium text-[#f7f8f8]">{proc.name}</span>
                    </div>
                    
                    {/* Human Feedback Upvote / Downvote Buttons */}
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-white/[0.05] text-[#3F9C96] border border-white/[0.08]">
                        {winRate} Win Rate
                      </span>
                      <div className="flex items-center gap-1 border-l border-white/[0.08] pl-2">
                        <button
                          onClick={() => handleVoteProcedure(proc.id, 'up')}
                          disabled={!!voted}
                          className={`p-1 rounded text-xs transition cursor-pointer ${
                            voted === 'up'
                              ? 'bg-[#3F9C96]/20 text-[#3F9C96]'
                              : 'text-[#8a8f98] hover:text-[#3F9C96] hover:bg-white/[0.05]'
                          }`}
                          title="Upvote runbook effectiveness (+1 win)"
                        >
                          <ThumbUpIcon size={12} />
                        </button>
                        <button
                          onClick={() => handleVoteProcedure(proc.id, 'down')}
                          disabled={!!voted}
                          className={`p-1 rounded text-xs transition cursor-pointer ${
                            voted === 'down'
                              ? 'bg-rose-500/20 text-rose-400'
                              : 'text-[#8a8f98] hover:text-rose-400 hover:bg-white/[0.05]'
                          }`}
                          title="Downvote runbook (failed during incident)"
                        >
                          <ThumbDownIcon size={12} />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-[10px] font-mono text-[#8a8f98]">
                    <span>Wins: <strong className="text-[#f7f8f8]">{wins}</strong></span>
                    <span>Fails: <strong className="text-[#8a8f98]">{fails}</strong></span>
                    <span>Domain: <strong className="text-[#d0d6e0]">{proc.incident_type}</strong></span>
                  </div>

                  {/* First Step */}
                  {proc.first_step && (
                    <div className="p-2 bg-[#08090a] rounded border border-white/[0.04] space-y-1">
                      <span className="text-[10px] font-mono text-[#62666d] uppercase tracking-wider block">Initial Step:</span>
                      <div className="text-[11px] text-[#d0d6e0] font-mono">
                        {proc.first_step}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* EPISODIC TAB */}
        {activeTab === 'episodic' && (
          <div className="space-y-2.5">
            <div className="text-[11px] text-[#8a8f98] bg-[#08090a] border border-white/[0.06] rounded-lg p-2.5 leading-relaxed">
              Episodic memory records what happened, who did what, and when. Each episode is authored by an agent and tied to a session and incident.
            </div>

            {memoryData.episodic.items.map((ep) => (
              <div
                key={ep.id}
                className="p-3 bg-[#121316] border border-white/[0.08] hover:border-white/[0.14] rounded-lg space-y-1.5 transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-[#8a8f98] bg-white/[0.04] px-1.5 py-0.5 rounded border border-white/[0.06]">
                      {ep.id}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <LinearAgentAvatar name={ep.agent} size={15} />
                      <span className="text-[11px] font-mono text-[#3F9C96]">
                        {ep.agent}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-[#62666d]">
                    {ep.timestamp ? ep.timestamp.slice(11, 19) : ''}
                  </span>
                </div>

                <p className="text-[#d0d6e0] leading-snug">{ep.content}</p>

                <div className="text-[10px] font-mono text-[#62666d] pt-1 border-t border-white/[0.04] flex justify-between">
                  <span>Session: {ep.session_id}</span>
                  {ep.target && <span>Target: {ep.target}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
