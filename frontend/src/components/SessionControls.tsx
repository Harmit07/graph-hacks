import React, { useState } from 'react';
import { 
  GitForkIcon, 
  TerminalIcon, 
  ArrowRightIcon, 
  RotateIcon,
  PriorityUrgentIcon,
  ClockIcon
} from './LinearIcons';

interface SessionControlsProps {
  onTriggerAlert: (alertText: string, isSession2?: boolean) => void;
  onNewSession: () => void;
  isStreaming: boolean;
  sessionId: string;
}

export const SessionControls: React.FC<SessionControlsProps> = ({
  onTriggerAlert,
  onNewSession,
  isStreaming,
  sessionId,
}) => {
  const [customAlert, setCustomAlert] = useState('');

  const handleSession1Demo = () => {
    onTriggerAlert('checkout latency is spiking and payment confirmations are delayed', false);
  };

  const handleSession2Demo = () => {
    onTriggerAlert('payment confirmations delayed and checkout timing out', true);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customAlert.trim() || isStreaming) return;
    onTriggerAlert(customAlert.trim(), false);
    setCustomAlert('');
  };

  return (
    <div className="linear-surface rounded-xl p-3.5 space-y-3">
      {/* Top Incident Scenarios & Context Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Incident Trigger Scenarios */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Scenario 1: Fresh Outage */}
          <button
            onClick={handleSession1Demo}
            disabled={isStreaming}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold linear-btn-primary disabled:opacity-50 cursor-pointer active:scale-[0.98]"
            title="Session 1: Investigates incident from scratch, traverses graph, and recommends runbook"
          >
            <PriorityUrgentIcon size={13} className="text-white" />
            <span>Simulate Outage: Stripe Webhooks</span>
          </button>

          {/* Scenario 2: Cross-Session Recall */}
          <button
            onClick={handleSession2Demo}
            disabled={isStreaming}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium linear-btn-secondary hover:text-white disabled:opacity-50 cursor-pointer active:scale-[0.98]"
            title="Session 2: New session with zero memory, recalling prior procedure from FalkorDB graph"
          >
            <GitForkIcon size={13} className="text-[#6ec4be]" />
            <span>Verify Recall: Fresh Session ID</span>
          </button>
        </div>

        {/* Incident Session Identifier & Reset */}
        <div className="flex items-center justify-end gap-2">
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#08090a] border border-white/[0.06] text-[11px] font-mono">
            <ClockIcon size={12} className="text-[#8a8f98]" />
            <span className="text-[#8a8f98]">Session:</span>
            <span className="text-[#d0d6e0] font-medium">{sessionId}</span>
          </div>

          <button
            onClick={onNewSession}
            disabled={isStreaming}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium linear-btn-secondary cursor-pointer"
            title="Start fresh session with clean context"
          >
            <RotateIcon size={11} className="text-[#8a8f98]" />
            <span>New Session</span>
          </button>
        </div>
      </div>

      {/* Linear Style Command Dispatch Input */}
      <form onSubmit={handleCustomSubmit} className="flex gap-2 pt-1 border-t border-white/[0.06]">
        <div className="relative flex-1 flex items-center">
          <TerminalIcon size={13} className="text-[#62666d] absolute left-3 pointer-events-none" />
          <input
            type="text"
            placeholder="Dispatch alert or query (e.g. 'stripe webhook retries saturating payment router')..."
            value={customAlert}
            onChange={(e) => setCustomAlert(e.target.value)}
            disabled={isStreaming}
            className="w-full bg-[#08090a] border border-white/[0.08] hover:border-white/[0.12] rounded-lg pl-8.5 pr-14 py-1.5 text-xs text-[#f7f8f8] placeholder-[#62666d] focus:outline-none focus:border-[#3F9C96] focus:ring-1 focus:ring-[#3F9C96]/40 transition"
          />
          <kbd className="absolute right-2.5 px-1.5 py-0.5 rounded text-[10px] font-mono bg-white/[0.05] border border-white/[0.08] text-[#8a8f98] pointer-events-none">
            ⏎ Enter
          </kbd>
        </div>
        <button
          type="submit"
          disabled={!customAlert.trim() || isStreaming}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium linear-btn-secondary disabled:opacity-30 cursor-pointer shrink-0"
        >
          <span>Dispatch</span>
          <ArrowRightIcon size={12} />
        </button>
      </form>
    </div>
  );
};
