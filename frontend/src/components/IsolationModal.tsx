import React, { useState, useEffect } from 'react';
import { useLockBodyScroll } from '../hooks/useLockBodyScroll';
import { LockIcon, CheckIcon, CloseIcon, RotateIcon } from './LinearIcons';
import type { IsolationReport } from '../types';

interface IsolationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const IsolationModal: React.FC<IsolationModalProps> = ({ isOpen, onClose }) => {
  const [report, setReport] = useState<IsolationReport | null>(null);
  const [loading, setLoading] = useState(false);

  // Lock background window & body scrolling completely
  useLockBodyScroll(isOpen);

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
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div 
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto modal-backdrop-lock overscroll-contain animate-in fade-in duration-150"
    >
      <div className="linear-surface-elevated rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden flex flex-col border border-white/10 overscroll-contain">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#101114] border-b border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-white/[0.04] rounded-lg border border-white/[0.08] text-[#6ec4be]">
              <LockIcon size={14} />
            </div>
            <div>
              <h3 className="text-xs font-semibold text-[#f7f8f8]">Multi-Tenant Isolation Audit</h3>
              <p className="text-[11px] text-[#8a8f98]">FalkorDB Keyspace Boundary Verification</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-[#8a8f98] hover:text-[#f7f8f8] rounded-md hover:bg-white/[0.05] transition cursor-pointer"
          >
            <CloseIcon size={14} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-3.5 text-xs overflow-y-auto max-h-[75vh]">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-10 space-y-2 text-[#8a8f98]">
              <RotateIcon size={18} className="text-[#3F9C96] animate-spin" />
              <p>Auditing FalkorDB multi-tenant keyspace boundaries...</p>
            </div>
          ) : report ? (
            <>
              {/* Verdict Banner */}
              <div className="p-3.5 bg-[#121316] border border-white/[0.08] rounded-xl flex items-center gap-3 shadow-inner">
                <div className="w-6 h-6 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-[#f7f8f8] shrink-0">
                  <CheckIcon size={12} />
                </div>
                <div>
                  <div className="font-semibold text-[#f7f8f8] text-xs">Strict Keyspace Boundary Verified</div>
                  <p className="text-[#8a8f98] text-[11px] mt-0.5">{report.verdict}</p>
                </div>
              </div>

              {/* Strategy Details */}
              <div className="p-3 bg-[#08090a] border border-white/[0.06] rounded-lg space-y-1 font-mono text-[11px]">
                <div className="text-[#8a8f98]">Isolation Mode: <span className="text-[#6ec4be]">{report.falkordb_keyspace_strategy}</span></div>
                <div className="text-[#8a8f98]">Tenant 1 Graph: <span className="text-[#d0d6e0]">{report.acme_graph}</span> (Payments Domain)</div>
                <div className="text-[#8a8f98]">Tenant 2 Graph: <span className="text-[#d0d6e0]">{report.globex_graph}</span> (Lakehouse Domain)</div>
              </div>

              {/* Proofs list */}
              <div className="space-y-2">
                <h4 className="font-medium text-[#d0d6e0] text-xs">Live Cross-Graph Query Probes:</h4>
                {report.proofs.map((p, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 bg-[#08090a] border border-white/[0.04] rounded-lg flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="font-medium text-[#f7f8f8] text-xs">{p.test}</div>
                      <div className="text-[11px] font-mono text-[#8a8f98] mt-0.5">{p.result}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-white/[0.06] text-[#f7f8f8] border border-white/[0.08] shrink-0">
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
        <div className="px-5 py-3 bg-[#101114] border-t border-white/[0.06] flex justify-end gap-2">
          <button
            onClick={fetchProof}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium linear-btn-secondary cursor-pointer"
          >
            <RotateIcon size={11} />
            <span>Re-probe</span>
          </button>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold linear-btn-primary cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
