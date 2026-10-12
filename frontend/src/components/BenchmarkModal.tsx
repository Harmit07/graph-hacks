import React, { useState } from 'react';
import { X, Zap, Play, RefreshCw } from 'lucide-react';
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-slate-950/80 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-500/10 rounded-lg border border-amber-500/20 text-amber-400">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">Multi-Agent Concurrency Benchmark</h3>
              <p className="text-[11px] text-slate-400">Measured p50/p95 latency across parallel tenant graphs</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-xs overflow-y-auto max-h-[75vh]">
          {/* Controls */}
          <div className="grid grid-cols-2 gap-3 p-3 bg-slate-950/70 border border-slate-800 rounded-xl">
            <div>
              <label className="text-[11px] text-slate-400 font-medium block mb-1">Concurrent Agents (N):</label>
              <input
                type="number"
                min={2}
                max={30}
                value={concurrency}
                onChange={(e) => setConcurrency(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 font-mono text-xs focus:outline-cyan-500"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 font-medium block mb-1">Total Tool Queries:</label>
              <input
                type="number"
                min={10}
                max={100}
                value={totalRequests}
                onChange={(e) => setTotalRequests(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 font-mono text-xs focus:outline-cyan-500"
              />
            </div>
          </div>

          <button
            onClick={runBenchmark}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition disabled:opacity-50 shadow-lg shadow-amber-500/10 cursor-pointer"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Running Parallel Graph Queries in FalkorDB...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-slate-950" />
                <span>Execute Concurrency Benchmark</span>
              </>
            )}
          </button>

          {/* Results Display */}
          {result && (
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-3 bg-slate-950/90 border border-slate-800 rounded-xl">
                  <div className="text-[10px] text-slate-500 font-mono">Throughput</div>
                  <div className="text-lg font-bold text-cyan-400 font-mono mt-0.5">
                    {result.throughput_req_per_sec} <span className="text-[10px] text-slate-400 font-normal">req/s</span>
                  </div>
                </div>
                <div className="p-3 bg-slate-950/90 border border-slate-800 rounded-xl">
                  <div className="text-[10px] text-slate-500 font-mono">Median (p50)</div>
                  <div className="text-lg font-bold text-emerald-400 font-mono mt-0.5">
                    {result.latency_ms.p50} <span className="text-[10px] text-slate-400 font-normal">ms</span>
                  </div>
                </div>
                <div className="p-3 bg-slate-950/90 border border-slate-800 rounded-xl">
                  <div className="text-[10px] text-slate-500 font-mono">Tail Latency (p95)</div>
                  <div className="text-lg font-bold text-amber-400 font-mono mt-0.5">
                    {result.latency_ms.p95} <span className="text-[10px] text-slate-400 font-normal">ms</span>
                  </div>
                </div>
              </div>

              {/* Detailed Breakdown */}
              <div className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1.5 font-mono text-[11px]">
                <div className="flex justify-between text-slate-400">
                  <span>Fastest Query (min):</span>
                  <span className="text-slate-200">{result.latency_ms.min} ms</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Average Latency:</span>
                  <span className="text-slate-200">{result.latency_ms.avg} ms</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>99th Percentile (p99):</span>
                  <span className="text-slate-200">{result.latency_ms.p99} ms</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Total Wall Time:</span>
                  <span className="text-slate-200">{result.total_time_seconds} s</span>
                </div>
                <div className="flex justify-between text-slate-400 pt-1 border-t border-slate-800 text-[10px]">
                  <span>Artifact Saved:</span>
                  <span className="text-cyan-400">benchmark_results.json</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-950/90 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
