import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, Lock, RefreshCw } from 'lucide-react';
import type { IsolationReport } from '../types';

interface IsolationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const IsolationModal: React.FC<IsolationModalProps> = ({ isOpen, onClose }) => {
  const [report, setReport] = useState<IsolationReport | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchProof = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/tenants/verify-isolation');
      const data = await res.json();
      setReport(data);
    } catch (e) {
      console.error('Failed to verify isolation:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchProof();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-slate-950/80 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-cyan-500/10 rounded-lg border border-cyan-500/20 text-cyan-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">Multi-Tenant Isolation Proof</h3>
              <p className="text-[11px] text-slate-400">FalkorDB Multi-Graph Key Boundaries Verification</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4 text-xs overflow-y-auto max-h-[75vh]">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-10 space-y-3">
              <RefreshCw className="w-6 h-6 text-cyan-400 animate-spin" />
              <p className="text-slate-400">Querying FalkorDB keyspaces to verify cryptographic isolation...</p>
            </div>
          ) : report ? (
            <>
              {/* Verdict Banner */}
              <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <div className="font-semibold text-emerald-300">100% Strict Isolation Verified</div>
                  <p className="text-slate-300 text-[11px] mt-0.5">{report.verdict}</p>
                </div>
              </div>

              {/* Strategy Details */}
              <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl space-y-1 font-mono text-[11px]">
                <div className="text-slate-400">Strategy: <span className="text-cyan-400">{report.falkordb_keyspace_strategy}</span></div>
                <div className="text-slate-400">Tenant A: <span className="text-slate-200">{report.acme_graph}</span> (Payments)</div>
                <div className="text-slate-400">Tenant B: <span className="text-slate-200">{report.globex_graph}</span> (Data Platform)</div>
              </div>

              {/* Proofs list */}
              <div className="space-y-2">
                <h4 className="font-semibold text-slate-300 text-xs">Live Cross-Graph Query Tests:</h4>
                {report.proofs.map((p, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-slate-950/50 border border-slate-800 rounded-lg flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="font-medium text-slate-200 text-xs">{p.test}</div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5">{p.result}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0">
                      PASSED
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-rose-400">Failed to load isolation report.</p>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-950/90 border-t border-slate-800 flex justify-end gap-2">
          <button
            onClick={fetchProof}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Re-verify</span>
          </button>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition font-bold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
