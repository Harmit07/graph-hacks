import { useState, useEffect } from 'react';
import { useLockBodyScroll } from './hooks/useLockBodyScroll';
import { Navbar } from './components/Navbar';
import { GraphCanvas } from './components/GraphCanvas';
import { AgentTimeline } from './components/AgentTimeline';
import { AnswerTracePanel } from './components/AnswerTracePanel';
import { MemoryPanel } from './components/MemoryPanel';
import { TaskBoard } from './components/TaskBoard';
import { SessionControls } from './components/SessionControls';
import { IsolationModal } from './components/IsolationModal';
import { BenchmarkModal } from './components/BenchmarkModal';
import { IntegrationsModal } from './components/IntegrationsModal';
import { PostMortemModal } from './components/PostMortemModal';
import { CommandPalette } from './components/CommandPalette';
import { ToastContainer, type ToastMessage } from './components/Toast';
import { ProjectOverview } from './components/ProjectOverview';
import { TerminalIcon, ShieldIcon, MaximizeIcon, MinimizeIcon } from './components/LinearIcons';
import type { GraphData, AgentStepEvent, MemoryData, TaskItem } from './types';

export function App() {
  const [activeView, setActiveView] = useState<'console' | 'overview'>('overview');
  const [currentTenant, setCurrentTenant] = useState<string>('acme');
  const [sessionId, setSessionId] = useState<string>(() => `session-${Math.floor(1000 + Math.random() * 9000)}`);

  // Data states
  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [memoryData, setMemoryData] = useState<MemoryData | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);

  // Agent execution states
  const [steps, setSteps] = useState<AgentStepEvent[]>([]);
  const [finalAnswerEvent, setFinalAnswerEvent] = useState<AgentStepEvent | null>(null);
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [isResolving, setIsResolving] = useState<boolean>(false);
  const [isResolved, setIsResolved] = useState<boolean>(false);

  // Graph highlighting & focus
  const [highlightedNodeIds, setHighlightedNodeIds] = useState<string[]>([]);
  const [highlightedEdgeIds, setHighlightedEdgeIds] = useState<string[]>([]);
  const [focusedNodeId, setFocusedNodeId] = useState<string | null>(null);

  // Focus & Layout controls
  const [maximizedPanel, setMaximizedPanel] = useState<'none' | 'graph' | 'right'>('none');

  // Modals & Palette
  const [isIsolationOpen, setIsIsolationOpen] = useState<boolean>(false);
  const [isBenchmarkOpen, setIsBenchmarkOpen] = useState<boolean>(false);
  const [isIntegrationsOpen, setIsIntegrationsOpen] = useState<boolean>(false);
  const [isPostMortemOpen, setIsPostMortemOpen] = useState<boolean>(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState<boolean>(false);
  const [isResetting, setIsResetting] = useState<boolean>(false);

  // Lock background window & body scrolling whenever any modal is open
  const isAnyModalOpen = isIsolationOpen || isBenchmarkOpen || isIntegrationsOpen || isPostMortemOpen || isCommandPaletteOpen;
  useLockBodyScroll(isAnyModalOpen);

  // Toast notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (title: string, description?: string, type: 'success' | 'info' | 'warning' = 'success') => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, title, description, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Active right-side tab: 'timeline' | 'answer'
  const [rightPanelTab, setRightPanelTab] = useState<'timeline' | 'answer'>('timeline');

  // Load tenant graph, memory, and tasks
  const refreshTenantData = async (tenant = currentTenant) => {
    try {
      const [gRes, mRes, tRes] = await Promise.all([
        fetch(`/api/graph/${tenant}`),
        fetch(`/api/memory/${tenant}`),
        fetch(`/api/tasks/${tenant}`),
      ]);
      const [gData, mData, tData] = await Promise.all([gRes.json(), mRes.json(), tRes.json()]);
      setGraphData(gData);
      setMemoryData(mData);
      setTasks(tData.tasks || []);
    } catch (e) {
      console.error('Failed to load tenant graph data:', e);
    }
  };

  useEffect(() => {
    refreshTenantData(currentTenant);
  }, [currentTenant]);

  // Global ⌘K / Ctrl+K and Esc listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (maximizedPanel !== 'none') {
          setMaximizedPanel('none');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [maximizedPanel]);

  const handleSelectTenant = (t: string) => {
    if (t === currentTenant) return;
    setCurrentTenant(t);
    setSteps([]);
    setFinalAnswerEvent(null);
    setHighlightedNodeIds([]);
    setHighlightedEdgeIds([]);
    setFocusedNodeId(null);
    setIsResolved(false);
    addToast('Workspace Switched', `Active context switched to tenant_${t}`, 'info');
  };

  const handleNewSession = () => {
    const newId = `session-${Math.floor(1000 + Math.random() * 9000)}`;
    setSessionId(newId);
    setSteps([]);
    setFinalAnswerEvent(null);
    setHighlightedNodeIds([]);
    setHighlightedEdgeIds([]);
    setFocusedNodeId(null);
    setIsResolved(false);
    addToast('Clean Session Initialized', `Zero in-memory context: ${newId}`, 'info');
  };

  const handleResetDemo = async () => {
    setIsResetting(true);
    try {
      await fetch(`/api/tenants/${currentTenant}/reset`, { method: 'POST' });
      await refreshTenantData(currentTenant);
      handleNewSession();
      setIsResolved(false);
      addToast('Graph Baseline Restored', `Reset ${currentTenant} topology and runbooks to baseline`, 'success');
    } catch (e) {
      console.error('Reset error:', e);
      addToast('Reset Failed', 'Failed to communicate with FalkorDB', 'warning');
    } finally {
      setIsResetting(false);
    }
  };

  // SSE Incident Streaming
  const handleTriggerAlert = async (alertText: string, isSession2 = false) => {
    if (isStreaming) return;
    setIsStreaming(true);
    setSteps([]);
    setFinalAnswerEvent(null);
    setHighlightedNodeIds([]);
    setHighlightedEdgeIds([]);
    setFocusedNodeId(null);
    setIsResolved(false);
    setRightPanelTab('timeline');

    addToast(
      isSession2 ? 'Verifying Recall (Clean Session)' : 'Incident Alert Dispatched',
      'Autonomous swarm agents traversing FalkorDB graph...',
      'info'
    );

    // If Session 2 demo, generate new session ID to prove zero in-memory context!
    const effectiveSessionId = isSession2 ? `session-recall-${Math.floor(1000 + Math.random() * 9000)}` : sessionId;
    if (isSession2) {
      setSessionId(effectiveSessionId);
    }

    try {
      const res = await fetch('/api/incidents/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenant_id: currentTenant,
          alert: alertText,
          session_id: effectiveSessionId,
        }),
      });

      if (!res.body) throw new Error('ReadableStream not supported.');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const jsonStr = line.replace('data: ', '').trim();
            if (!jsonStr) continue;
            try {
              const event: AgentStepEvent = JSON.parse(jsonStr);
              setSteps((prev) => [...prev, event]);

              // Update graph highlights from tool results
              if (event.tool_result) {
                const nodeIds = (event.tool_result.nodes_visited || []).map((n) => n.id || n.name);
                const edgeIds = (event.tool_result.edges_visited || []).map(
                  (e) => `${e.source}->${e.target}:${e.type}`
                );

                setHighlightedNodeIds((prev) => Array.from(new Set([...prev, ...nodeIds])));
                setHighlightedEdgeIds((prev) => Array.from(new Set([...prev, ...edgeIds])));
              }

              if (event.step_type === 'final_answer') {
                setFinalAnswerEvent(event);
                // Delay tab switch by 2.2s so user can observe final graph traversal and execution logs
                setTimeout(() => {
                  setRightPanelTab('answer');
                }, 2200);
              }
            } catch (err) {
              console.error('Failed to parse SSE event:', err);
            }
          }
        }
      }
    } catch (e) {
      console.error('Streaming error:', e);
    } finally {
      setIsStreaming(false);
      // Refresh memory and tasks after run
      await refreshTenantData(currentTenant);
    }
  };

  // Resolve Incident (Historian Agent consolidation)
  const handleResolveIncident = async () => {
    if (isResolving) return;
    setIsResolving(true);
    setRightPanelTab('timeline');

    try {
      const res = await fetch('/api/incidents/resolve/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenant_id: currentTenant,
          session_id: sessionId,
          fix_description: 'Applied PROC-PAY-01: drained hung thread pool and set rate limiter on Stripe webhooks',
          procedure_id: 'PROC-PAY-01',
        }),
      });

      if (!res.body) throw new Error('ReadableStream not supported.');
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const jsonStr = line.replace('data: ', '').trim();
            if (!jsonStr) continue;
            try {
              const event: AgentStepEvent = JSON.parse(jsonStr);
              setSteps((prev) => [...prev, event]);
            } catch (err) {
              console.error('Error parsing resolve SSE:', err);
            }
          }
        }
      }
    } catch (e) {
      console.error('Resolution error:', e);
      addToast('Resolution Error', 'Failed to complete incident resolution', 'warning');
    } finally {
      setIsResolving(false);
      setIsResolved(true);
      await refreshTenantData(currentTenant);
      addToast('Incident Resolved & Memorized', 'PROC-PAY-01 procedure win rate updated (+3.7%) in FalkorDB', 'success');
    }
  };

  const handleGoToConsole = (autoSimulate: boolean = false, isSession2: boolean = false) => {
    setActiveView('console');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (autoSimulate) {
      setTimeout(() => {
        if (isSession2) {
          handleTriggerAlert('CRITICAL: Payment failure rate elevated on checkout-service, verify prior resolution runbook', true);
        } else {
          handleTriggerAlert('CRITICAL: Stripe payment webhook latency surged to 8500ms, checkout failure rate > 35%', false);
        }
      }, 350);
    }
  };

  return (
    <div className="min-h-screen bg-[#08090a] text-[#f7f8f8] flex flex-col font-sans selection:bg-[#3F9C96]/30 selection:text-white">
      {/* Linear Top Bar with View Switcher */}
      <Navbar
        currentTenant={currentTenant}
        onSelectTenant={handleSelectTenant}
        onOpenIsolation={() => setIsIsolationOpen(true)}
        onOpenBenchmark={() => setIsBenchmarkOpen(true)}
        onOpenIntegrations={() => setIsIntegrationsOpen(true)}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        onResetDemo={handleResetDemo}
        isResetting={isResetting}
        activeView={activeView}
        onSelectView={setActiveView}
      />

      {/* Main View Area */}
      {activeView === 'overview' ? (
        <main className="flex-1">
          <ProjectOverview
            onGoToConsole={handleGoToConsole}
            onOpenIsolation={() => setIsIsolationOpen(true)}
            onOpenBenchmark={() => setIsBenchmarkOpen(true)}
            onOpenIntegrations={() => setIsIntegrationsOpen(true)}
            onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
            currentTenant={currentTenant}
          />
        </main>
      ) : (
        <main className="flex-1 p-4 lg:p-6 space-y-4 max-w-[1700px] w-full mx-auto flex flex-col">
          {/* Incident Trigger & Session Bar */}
          <SessionControls
            onTriggerAlert={handleTriggerAlert}
          onNewSession={handleNewSession}
          isStreaming={isStreaming}
          sessionId={sessionId}
        />

        {/* Top Split: Live Graph Canvas (Left) + Agent Timeline & Answer (Right) */}
        <div className={`grid grid-cols-1 gap-4 transition-all duration-200 ${
          maximizedPanel === 'none' 
            ? 'lg:grid-cols-12 h-[580px]' 
            : 'grid-cols-1 h-[760px]'
        }`}>
          {/* Graph Canvas */}
          {(maximizedPanel === 'none' || maximizedPanel === 'graph') && (
            <div className={`${maximizedPanel === 'graph' ? 'col-span-1' : 'lg:col-span-7'} h-full transition-all`}>
              <GraphCanvas
                graphData={graphData}
                highlightedNodeIds={highlightedNodeIds}
                highlightedEdgeIds={highlightedEdgeIds}
                currentTenant={currentTenant}
                onFactAdded={() => {
                  refreshTenantData(currentTenant);
                  addToast('Fact Saved to Graph', 'Operational note connected via [:ABOUT] in FalkorDB', 'success');
                }}
                isMaximized={maximizedPanel === 'graph'}
                onToggleMaximize={() => setMaximizedPanel(maximizedPanel === 'graph' ? 'none' : 'graph')}
                focusedNodeId={focusedNodeId}
                isStreaming={isStreaming}
              />
            </div>
          )}

          {/* Right Panel: Agent Activity Feed & Diagnosis */}
          {(maximizedPanel === 'none' || maximizedPanel === 'right') && (
            <div className={`${maximizedPanel === 'right' ? 'col-span-1' : 'lg:col-span-5'} h-full flex flex-col linear-surface rounded-xl overflow-hidden transition-all`}>
              {/* Linear Segmented Tab Header */}
              <div className="flex items-center justify-between border-b border-white/[0.06] bg-[#101114] px-3 py-2 gap-1.5">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setRightPanelTab('timeline')}
                    className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
                      rightPanelTab === 'timeline'
                        ? 'bg-white/[0.08] text-white font-semibold'
                        : 'text-[#8a8f98] hover:text-[#d0d6e0] hover:bg-white/[0.04]'
                    }`}
                  >
                    <TerminalIcon size={12} className={rightPanelTab === 'timeline' ? 'text-[#6ec4be]' : 'text-[#8a8f98]'} />
                    <span>Execution Log</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-white/[0.06] text-[#d0d6e0]">
                      {steps.length}
                    </span>
                  </button>
                  <button
                    onClick={() => setRightPanelTab('answer')}
                    className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
                      rightPanelTab === 'answer'
                        ? 'bg-white/[0.08] text-white font-semibold'
                        : 'text-[#8a8f98] hover:text-[#d0d6e0] hover:bg-white/[0.04]'
                    }`}
                  >
                    <ShieldIcon size={12} className={rightPanelTab === 'answer' ? 'text-[#6ec4be]' : 'text-[#8a8f98]'} />
                    <span>Diagnosis & Remediation</span>
                    {finalAnswerEvent && <span className="w-1.5 h-1.5 rounded-full bg-[#3F9C96]" />}
                  </button>
                </div>

                {/* Right Panel Maximize Button */}
                <button
                  onClick={() => setMaximizedPanel(maximizedPanel === 'right' ? 'none' : 'right')}
                  className="p-1 text-[#8a8f98] hover:text-[#3F9C96] hover:bg-white/[0.05] rounded transition cursor-pointer"
                  title={maximizedPanel === 'right' ? 'Restore Split View' : 'Maximize Panel (⛶)'}
                >
                  {maximizedPanel === 'right' ? <MinimizeIcon size={13} /> : <MaximizeIcon size={13} />}
                </button>
              </div>

              {/* Tab Contents */}
              <div className="flex-1 overflow-hidden">
                {rightPanelTab === 'timeline' ? (
                  <AgentTimeline steps={steps} isStreaming={isStreaming} />
                ) : (
                  <AnswerTracePanel
                    finalAnswerEvent={finalAnswerEvent}
                    onResolveIncident={handleResolveIncident}
                    isResolving={isResolving}
                    onOpenPostMortem={() => setIsPostMortemOpen(true)}
                    isResolved={isResolved}
                    isMaximized={maximizedPanel === 'right'}
                    onToggleMaximize={() => setMaximizedPanel(maximizedPanel === 'right' ? 'none' : 'right')}
                  />
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Split: Memory Panel (Left) + Task Board (Right) */}
        {maximizedPanel === 'none' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[380px] animate-in fade-in duration-150">
            <div className="lg:col-span-8 h-full">
              <MemoryPanel 
                memoryData={memoryData} 
                currentTenant={currentTenant}
                onRefresh={() => refreshTenantData(currentTenant)} 
              />
            </div>
            <div className="lg:col-span-4 h-full">
              <TaskBoard tasks={tasks} />
            </div>
          </div>
        )}
      </main>
    )}

      {/* Command Palette (⌘K) */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onTriggerAlert={handleTriggerAlert}
        onSelectTenant={handleSelectTenant}
        onOpenWebhooks={() => setIsIntegrationsOpen(true)}
        onOpenSecurity={() => setIsIsolationOpen(true)}
        onOpenBenchmark={() => setIsBenchmarkOpen(true)}
        onOpenPostMortem={() => setIsPostMortemOpen(true)}
        onResetDemo={handleResetDemo}
        onFocusNode={(nodeId) => {
          setFocusedNodeId(nodeId);
          addToast('Focused Graph Entity', `Centered view on ${nodeId}`, 'info');
        }}
        graphData={graphData}
        currentTenant={currentTenant}
      />

      {/* Modals */}
      <IntegrationsModal
        isOpen={isIntegrationsOpen}
        onClose={() => setIsIntegrationsOpen(false)}
        onTriggerAlert={(alert) => {
          setIsIntegrationsOpen(false);
          handleTriggerAlert(alert);
        }}
        currentTenant={currentTenant}
      />
      <PostMortemModal
        isOpen={isPostMortemOpen}
        onClose={() => setIsPostMortemOpen(false)}
        finalAnswerEvent={finalAnswerEvent}
        sessionId={sessionId}
        tenantId={currentTenant}
      />
      <IsolationModal isOpen={isIsolationOpen} onClose={() => setIsIsolationOpen(false)} />
      <BenchmarkModal isOpen={isBenchmarkOpen} onClose={() => setIsBenchmarkOpen(false)} />

      {/* Floating Linear Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}

export default App;
