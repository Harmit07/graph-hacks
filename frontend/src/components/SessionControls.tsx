import React, { useState } from 'react';
import { Send, Play, Plus, History, Terminal } from 'lucide-react';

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
      {/* Top Demo Scenarios Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Scenario 1 & 2 Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Step 1 Button (Linear Primary Accent) */}
          <button
            onClick={handleSession1Demo}
            disabled={isStreaming}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold linear-btn-primary disabled:opacity-50 cursor-pointer active:scale-[0.98]"
          >
            <Play className="w-3 h-3 fill-white shrink-0" />
            <span>1. Trigger Outage (Session 1)</span>
          </button>

          {/* Step 2 Button (Linear Secondary Action) */}
          <button
            onClick={handleSession2Demo}
            disabled={isStreaming}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium linear-btn-secondary hover:text-white disabled:opacity-50 cursor-pointer active:scale-[0.98]"
          >
            <History className="w-3 h-3 text-[#8b95e8] shrink-0" />
            <span>2. Cross-Session Recall (Session 2)</span>
          </button>
        </div>

        {/* Active Session & New Session */}
        <div className="flex items-center justify-end gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#08090a] border border-white/[0.06] text-[11px] font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-[#5e6ad2]" />
            <span className="text-[#8a8f98]">Session:</span>
            <span className="text-[#d0d6e0] font-medium">{sessionId}</span>
          </div>

          <button
            onClick={onNewSession}
            disabled={isStreaming}
            className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium linear-btn-secondary cursor-pointer"
            title="Start new session with no chat history to test pure graph memory"
          >
            <Plus className="w-3 h-3" />
            <span>New Session</span>
          </button>
        </div>
      </div>

      {/* Linear Style Command Input Bar */}
      <form onSubmit={handleCustomSubmit} className="flex gap-2 pt-1 border-t border-white/[0.06]">
        <div className="relative flex-1 flex items-center">
          <Terminal className="w-3.5 h-3.5 text-[#62666d] absolute left-3 pointer-events-none" />
          <input
            type="text"
            placeholder="Type incident alert to dispatch agent swarm (e.g. 'stripe webhook retries saturating payment router')..."
            value={customAlert}
            onChange={(e) => setCustomAlert(e.target.value)}
            disabled={isStreaming}
            className="w-full bg-[#08090a] border border-white/[0.08] hover:border-white/[0.12] rounded-lg pl-8.5 pr-14 py-1.5 text-xs text-[#f7f8f8] placeholder-[#62666d] focus:outline-none focus:border-[#5e6ad2] focus:ring-1 focus:ring-[#5e6ad2]/40 transition"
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
          <Send className="w-3 h-3 text-[#8a8f98]" />
          <span className="hidden sm:inline">Dispatch</span>
        </button>
      </form>
    </div>
  );
};
