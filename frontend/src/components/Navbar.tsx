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
    <header className="min-h-16 px-6 py-2.5 bg-slate-950/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-40 backdrop-blur-md">
      {/* Brand & Tracks */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 text-white font-black text-lg">
            M
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-base tracking-tight text-white font-sans">
                Mnemo
              </span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-400 border border-cyan-800/60">
                FalkorDB On-Call
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Multi-Agent Incident Response Layer
            </p>
          </div>
        </div>

        {/* Hackathon Track Badges */}
        <div className="hidden lg:flex items-center gap-1.5 ml-4 border-l border-slate-800 pl-4 text-[10px] font-mono">
          <span className="px-2 py-0.5 rounded-full bg-slate-900 text-cyan-300 border border-slate-700">
            Track 02: Agent Memory
          </span>
          <span className="px-2 py-0.5 rounded-full bg-slate-900 text-purple-300 border border-slate-700">
            Track 01: MCP Tools
          </span>
          <span className="px-2 py-0.5 rounded-full bg-slate-900 text-emerald-300 border border-slate-700">
            Track 03: Provenance
          </span>
        </div>
      </div>

      {/* Right Controls: Tenant Switcher, Modals, Status */}
      <div className="flex items-center gap-3">
        {/* Tenant Switcher */}
        <div className="flex items-center bg-slate-900 border border-slate-700/80 rounded-xl p-0.5">
          <button
            onClick={() => onSelectTenant('acme')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              currentTenant === 'acme'
                ? 'bg-cyan-500 text-slate-950 shadow-sm font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            tenant_acme (E-Commerce)
          </button>
          <button
            onClick={() => onSelectTenant('globex')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              currentTenant === 'globex'
                ? 'bg-cyan-500 text-slate-950 shadow-sm font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            tenant_globex (Lakehouse)
          </button>
        </div>

        {/* Isolation Proof Button */}
        <button
          onClick={onOpenIsolation}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700/80 transition shadow-sm cursor-pointer"
          title="Verify Tenant Isolation"
        >
          <Lock className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden sm:inline">Isolation Proof</span>
        </button>

        {/* Benchmark Button */}
        <button
          onClick={onOpenBenchmark}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700/80 transition shadow-sm cursor-pointer"
          title="Run Concurrency Benchmark"
        >
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden sm:inline">Benchmark</span>
        </button>

        {/* Reset Demo Button */}
        <button
          onClick={onResetDemo}
          disabled={isResetting}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-rose-400 border border-slate-800 transition disabled:opacity-50 cursor-pointer"
          title="Reset Graph Demo State"
        >
          <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
          <span className="hidden md:inline">{isResetting ? 'Resetting...' : 'Reset Demo'}</span>
        </button>

        {/* DB Status */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[11px] font-mono text-emerald-400 hidden xl:inline">
            FalkorDB Online
          </span>
        </div>
      </div>
    </header>
  );
};
