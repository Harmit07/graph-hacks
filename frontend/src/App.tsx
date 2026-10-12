import { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { GraphCanvas } from './components/GraphCanvas';
import { AgentTimeline } from './components/AgentTimeline';
import { AnswerTracePanel } from './components/AnswerTracePanel';
import { MemoryPanel } from './components/MemoryPanel';
import { TaskBoard } from './components/TaskBoard';
import { SessionControls } from './components/SessionControls';
import { IsolationModal } from './components/IsolationModal';
import { BenchmarkModal } from './components/BenchmarkModal';
import { TerminalIcon, ShieldIcon } from './components/LinearIcons';
import type { GraphData, AgentStepEvent, MemoryData, TaskItem } from './types';

export function App() {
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

  // Graph highlighting
  const [highlightedNodeIds, setHighlightedNodeIds] = useState<string[]>([]);
  const [highlightedEdgeIds, setHighlightedEdgeIds] = useState<string[]>([]);

  // Modals
  const [isIsolationOpen, setIsIsolationOpen] = useState<boolean>(false);
  const [isBenchmarkOpen, setIsBenchmarkOpen] = useState<boolean>(false);
  const [isResetting, setIsResetting] = useState<boolean>(false);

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

  const handleSelectTenant = (t: string) => {
    if (t === currentTenant) return;
    setCurrentTenant(t);
    setSteps([]);
    setFinalAnswerEvent(null);
    setHighlightedNodeIds([]);
    setHighlightedEdgeIds([]);
  };

  const handleNewSession = () => {
    const newId = `session-${Math.floor(1000 + Math.random() * 9000)}`;
    setSessionId(newId);
    setSteps([]);
    setFinalAnswerEvent(null);
    setHighlightedNodeIds([]);
    setHighlightedEdgeIds([]);
  };

  const handleResetDemo = async () => {
    setIsResetting(true);
    try {
      await fetch(`/api/tenants/${currentTenant}/reset`, { method: 'POST' });
      await refreshTenantData(currentTenant);
      handleNewSession();
    } catch (e) {
      console.error('Reset error:', e);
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
    setRightPanelTab('timeline');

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
                setRightPanelTab('answer');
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
    } finally {
      setIsResolving(false);
      await refreshTenantData(currentTenant);
    }
  };

  return (
    <div className="min-h-screen bg-[#08090a] text-[#f7f8f8] flex flex-col font-sans selection:bg-[#5e6ad2]/30 selection:text-white">
      {/* Linear Top Bar */}
      <Navbar
        currentTenant={currentTenant}
        onSelectTenant={handleSelectTenant}
        onOpenIsolation={() => setIsIsolationOpen(true)}
        onOpenBenchmark={() => setIsBenchmarkOpen(true)}
        onResetDemo={handleResetDemo}
        isResetting={isResetting}
      />

      {/* Main Container */}
      <main className="flex-1 p-4 lg:p-6 space-y-4 max-w-[1700px] w-full mx-auto flex flex-col">
        {/* Incident Trigger & Session Bar */}
        <SessionControls
          onTriggerAlert={handleTriggerAlert}
          onNewSession={handleNewSession}
          isStreaming={isStreaming}
          sessionId={sessionId}
        />

        {/* Top Split: Live Graph Canvas (Left) + Agent Timeline & Answer (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[580px]">
          {/* Graph Canvas */}
          <div className="lg:col-span-7 h-full">
            <GraphCanvas
              graphData={graphData}
              highlightedNodeIds={highlightedNodeIds}
              highlightedEdgeIds={highlightedEdgeIds}
            />
          </div>

          {/* Right Panel: Agent Activity Feed & Diagnosis */}
          <div className="lg:col-span-5 h-full flex flex-col linear-surface rounded-xl overflow-hidden">
            {/* Linear Segmented Tab Header */}
            <div className="flex border-b border-white/[0.06] bg-[#101114] px-3 py-2 gap-1.5">
              <button
                onClick={() => setRightPanelTab('timeline')}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
                  rightPanelTab === 'timeline'
                    ? 'bg-white/[0.08] text-white font-semibold'
                    : 'text-[#8a8f98] hover:text-[#d0d6e0] hover:bg-white/[0.04]'
                }`}
              >
                <TerminalIcon size={12} className={rightPanelTab === 'timeline' ? 'text-[#8b95e8]' : 'text-[#8a8f98]'} />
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
                <ShieldIcon size={12} className={rightPanelTab === 'answer' ? 'text-emerald-400' : 'text-[#8a8f98]'} />
                <span>Diagnosis & Remediation</span>
                {finalAnswerEvent && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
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
                />
              )}
            </div>
          </div>
        </div>

        {/* Bottom Split: Memory Panel (Left) + Task Board (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[380px]">
          <div className="lg:col-span-8 h-full">
            <MemoryPanel memoryData={memoryData} onRefresh={() => refreshTenantData(currentTenant)} />
          </div>
          <div className="lg:col-span-4 h-full">
            <TaskBoard tasks={tasks} />
          </div>
        </div>
      </main>

      {/* Modals */}
      <IsolationModal isOpen={isIsolationOpen} onClose={() => setIsIsolationOpen(false)} />
      <BenchmarkModal isOpen={isBenchmarkOpen} onClose={() => setIsBenchmarkOpen(false)} />
    </div>
  );
}

export default App;
