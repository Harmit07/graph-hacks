import React from 'react';
import { LinearMark, LockIcon, GaugeIcon, RotateIcon, ChevronRightIcon } from './LinearIcons';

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
    <header className="min-h-14 px-5 py-2.5 bg-[#08090a]/95 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-4 sticky top-0 z-40 backdrop-blur-xl linear-glow-header">
      {/* Brand & Linear Breadcrumb */}
      <div className="flex items-center gap-3.5">
        <div className="flex items-center gap-2.5">
          {/* Authentic Linear Monogram Icon */}
          <div className="w-7 h-7 rounded-lg bg-[#14151a] flex items-center justify-center border border-white/[0.1] text-[#f7f8f8] shadow-[0_0_14px_rgba(94,106,210,0.25)] hover:border-[#5e6ad2]/50 transition-colors">
            <LinearMark size={16} className="text-[#8b95e8]" />
          </div>

          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm tracking-tight text-[#f7f8f8]">
              Mnemo
            </span>
            <ChevronRightIcon className="text-[#62666d]" size={11} />
            <span className="text-xs text-[#8a8f98] font-normal hidden sm:inline">
              Incident Response Swarm
            </span>
          </div>
        </div>

        {/* Workspace Context Tag */}
        <div className="hidden lg:flex items-center gap-1.5 ml-2 border-l border-white/[0.08] pl-3 text-[11px] font-mono text-[#8a8f98]">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <span>FalkorDB Graph Engine</span>
        </div>
      </div>

      {/* Right Controls: Workspace Selector, Tools, Status */}
      <div className="flex items-center gap-2">
        {/* Linear Segmented Workspace Switcher */}
        <div className="flex items-center bg-[#121316] border border-white/[0.08] rounded-lg p-0.5 shadow-inner">
          <button
            onClick={() => onSelectTenant('acme')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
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
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
              currentTenant === 'globex'
                ? 'bg-white/[0.1] text-white shadow-sm font-semibold'
                : 'text-[#8a8f98] hover:text-[#d0d6e0]'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#4ea8de]" />
            <span>tenant_globex</span>
          </button>
        </div>

        {/* Security & Multi-Tenant Proof */}
        <button
          onClick={onOpenIsolation}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium linear-btn-secondary cursor-pointer"
          title="Verify FalkorDB Multi-Tenant Key Isolation"
        >
          <LockIcon size={13} className="text-[#8a8f98]" />
          <span className="hidden sm:inline">Security Proof</span>
        </button>

        {/* Concurrency Benchmark Gauge */}
        <button
          onClick={onOpenBenchmark}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium linear-btn-secondary cursor-pointer"
          title="Benchmark FalkorDB Concurrency Throughput"
        >
          <GaugeIcon size={13} className="text-amber-400" />
          <span className="hidden sm:inline">Benchmark</span>
        </button>

        {/* Reset State Button */}
        <button
          onClick={onResetDemo}
          disabled={isResetting}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium linear-btn-secondary hover:text-rose-400 disabled:opacity-40 cursor-pointer"
          title="Reset graph state to initial baseline"
        >
          <RotateIcon size={13} className={isResetting ? 'animate-spin' : ''} />
          <span className="hidden md:inline">{isResetting ? 'Resetting...' : 'Reset'}</span>
        </button>

        {/* Status Indicator */}
        <div className="flex items-center gap-1.5 pl-2 border-l border-white/[0.08]">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]" />
          <span className="text-[11px] font-mono text-[#8a8f98] hidden xl:inline">
            Connected
          </span>
        </div>
      </div>
    </header>
  );
};
