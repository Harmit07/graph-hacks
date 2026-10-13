import React, { useState, useEffect } from 'react';
import { useLockBodyScroll } from '../hooks/useLockBodyScroll';
import { GaugeIcon, PlayScenarioIcon, RotateIcon, CloseIcon } from './LinearIcons';
import type { BenchmarkResult } from '../types';

interface BenchmarkModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BenchmarkModal: React.FC<BenchmarkModalProps> = ({ isOpen, onClose }) => {
  const [concurrency, setConcurrency] = useState(10);
  const [totalRequests, setTotalRequests] = useState(30);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BenchmarkResult | null>(null);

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

  const runBenchmark = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/benchmark/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ concurrency, total_requests: totalRequests }),
      });
      const data = await res.json();
      setResult(data);
    } catch (e) {
      console.error('Benchmark failed:', e);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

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
            <div className="p-1.5 bg-white/[0.04] rounded-lg border border-white/[0.08] text-amber-400">
              <GaugeIcon size={14} />
            </div>
            <div>
              <h3 className="text-xs font-semibold text-[#f7f8f8]">Concurrency Benchmark</h3>
              <p className="text-[11px] text-[#8a8f98]">Throughput & Latency Profile across Parallel Tenant Graphs</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-[#8a8f98] hover:text-[#f7f8f8] rounded-md hover:bg-white/[0.05] transition cursor-pointer"
          >
            <CloseIcon size={14} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-3.5 text-xs overflow-y-auto max-h-[75vh]">
          {/* Controls */}
          <div className="grid grid-cols-2 gap-3 p-3 bg-[#08090a] border border-white/[0.06] rounded-lg">
            <div>
              <label className="text-[11px] text-[#8a8f98] font-medium block mb-1">Parallel Swarm Clients (N):</label>
              <input
                type="number"
                min={2}
                max={30}
                value={concurrency}
                onChange={(e) => setConcurrency(Number(e.target.value))}
                className="w-full bg-[#101114] border border-white/[0.08] rounded-md px-2.5 py-1.5 text-[#f7f8f8] font-mono text-xs focus:outline-none focus:border-[#3F9C96]"
              />
            </div>
            <div>
              <label className="text-[11px] text-[#8a8f98] font-medium block mb-1">Total Graph Queries:</label>
              <input
                type="number"
                min={10}
                max={100}
                value={totalRequests}
                onChange={(e) => setTotalRequests(Number(e.target.value))}
                className="w-full bg-[#101114] border border-white/[0.08] rounded-md px-2.5 py-1.5 text-[#f7f8f8] font-mono text-xs focus:outline-none focus:border-[#3F9C96]"
              />
            </div>
          </div>

          <button
            onClick={runBenchmark}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-xs font-semibold linear-btn-primary disabled:opacity-50 cursor-pointer active:scale-[0.98]"
          >
            {loading ? (
              <>
                <RotateIcon size={13} className="animate-spin" />
                <span>Benchmarking FalkorDB Multi-Tenant Graphs...</span>
              </>
            ) : (
              <>
                <PlayScenarioIcon size={11} className="fill-white" />
                <span>Run Concurrency Benchmark</span>
              </>
            )}
          </button>

          {/* Results Display */}
          {result && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-3 bg-[#08090a] border border-white/[0.06] rounded-lg">
                  <div className="text-[10px] text-[#8a8f98] font-mono uppercase tracking-wider">Throughput</div>
                  <div className="text-base font-semibold text-[#f7f8f8] font-mono mt-0.5">
                    {result.throughput_req_per_sec} <span className="text-[10px] text-[#8a8f98] font-normal">req/s</span>
                  </div>
                </div>
                <div className="p-3 bg-[#08090a] border border-white/[0.06] rounded-lg">
                  <div className="text-[10px] text-[#8a8f98] font-mono uppercase tracking-wider">Median (p50)</div>
                  <div className="text-base font-semibold text-[#f7f8f8] font-mono mt-0.5">
                    {result.latency_ms.p50} <span className="text-[10px] text-[#8a8f98] font-normal">ms</span>
                  </div>
                </div>
                <div className="p-3 bg-[#08090a] border border-white/[0.06] rounded-lg">
                  <div className="text-[10px] text-[#8a8f98] font-mono uppercase tracking-wider">Tail (p95)</div>
                  <div className="text-base font-semibold text-[#d0d6e0] font-mono mt-0.5">
                    {result.latency_ms.p95} <span className="text-[10px] text-[#8a8f98] font-normal">ms</span>
                  </div>
                </div>
              </div>

              {/* Detailed Breakdown */}
              <div className="p-3 bg-[#08090a] border border-white/[0.06] rounded-lg space-y-1 font-mono text-[11px]">
                <div className="flex justify-between text-[#8a8f98]">
                  <span>Fastest Query (min):</span>
                  <span className="text-[#f7f8f8]">{result.latency_ms.min} ms</span>
                </div>
                <div className="flex justify-between text-[#8a8f98]">
                  <span>Average Latency:</span>
                  <span className="text-[#f7f8f8]">{result.latency_ms.avg} ms</span>
                </div>
                <div className="flex justify-between text-[#8a8f98]">
                  <span>99th Percentile (p99):</span>
                  <span className="text-[#f7f8f8]">{result.latency_ms.p99} ms</span>
                </div>
                <div className="flex justify-between text-[#8a8f98]">
                  <span>Total Elapsed Time:</span>
                  <span className="text-[#f7f8f8]">{result.total_time_seconds} s</span>
                </div>
                <div className="flex justify-between text-[#8a8f98] pt-1 border-t border-white/[0.04] text-[10px]">
                  <span>Benchmark Artifact:</span>
                  <span className="text-[#6ec4be]">benchmark_results.json</span>
                </div>
              </div>
            </div>
          )}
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
