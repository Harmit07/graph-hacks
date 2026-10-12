import React from 'react';
import { Zap, RotateCcw, Lock } from 'lucide-react';

interface NavbarProps {
  currentTenant: string;
  onSelectTenant: (tenant: string) => void;
  onOpenIsolation: () => void;
  onOpenBenchmark: () => void;
  onResetDemo: () => void;
  isResetting: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTenant,
  onSelectTenant,
  onOpenIsolation,
  onOpenBenchmark,
  onResetDemo,
  isResetting,
}) => {
  return (
    <header className="min-h-14 px-6 py-2.5 bg-[#08090a]/95 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-4 sticky top-0 z-40 backdrop-blur-xl linear-glow-header">
      {/* Brand & Linear Badges */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-3">
          {/* Linear Geometric Logo Mark */}
          <div className="w-8 h-8 rounded-lg bg-gradient-to-b from-[#6b78e5] to-[#5e6ad2] flex items-center justify-center shadow-[0_0_12px_rgba(94,106,210,0.35)] border border-[#7d89ec]/30 text-white font-bold text-sm tracking-wider">
            M
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm tracking-tight text-[#f7f8f8]">
                Mnemo
              </span>
              <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-[#5e6ad2]/15 text-[#8b95e8] border border-[#5e6ad2]/30">
                FalkorDB Swarm
              </span>
            </div>
            <p className="text-[11px] text-[#8a8f98] hidden sm:block font-normal">
              Autonomous On-Call Incident Graph
            </p>
          </div>
        </div>

        {/* Linear Track Tags */}
        <div className="hidden lg:flex items-center gap-1.5 ml-3 border-l border-white/[0.08] pl-3.5 text-[10px] font-mono">
          <span className="px-2 py-0.5 rounded-md bg-white/[0.04] text-[#d0d6e0] border border-white/[0.06]">
            Track 02: Memory
          </span>
          <span className="px-2 py-0.5 rounded-md bg-white/[0.04] text-[#d0d6e0] border border-white/[0.06]">
            Track 01: MCP
          </span>
          <span className="px-2 py-0.5 rounded-md bg-white/[0.04] text-[#d0d6e0] border border-white/[0.06]">
            Track 03: Provenance
          </span>
        </div>
      </div>

      {/* Right Controls: Workspace Switcher, Modals, Status */}
      <div className="flex items-center gap-2.5">
        {/* Linear Segmented Workspace Switcher */}
        <div className="flex items-center bg-[#121316] border border-white/[0.08] rounded-lg p-0.5 shadow-inner">
          <button
            onClick={() => onSelectTenant('acme')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${
              currentTenant === 'acme'
                ? 'bg-white/[0.1] text-white shadow-sm font-semibold'
                : 'text-[#8a8f98] hover:text-[#d0d6e0]'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#5e6ad2]" />
            <span>tenant_acme</span>
          </button>
          <button
            onClick={() => onSelectTenant('globex')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${
              currentTenant === 'globex'
                ? 'bg-white/[0.1] text-white shadow-sm font-semibold'
                : 'text-[#8a8f98] hover:text-[#d0d6e0]'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#4ea8de]" />
            <span>tenant_globex</span>
          </button>
        </div>

        {/* Isolation Proof Button */}
        <button
          onClick={onOpenIsolation}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium linear-btn-secondary cursor-pointer"
          title="Verify Tenant Isolation"
        >
          <Lock className="w-3.5 h-3.5 text-[#8a8f98]" />
          <span className="hidden sm:inline">Isolation Proof</span>
        </button>

        {/* Benchmark Button */}
        <button
          onClick={onOpenBenchmark}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium linear-btn-secondary cursor-pointer"
          title="Run Concurrency Benchmark"
        >
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden sm:inline">Benchmark</span>
        </button>

        {/* Reset Demo Button */}
        <button
          onClick={onResetDemo}
          disabled={isResetting}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium linear-btn-secondary hover:text-rose-400 disabled:opacity-40 cursor-pointer"
          title="Reset Graph Demo State"
        >
          <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
          <span className="hidden md:inline">{isResetting ? 'Resetting...' : 'Reset'}</span>
        </button>

        {/* DB Status Badge */}
        <div className="flex items-center gap-2 pl-2 border-l border-white/[0.08]">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
          <span className="text-[11px] font-mono text-[#8a8f98] hidden xl:inline">
            FalkorDB Online
          </span>
        </div>
      </div>
    </header>
  );
};
