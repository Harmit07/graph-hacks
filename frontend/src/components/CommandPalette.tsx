import React, { useState, useEffect, useRef } from 'react';
import { useLockBodyScroll } from '../hooks/useLockBodyScroll';
import { 
  SearchIcon, 
  PlayScenarioIcon, 
  GitForkIcon, 
  RotateIcon, 
  LockIcon, 
  GaugeIcon, 
  WebhookIcon, 
  DownloadIcon, 
  DatabaseIcon, 
  LayersIcon 
} from './LinearIcons';
import type { GraphData, GraphNode } from '../types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onTriggerAlert: (alert: string, isSession2?: boolean) => void;
  onSelectTenant: (tenant: string) => void;
  onOpenWebhooks: () => void;
  onOpenSecurity: () => void;
  onOpenBenchmark: () => void;
  onOpenPostMortem: () => void;
  onResetDemo: () => void;
  onFocusNode: (nodeId: string) => void;
  graphData: GraphData | null;
  currentTenant: string;
}

interface CommandAction {
  id: string;
  category: 'Scenarios' | 'Workspaces' | 'Tools' | 'Graph Nodes';
  label: string;
  sublabel?: string;
  icon: React.ReactNode;
  run: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onTriggerAlert,
  onSelectTenant,
  onOpenWebhooks,
  onOpenSecurity,
  onOpenBenchmark,
  onOpenPostMortem,
  onResetDemo,
  onFocusNode,
  graphData,
  currentTenant,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Lock background window & body scrolling completely
  useLockBodyScroll(isOpen);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Build command actions list
  const actions: CommandAction[] = [
    {
      id: 'scenario-stripe',
      category: 'Scenarios',
      label: 'Simulate Outage: Stripe Webhooks',
      sublabel: 'Dispatch PaymentRouter threadpool starvation alert to swarm',
      icon: <PlayScenarioIcon size={12} className="fill-[#3F9C96]" />,
      run: () => {
        onClose();
        onTriggerAlert('stripe webhook retries saturating payment router connection pool', false);
      },
    },
    {
      id: 'scenario-recall',
      category: 'Scenarios',
      label: 'Verify Recall: Fresh Session ID',
      sublabel: 'Verify FalkorDB procedural memory recall with clean session',
      icon: <GitForkIcon size={13} className="text-[#6ec4be]" />,
      run: () => {
        onClose();
        onTriggerAlert('stripe webhook retries saturating payment router connection pool', true);
      },
    },
    {
      id: 'tenant-acme',
      category: 'Workspaces',
      label: 'Switch to tenant_acme',
      sublabel: 'E-commerce Payments Domain (PaymentRouter, Postgres, Stripe)',
      icon: <span className="w-2 h-2 rounded-full bg-[#3F9C96]" />,
      run: () => {
        onClose();
        onSelectTenant('acme');
      },
    },
    {
      id: 'tenant-globex',
      category: 'Workspaces',
      label: 'Switch to tenant_globex',
      sublabel: 'Financial Lakehouse Domain (Flink, S3, Iceberg)',
      icon: <span className="w-2 h-2 rounded-full bg-[#4ea8de]" />,
      run: () => {
        onClose();
        onSelectTenant('globex');
      },
    },
    {
      id: 'tool-webhooks',
      category: 'Tools',
      label: 'Inbound Webhook Integrations',
      sublabel: 'View live webhook URL and simulate PagerDuty/Datadog',
      icon: <WebhookIcon size={13} className="text-[#3F9C96]" />,
      run: () => {
        onClose();
        onOpenWebhooks();
      },
    },
    {
      id: 'tool-security',
      category: 'Tools',
      label: 'Verify Multi-Tenant Keyspace Isolation',
      sublabel: 'Run cross-tenant Cypher probes to prove zero leakage',
      icon: <LockIcon size={13} className="text-[#8a8f98]" />,
      run: () => {
        onClose();
        onOpenSecurity();
      },
    },
    {
      id: 'tool-benchmark',
      category: 'Tools',
      label: 'FalkorDB Concurrency Benchmark',
      sublabel: 'Measure throughput and p99 latency under parallel load',
      icon: <GaugeIcon size={13} className="text-amber-400" />,
      run: () => {
        onClose();
        onOpenBenchmark();
      },
    },
    {
      id: 'tool-postmortem',
      category: 'Tools',
      label: 'Export Incident Post-Mortem',
      sublabel: 'Generate structured markdown post-mortem for Notion/Jira',
      icon: <DownloadIcon size={13} className="text-[#6ec4be]" />,
      run: () => {
        onClose();
        onOpenPostMortem();
      },
    },
    {
      id: 'tool-reset',
      category: 'Tools',
      label: 'Reset Graph to Initial Baseline',
      sublabel: 'Restore clean topology and runbooks for tenant',
      icon: <RotateIcon size={13} className="text-rose-400" />,
      run: () => {
        onClose();
        onResetDemo();
      },
    },
  ];

  // Add graph nodes to search
  if (graphData && graphData.nodes) {
    const nodeActions: CommandAction[] = graphData.nodes.slice(0, 30).map((n: GraphNode) => ({
      id: `node-${n.data.id}`,
      category: 'Graph Nodes',
      label: `Jump to: ${n.data.name || n.data.id}`,
      sublabel: `Type: ${n.data.label || 'Entity'} · tenant_${currentTenant}`,
      icon: <DatabaseIcon size={12} className="text-[#3F9C96]" />,
      run: () => {
        onClose();
        onFocusNode(n.data.id);
      },
    }));
    actions.push(...nodeActions);
  }

  // Filter actions based on query
  const filtered = actions.filter((act) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      act.label.toLowerCase().includes(q) ||
      (act.sublabel && act.sublabel.toLowerCase().includes(q)) ||
      act.category.toLowerCase().includes(q)
    );
  });

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1 < filtered.length ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 >= 0 ? prev - 1 : filtered.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[selectedIndex]) {
        filtered[selectedIndex].run();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <div 
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/80 backdrop-blur-md p-4 overflow-y-auto modal-backdrop-lock overscroll-contain animate-in fade-in duration-100"
    >
      <div 
        className="w-full max-w-xl bg-[#101114] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col overscroll-contain"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Command Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/[0.08] bg-[#14151a]">
          <SearchIcon size={16} className="text-[#6ec4be]" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command, scenario, or graph node (e.g. 'Stripe', 'PaymentRouter')..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent text-sm text-[#f7f8f8] placeholder-[#62666d] focus:outline-none"
          />
          <kbd className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-white/[0.06] border border-white/[0.08] text-[#8a8f98]">
            ESC
          </kbd>
        </div>

        {/* Action List */}
        <div className="max-h-[380px] overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#8a8f98]">
              No commands or graph entities matching "{query}"
            </div>
          ) : (
            filtered.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => item.run()}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-white/[0.08] text-[#f7f8f8]'
                      : 'text-[#8a8f98] hover:text-[#d0d6e0] hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-5 h-5 rounded-md bg-white/[0.04] border border-white/[0.06] flex items-center justify-center shrink-0">
                      {item.icon}
                    </div>
                    <div className="min-w-0 truncate">
                      <div className={`font-medium ${isSelected ? 'text-[#f7f8f8]' : 'text-[#d0d6e0]'}`}>
                        {item.label}
                      </div>
                      {item.sublabel && (
                        <div className="text-[10px] text-[#62666d] truncate">{item.sublabel}</div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 ml-3">
                    <span className="text-[10px] font-mono text-[#62666d] bg-white/[0.03] px-1.5 py-0.5 rounded">
                      {item.category}
                    </span>
                    {isSelected && (
                      <kbd className="text-[10px] font-mono text-[#6ec4be] bg-[#3F9C96]/10 px-1 py-0.2 rounded border border-[#3F9C96]/20">
                        ↵
                      </kbd>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Command Palette Footer */}
        <div className="px-4 py-2 border-t border-white/[0.06] bg-[#0c0d10] flex items-center justify-between text-[11px] font-mono text-[#62666d]">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>ESC Close</span>
          </div>
          <div className="flex items-center gap-1 text-[#8a8f98]">
            <LayersIcon size={11} />
            <span>Linear Command Engine</span>
          </div>
        </div>
      </div>
    </div>
  );
};
