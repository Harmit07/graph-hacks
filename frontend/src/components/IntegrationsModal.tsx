import React, { useState, useEffect } from 'react';
import { useLockBodyScroll } from '../hooks/useLockBodyScroll';
import { 
  CloseIcon, 
  WebhookIcon, 
  CopyIcon, 
  CheckIcon, 
  PlayScenarioIcon 
} from './LinearIcons';

interface IntegrationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTriggerAlert: (alertText: string) => void;
  currentTenant: string;
}

export const IntegrationsModal: React.FC<IntegrationsModalProps> = ({
  isOpen,
  onClose,
  onTriggerAlert,
  currentTenant,
}) => {
  const [copied, setCopied] = useState(false);
  const webhookUrl = `${window.location.protocol}//${window.location.hostname}:8000/api/webhooks/alert`;

  // Lock background window & body scrolling completely
  useLockBodyScroll(isOpen);

  // Handle Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSimulateWebhook = (source: 'pagerduty' | 'datadog' | 'slack', title: string, details: string) => {
    const formatted = `[${source.toUpperCase()} P1] ${title}: ${details}`;
    onTriggerAlert(formatted);
    onClose();
  };

  return (
    <div 
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto modal-backdrop-lock overscroll-contain animate-in fade-in duration-150"
    >
      <div className="linear-surface-elevated rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden flex flex-col border border-white/10 overscroll-contain">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#101114] border-b border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-[#3F9C96]/10 rounded-lg border border-[#3F9C96]/20 text-[#3F9C96]">
              <WebhookIcon size={14} />
            </div>
            <div>
              <h3 className="text-xs font-semibold text-[#f7f8f8]">Live Alert Webhooks & Ingestion</h3>
              <p className="text-[11px] text-[#8a8f98]">Connect PagerDuty, Datadog, or Slack directly into FalkorDB</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-[#8a8f98] hover:text-[#f7f8f8] rounded-md hover:bg-white/[0.05] transition cursor-pointer"
          >
            <CloseIcon size={14} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 text-xs overflow-y-auto max-h-[75vh]">
          {/* Active Webhook URL Box */}
          <div className="p-3 bg-[#08090a] border border-white/[0.08] rounded-xl space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-mono text-[#8a8f98] uppercase tracking-wider">Live Webhook Endpoint</span>
              <span className="text-[10px] font-mono text-[#3F9C96] bg-[#3F9C96]/10 px-2 py-0.5 rounded border border-[#3F9C96]/20">
                POST /api/webhooks/alert
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 p-2 bg-[#101114] border border-white/[0.06] rounded-lg">
              <span className="font-mono text-[11px] text-[#f7f8f8] truncate select-all">
                {webhookUrl}
              </span>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium linear-btn-secondary cursor-pointer shrink-0"
              >
                {copied ? <CheckIcon size={12} className="text-[#3F9C96]" /> : <CopyIcon size={12} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <p className="text-[10px] text-[#8a8f98]">
              Configure this webhook URL in PagerDuty services or Datadog Monitor webhooks to dispatch swarms automatically.
            </p>
          </div>

          {/* Quick Simulation Triggers */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-[#f7f8f8] text-xs">Simulate Production Alerts:</h4>
              <span className="text-[10px] font-mono text-[#8a8f98]">Target: tenant_{currentTenant}</span>
            </div>

            {/* PagerDuty */}
            <div className="p-3 bg-[#121316] border border-white/[0.07] hover:border-white/[0.14] rounded-lg flex items-center justify-between gap-3 transition">
              <div>
                <div className="flex items-center gap-1.5 font-medium text-[#f7f8f8] text-xs">
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
                    PagerDuty P1
                  </span>
                  <span>PaymentRouter High Latency Alert</span>
                </div>
                <p className="text-[11px] text-[#8a8f98] mt-1 font-mono">
                  stripe webhook retries saturating payment router connection pool
                </p>
              </div>
              <button
                onClick={() => handleSimulateWebhook('pagerduty', 'PaymentRouter Latency Spike', 'stripe webhook retries saturating connection pool')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold linear-btn-primary shrink-0 cursor-pointer"
              >
                <PlayScenarioIcon size={10} className="fill-white" />
                <span>Simulate</span>
              </button>
            </div>

            {/* Datadog */}
            <div className="p-3 bg-[#121316] border border-white/[0.07] hover:border-white/[0.14] rounded-lg flex items-center justify-between gap-3 transition">
              <div>
                <div className="flex items-center gap-1.5 font-medium text-[#f7f8f8] text-xs">
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    Datadog Monitor
                  </span>
                  <span>Checkout Service 504 Timeout Surge</span>
                </div>
                <p className="text-[11px] text-[#8a8f98] mt-1 font-mono">
                  checkout timing out and payment confirmations delayed
                </p>
              </div>
              <button
                onClick={() => handleSimulateWebhook('datadog', 'Checkout 504 Surge', 'checkout timing out and payment confirmations delayed')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold linear-btn-primary shrink-0 cursor-pointer"
              >
                <PlayScenarioIcon size={10} className="fill-white" />
                <span>Simulate</span>
              </button>
            </div>

            {/* Slack */}
            <div className="p-3 bg-[#121316] border border-white/[0.07] hover:border-white/[0.14] rounded-lg flex items-center justify-between gap-3 transition">
              <div>
                <div className="flex items-center gap-1.5 font-medium text-[#f7f8f8] text-xs">
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-medium bg-[#3F9C96]/10 text-[#3F9C96] border border-[#3F9C96]/20">
                    Slack War Room
                  </span>
                  <span>/mnemo incident: orders failing to settle</span>
                </div>
                <p className="text-[11px] text-[#8a8f98] mt-1 font-mono">
                  settlement thread pool exhausted on stripe webhook burst
                </p>
              </div>
              <button
                onClick={() => handleSimulateWebhook('slack', 'Slack War-Room /mnemo', 'settlement thread pool exhausted on stripe webhook burst')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold linear-btn-primary shrink-0 cursor-pointer"
              >
                <PlayScenarioIcon size={10} className="fill-white" />
                <span>Simulate</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#101114] border-t border-white/[0.06] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold linear-btn-secondary cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
