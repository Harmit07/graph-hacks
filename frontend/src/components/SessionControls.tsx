import React, { useState } from 'react';
import { Send, Play, Plus, History } from 'lucide-react';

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
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3.5 backdrop-blur-sm">
      {/* Top Demo Scenarios Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Scenario 1 & 2 Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Step 1 Button */}
          <button
            onClick={handleSession1Demo}
            disabled={isStreaming}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 transition shadow-lg shadow-cyan-500/20 disabled:opacity-50 cursor-pointer active:scale-95"
          >
            <Play className="w-3.5 h-3.5 fill-slate-950 shrink-0" />
            <span>1. Trigger Outage (Session 1)</span>
          </button>

          {/* Step 2 Button */}
          <button
            onClick={handleSession2Demo}
            disabled={isStreaming}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white transition shadow-lg shadow-purple-500/20 disabled:opacity-50 cursor-pointer active:scale-95"
          >
            <History className="w-3.5 h-3.5 shrink-0" />
            <span>2. Pure Graph Recall (Session 2)</span>
          </button>
        </div>

        {/* Active Session & New Session */}
        <div className="flex items-center justify-end gap-2.5">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] font-mono">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-slate-400">Active Session:</span>
            <span className="text-cyan-300 font-bold">{sessionId}</span>
          </div>

          <button
            onClick={onNewSession}
            disabled={isStreaming}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
            title="Start a new session without chat history to test cross-session graph memory"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Session</span>
          </button>
        </div>
      </div>

      {/* Custom Alert Input */}
      <form onSubmit={handleCustomSubmit} className="flex gap-2 pt-1 border-t border-slate-800/80">
        <div className="relative flex-1">
          <input
            type="text"
            placeholder="Or type a custom incident (e.g. 'stripe webhook retries saturating payment router', 'redis cache eviction spike')..."
            value={customAlert}
            onChange={(e) => setCustomAlert(e.target.value)}
            disabled={isStreaming}
            className="w-full bg-slate-950/90 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/50 transition"
          />
        </div>
        <button
          type="submit"
          disabled={!customAlert.trim() || isStreaming}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 hover:text-cyan-300 text-slate-300 border border-slate-700 transition disabled:opacity-40 cursor-pointer shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Dispatch Swarm</span>
        </button>
      </form>
    </div>
  );
};
