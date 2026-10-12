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
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 space-y-3">
      {/* Quick Demo Script Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <button
            onClick={handleSession1Demo}
            disabled={isStreaming}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition disabled:opacity-50 shadow-md shadow-cyan-500/10 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-slate-950" />
            <span>1. Run Session 1 Demo (Checkout Alert)</span>
          </button>

          <button
            onClick={handleSession2Demo}
            disabled={isStreaming}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-500 hover:bg-purple-400 text-slate-950 transition disabled:opacity-50 shadow-md shadow-purple-500/10 cursor-pointer"
          >
            <History className="w-3.5 h-3.5 text-slate-950" />
            <span>2. Run Session 2 Demo (Pure Graph Recall)</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-slate-400">
            Session: <span className="text-cyan-300 font-bold">{sessionId}</span>
          </span>
          <button
            onClick={onNewSession}
            disabled={isStreaming}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            title="Start New Session"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Session</span>
          </button>
        </div>
      </div>

      {/* Custom Alert Input */}
      <form onSubmit={handleCustomSubmit} className="flex gap-2">
        <input
          type="text"
          placeholder="Report an incident (e.g. 'stripe webhook retries saturating payment router', 'postgres replica lag', etc.)..."
          value={customAlert}
          onChange={(e) => setCustomAlert(e.target.value)}
          disabled={isStreaming}
          className="flex-1 bg-slate-950/80 border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition"
        />
        <button
          type="submit"
          disabled={!customAlert.trim() || isStreaming}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-slate-100 transition disabled:opacity-50 cursor-pointer shadow-md shadow-cyan-600/20"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Dispatch Agents</span>
        </button>
      </form>
    </div>
  );
};
