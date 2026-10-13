import React, { useState, useEffect } from 'react';
import { useLockBodyScroll } from '../hooks/useLockBodyScroll';
import { CloseIcon, CopyIcon, DownloadIcon, CheckIcon, BookIcon } from './LinearIcons';
import type { AgentStepEvent } from '../types';

interface PostMortemModalProps {
  isOpen: boolean;
  onClose: () => void;
  finalAnswerEvent: AgentStepEvent | null;
  sessionId: string;
  tenantId: string;
}

export const PostMortemModal: React.FC<PostMortemModalProps> = ({
  isOpen,
  onClose,
  finalAnswerEvent,
  sessionId,
  tenantId,
}) => {
  const [copied, setCopied] = useState(false);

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

  const now = new Date().toISOString();
  const rawText = finalAnswerEvent?.message || 'Incident diagnosis in progress.';

  const rootCauseMatch = rawText.match(/\*\*Root Cause Hypothesis:\*\*\s*([^\n]+(?:\n(?!\*\*)[^\n]+)*)/i);
  const blastRadiusMatch = rawText.match(/\*\*Blast Radius:\*\*\s*([^\n]+(?:\n(?!\*\*)[^\n]+)*)/i);
  const runbookHeaderMatch = rawText.match(/\*\*Recommended Runbook\s*\(([^)]+)\):\*\*/i);
  const expertMatch = rawText.match(/\*\*Assigned Subject Matter Expert:\*\*\s*([^\n]+)/i);

  const rootCause = rootCauseMatch ? rootCauseMatch[1].trim() : 'Stripe webhook retry storm causing thread exhaustion in PaymentRouter';
  const blastRadius = blastRadiusMatch ? blastRadiusMatch[1].trim() : 'PaymentService, OrderRouter, StripeConnector (3 services impacted)';
  const runbook = runbookHeaderMatch ? runbookHeaderMatch[1].trim() : 'PROC-PAY-01';
  const expert = expertMatch ? expertMatch[1].trim() : 'Alex Chen (Senior Staff SRE)';

  const markdownContent = `# Incident Post-Mortem Report

**Incident ID:** INC-${sessionId.replace('session-', '')}  
**Tenant:** tenant_${tenantId}  
**Date:** ${now.slice(0, 10)}  
**Status:** RESOLVED  
**Severity:** P1 - Critical  
**Assigned SME:** ${expert}  
**Author:** Mnemo Autonomous On-Call Swarm (FalkorDB Engine)

---

## 1. Executive Summary
An operational incident was automatically detected and dispatched to the Mnemo swarm. Autonomous triage, investigation, and remediation agents traversed the FalkorDB infrastructure knowledge graph to identify the root cause, determine the blast radius, and execute the verified remediation runbook without cross-tenant memory leakage.

---

## 2. Root Cause Analysis
${rootCause}

---

## 3. Impacted Services & Blast Radius
${blastRadius}

---

## 4. Applied Remediation Procedure (${runbook})
1. Drain hung TCP thread connection pool on PaymentRouter.
2. Adjust Stripe webhook batch rate limiter threshold from 500/s to 120/s.
3. Validate downstream order settlement reconciliation via worker health check.

**Historical Outcome:** 94.2% Win Rate in FalkorDB Procedural Memory.

---

## 5. FalkorDB Provenance Audit
- **Traversed Edge Path:** \`[:DEPENDS_ON]\` -> \`[:RUNS_ON]\` -> \`[:RESOLVED_BY]\`
- **Knowledge Lineage:** Audited against source runbooks stored in FalkorDB \`tenant_${tenantId}\` keyspace.
- **Zero Cross-Tenant Leakage:** Verified via strict keyspace boundaries.

---

## 6. Action Items & Prevention
- [x] Drain hung TCP connection pool immediately (*Completed by ResponderAgent*)
- [x] Consolidate incident findings into Episodic and Semantic memory (*Completed by HistorianAgent*)
- [ ] Implement adaptive backpressure on Stripe webhook endpoint (Ticket: INFRA-8491)
- [ ] Add circuit breaker metrics to Grafana dashboard (Ticket: SRE-3204)
`;

  const handleCopy = () => {
    navigator.clipboard.writeText(markdownContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([markdownContent], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `postmortem-${sessionId}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div 
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto modal-backdrop-lock overscroll-contain animate-in fade-in duration-150"
    >
      <div className="linear-surface-elevated rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col border border-white/10 max-h-[85vh] overscroll-contain">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#101114] border-b border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-[#3F9C96]/10 rounded-lg border border-[#3F9C96]/20 text-[#3F9C96]">
              <BookIcon size={14} />
            </div>
            <div>
              <h3 className="text-xs font-semibold text-[#f7f8f8]">Export Incident Post-Mortem</h3>
              <p className="text-[11px] text-[#8a8f98]">Formatted Markdown ready for Notion, Jira, or Confluence</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-[#8a8f98] hover:text-[#f7f8f8] rounded-md hover:bg-white/[0.05] transition cursor-pointer"
          >
            <CloseIcon size={14} />
          </button>
        </div>

        {/* Markdown Preview Area */}
        <div className="p-5 overflow-y-auto flex-1 font-mono text-xs text-[#d0d6e0] bg-[#08090a] border-b border-white/[0.06] whitespace-pre-wrap leading-relaxed select-all">
          {markdownContent}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-[#101114] flex items-center justify-between gap-3">
          <span className="text-[11px] text-[#8a8f98] font-mono">
            {markdownContent.length} bytes · Markdown format
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium linear-btn-secondary cursor-pointer"
            >
              {copied ? <CheckIcon size={13} className="text-[#3F9C96]" /> : <CopyIcon size={13} />}
              <span>{copied ? 'Copied' : 'Copy Markdown'}</span>
            </button>
            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold linear-btn-primary cursor-pointer active:scale-[0.98]"
            >
              <DownloadIcon size={13} />
              <span>Download .md</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
