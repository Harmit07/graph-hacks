import React from 'react';
import { 
  LinearMark, 
  LockIcon, 
  GaugeIcon, 
  RotateIcon, 
  ChevronRightIcon, 
  WebhookIcon, 
  SearchIcon
} from './LinearIcons';

interface NavbarProps {
  currentTenant: string;
  onSelectTenant: (tenant: string) => void;
  onOpenIsolation: () => void;
  onOpenBenchmark: () => void;
  onOpenIntegrations: () => void;
  onOpenCommandPalette: () => void;
  onResetDemo: () => void;
  isResetting: boolean;
  activeView: 'console' | 'overview';
  onSelectView: (view: 'console' | 'overview') => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTenant,
  onSelectTenant,
  onOpenIsolation,
  onOpenBenchmark,
  onOpenIntegrations,
  onOpenCommandPalette,
  onResetDemo,
  isResetting,
  activeView,
  onSelectView,
}) => {
  return (
    <header className="min-h-14 px-5 py-2.5 bg-[#08090a]/95 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-4 sticky top-0 z-40 backdrop-blur-xl linear-glow-header">
      {/* Brand & Left Controls */}
      <div className="flex items-center gap-3.5 flex-wrap">
        <div 
          className="flex items-center gap-2.5 cursor-pointer group" 
          onClick={() => onSelectView('overview')}
          title="Return to Landing Page"
        >
          {/* Authentic Linear Monogram Icon */}
          <div className="w-7 h-7 rounded-lg bg-[#14151a] flex items-center justify-center border border-white/[0.1] text-[#f7f8f8] shadow-[0_0_14px_rgba(63,156,150,0.25)] group-hover:border-[#3F9C96]/50 transition-colors">
            <LinearMark size={16} className="text-[#6ec4be]" />
          </div>

          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm tracking-tight text-[#f7f8f8]">
              Mnemo
            </span>
            <ChevronRightIcon className="text-[#62666d]" size={11} />
            <span className="text-xs text-[#8a8f98] font-normal hidden sm:inline">
              {activeView === 'console' ? 'Incident Console' : 'Incident Swarm'}
            </span>
          </div>
        </div>

        {/* Global Command Palette Trigger Button */}
        <button
          onClick={onOpenCommandPalette}
          className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#121316] border border-white/[0.08] hover:border-white/[0.14] text-xs text-[#8a8f98] hover:text-[#f7f8f8] transition cursor-pointer"
          title="Open Command Palette (⌘K)"
        >
          <SearchIcon size={12} className="text-[#8a8f98]" />
          <span>Quick actions & jump...</span>
          <kbd className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-white/[0.06] border border-white/[0.08] text-[#8a8f98]">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2">
        {/* If on landing page, show sleek 'Open Console' action */}
        {activeView === 'overview' ? (
          <>
            <button
              onClick={onOpenIsolation}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium linear-btn-secondary cursor-pointer"
              title="Verify FalkorDB Multi-Tenant Key Isolation"
            >
              <LockIcon size={13} className="text-[#8a8f98]" />
              <span>Security Proof</span>
            </button>

            <button
              onClick={onOpenIntegrations}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium linear-btn-secondary cursor-pointer"
              title="Inbound Alert Webhooks (Slack, PagerDuty, Datadog)"
            >
              <WebhookIcon size={13} className="text-[#3F9C96]" />
              <span>Webhooks</span>
            </button>

            <button
              onClick={() => onSelectView('console')}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold linear-btn-primary shadow-md cursor-pointer"
            >
              <span>Open Console</span>
              <ChevronRightIcon size={11} />
            </button>
          </>
        ) : (
          /* When inside Console, show full operational tools */
          <>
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
                <span className="w-1.5 h-1.5 rounded-full bg-[#3F9C96]" />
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

            {/* Inbound Webhooks Simulation */}
            <button
              onClick={onOpenIntegrations}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium linear-btn-secondary cursor-pointer"
              title="Inbound Alert Webhooks (Slack, PagerDuty, Datadog)"
            >
              <WebhookIcon size={13} className="text-[#3F9C96]" />
              <span className="hidden sm:inline">Webhooks</span>
            </button>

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

            {/* Back to Landing Page link */}
            <button
              onClick={() => onSelectView('overview')}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#8a8f98] hover:text-white hover:bg-white/[0.05] transition cursor-pointer"
              title="Back to Landing Page"
            >
              <span>Exit Console</span>
            </button>
          </>
        )}

        {/* Status Indicator */}
        <div className="flex items-center gap-1.5 pl-2 border-l border-white/[0.08]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#3F9C96] shadow-[0_0_8px_rgba(63,156,150,0.6)]" />
          <span className="text-[11px] font-mono text-[#8a8f98] hidden xl:inline">
            Connected
          </span>
        </div>
      </div>
    </header>
  );
};
