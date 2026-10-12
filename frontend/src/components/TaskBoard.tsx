import React from 'react';
import { CheckSquare, ArrowRight, Clock } from 'lucide-react';
import type { TaskItem } from '../types';

interface TaskBoardProps {
  tasks: TaskItem[];
}

export const TaskBoard: React.FC<TaskBoardProps> = ({ tasks }) => {
  return (
    <div className="flex flex-col h-full linear-surface rounded-xl overflow-hidden">
      {/* Linear Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#101114] border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <CheckSquare className="w-4 h-4 text-[#5e6ad2]" />
          <h3 className="text-xs font-semibold text-[#f7f8f8] tracking-tight">Graph Task Handoffs</h3>
        </div>
        <span className="text-[11px] font-mono text-[#8a8f98] bg-white/[0.04] px-2 py-0.5 rounded border border-white/[0.06]">
          {tasks.length} tasks
        </span>
      </div>

      {/* List */}
      <div className="flex-1 p-3.5 overflow-y-auto space-y-2.5">
        {tasks.length === 0 && (
          <div className="text-[#8a8f98] text-xs text-center py-8 leading-relaxed">
            No active tasks in graph. Run an incident to watch agents create and hand off tasks.
          </div>
        )}

        {tasks.map((task) => (
          <div
            key={task.id}
            className="p-3 bg-[#121316] border border-white/[0.08] hover:border-white/[0.14] rounded-lg space-y-2 text-xs transition-all"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-mono font-medium text-[#8b95e8] bg-[#5e6ad2]/10 px-1.5 py-0.5 rounded text-[10px] border border-[#5e6ad2]/20">
                  {task.id}
                </span>
                <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-rose-500/10 text-rose-400 border border-rose-500/20">
                  {task.priority}
                </span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono capitalize bg-white/[0.04] text-[#8a8f98]">
                {task.status.replace('_', ' ')}
              </span>
            </div>

            <p className="text-[#f7f8f8] leading-snug">{task.description}</p>

            {/* Handoff path in graph */}
            <div className="p-2 bg-[#08090a] rounded border border-white/[0.04] space-y-1">
              <div className="flex items-center gap-2 text-[11px] font-mono">
                <span className="text-[#8a8f98]">{task.handed_off_from || task.initial_agent}</span>
                <ArrowRight className="w-3 h-3 text-[#5e6ad2]" />
                <span className="text-[#8b95e8] font-medium">{task.current_agent}</span>
              </div>
              {task.handoff_reason && (
                <p className="text-[10px] text-[#62666d] italic truncate">
                  "{task.handoff_reason}"
                </p>
              )}
            </div>

            <div className="flex items-center gap-1.5 text-[10px] font-mono text-[#62666d] pt-1 border-t border-white/[0.04]">
              <Clock className="w-3 h-3" />
              <span>Created: {task.created_at.slice(11, 19)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
