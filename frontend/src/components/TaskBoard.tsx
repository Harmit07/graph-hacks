import React from 'react';
import { CheckSquare, ArrowRight, Clock } from 'lucide-react';
import type { TaskItem } from '../types';

interface TaskBoardProps {
  tasks: TaskItem[];
}

export const TaskBoard: React.FC<TaskBoardProps> = ({ tasks }) => {
  return (
    <div className="flex flex-col h-full bg-slate-950/80 border border-slate-800 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900/90 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <CheckSquare className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-semibold text-slate-200">Graph Task Board (Handoffs)</h3>
        </div>
        <span className="text-xs font-mono text-slate-500">
          {tasks.length} Graph Tasks
        </span>
      </div>

      {/* List */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3">
        {tasks.length === 0 && (
          <div className="text-slate-500 text-xs text-center py-6">
            No active tasks in graph. Run an incident to watch agents create and hand off tasks.
          </div>
        )}

        {tasks.map((task) => (
          <div
            key={task.id}
            className="p-3.5 bg-slate-900/90 border border-slate-800 rounded-xl space-y-2.5 text-xs hover:border-slate-700 transition"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-cyan-400 text-[11px]">{task.id}</span>
                <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  {task.priority}
                </span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono capitalize bg-slate-800 text-slate-300">
                {task.status.replace('_', ' ')}
              </span>
            </div>

            <p className="text-slate-200 leading-snug">{task.description}</p>

            {/* Handoff path in graph */}
            <div className="p-2 bg-slate-950/80 rounded-lg border border-slate-800/80 space-y-1">
              <div className="flex items-center gap-2 text-[11px] font-mono">
                <span className="text-slate-400">{task.handed_off_from || task.initial_agent}</span>
                <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-cyan-300 font-semibold">{task.current_agent}</span>
              </div>
              {task.handoff_reason && (
                <p className="text-[10px] text-slate-400 italic">
                  "{task.handoff_reason}"
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-800/60">
              <Clock className="w-3 h-3" />
              <span>Created: {task.created_at.slice(11, 19)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
