import React from 'react';
import { 
  PriorityUrgentIcon, 
  PriorityHighIcon, 
  PriorityMediumIcon, 
  PriorityLowIcon,
  StatusInProgressIcon,
  StatusDoneIcon,
  StatusTodoIcon,
  ArrowRightIcon, 
  ClockIcon, 
  LayersIcon,
  LinearAgentAvatar 
} from './LinearIcons';
import type { TaskItem } from '../types';

interface TaskBoardProps {
  tasks: TaskItem[];
}

const renderPriorityIcon = (priority: string) => {
  const p = priority.toLowerCase();
  if (p === 'critical' || p === 'urgent') return <PriorityUrgentIcon size={13} />;
  if (p === 'high') return <PriorityHighIcon size={13} />;
  if (p === 'medium') return <PriorityMediumIcon size={13} />;
  return <PriorityLowIcon size={13} />;
};

const renderStatusIcon = (status: string) => {
  const s = status.toLowerCase();
  if (s.includes('done') || s.includes('complete') || s.includes('resolved')) {
    return <StatusDoneIcon size={13} />;
  }
  if (s.includes('progress') || s.includes('running') || s.includes('active')) {
    return <StatusInProgressIcon size={13} />;
  }
  return <StatusTodoIcon size={13} />;
};

export const TaskBoard: React.FC<TaskBoardProps> = ({ tasks }) => {
  return (
    <div className="flex flex-col h-full linear-surface rounded-xl overflow-hidden">
      {/* Linear Panel Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#101114] border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <LayersIcon size={14} className="text-[#3F9C96]" />
          <h3 className="text-xs font-semibold text-[#f7f8f8] tracking-tight">Active Task Pipeline</h3>
        </div>
        <span className="text-[11px] font-mono text-[#8a8f98] bg-white/[0.04] px-2 py-0.5 rounded border border-white/[0.06]">
          {tasks.length} active
        </span>
      </div>

      {/* Issues / Tasks List */}
      <div className="flex-1 p-3.5 overflow-y-auto space-y-2.5">
        {tasks.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-[#8a8f98] text-xs text-center p-6 space-y-2">
            <div className="w-10 h-10 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center text-[#62666d] mb-1">
              <LayersIcon size={18} />
            </div>
            <p className="font-medium text-[#d0d6e0]">No active tasks in graph</p>
            <p className="text-[#8a8f98] text-[11px] max-w-xs leading-relaxed">
              Dispatch an incident to watch agents automatically formulate and hand off coordinated tasks.
            </p>
          </div>
        )}

        {tasks.map((task) => {
          const fromAgent = task.handed_off_from || task.initial_agent;
          const toAgent = task.current_agent;

          return (
            <div
              key={task.id}
              className="p-3 bg-[#121316] border border-white/[0.07] hover:border-white/[0.14] rounded-lg space-y-2.5 text-xs transition-all"
            >
              {/* Issue Header: Priority, ID, Status */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span title={`Priority: ${task.priority}`}>
                    {renderPriorityIcon(task.priority)}
                  </span>
                  <span className="font-mono font-medium text-[#d0d6e0] text-[11px]">
                    {task.id}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] font-mono capitalize text-[#8a8f98]">
                  {renderStatusIcon(task.status)}
                  <span>{task.status.replace('_', ' ')}</span>
                </div>
              </div>

              {/* Task Title */}
              <p className="text-[#f7f8f8] leading-snug font-normal">{task.description}</p>

              {/* Agent Handoff Flow */}
              <div className="p-2 bg-[#08090a] rounded-lg border border-white/[0.04] space-y-1">
                <div className="flex items-center gap-2 text-[11px] font-mono">
                  <div className="flex items-center gap-1.5">
                    <LinearAgentAvatar name={fromAgent} size={15} />
                    <span className="text-[#8a8f98]">{fromAgent}</span>
                  </div>
                  <ArrowRightIcon size={11} className="text-[#3F9C96]" />
                  <div className="flex items-center gap-1.5">
                    <LinearAgentAvatar name={toAgent} size={15} />
                    <span className="text-[#6ec4be] font-medium">{toAgent}</span>
                  </div>
                </div>

                {task.handoff_reason && (
                  <p className="text-[10px] text-[#62666d] italic truncate pl-5">
                    "{task.handoff_reason}"
                  </p>
                )}
              </div>

              {/* Timestamp */}
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-[#62666d] pt-0.5">
                <ClockIcon size={10} />
                <span>Created: {task.created_at.slice(11, 19)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
