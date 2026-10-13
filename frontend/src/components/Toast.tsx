import React, { useEffect } from 'react';
import { CheckIcon, CloseIcon, RotateIcon } from './LinearIcons';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  type?: 'success' | 'info' | 'warning';
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
};

const ToastItem: React.FC<{ toast: ToastMessage; onDismiss: (id: string) => void }> = ({ toast, onDismiss }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(toast.id);
    }, 4000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const isSuccess = toast.type === 'success' || !toast.type;
  const isWarning = toast.type === 'warning';

  return (
    <div className="pointer-events-auto flex items-start justify-between gap-3 p-3 bg-[#121316]/95 border border-white/[0.1] rounded-xl text-xs text-[#f7f8f8] shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-bottom-2 duration-200">
      <div className="flex items-start gap-2.5">
        <div className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
          isSuccess 
            ? 'bg-[#3F9C96]/20 text-[#3F9C96] border border-[#3F9C96]/40' 
            : isWarning 
            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' 
            : 'bg-sky-500/20 text-sky-400 border border-sky-500/40'
        }`}>
          {isSuccess ? <CheckIcon size={10} /> : <RotateIcon size={10} />}
        </div>
        <div>
          <div className="font-semibold text-[#f7f8f8]">{toast.title}</div>
          {toast.description && (
            <p className="text-[11px] text-[#8a8f98] mt-0.5 leading-snug">{toast.description}</p>
          )}
        </div>
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        className="p-1 text-[#8a8f98] hover:text-[#f7f8f8] rounded hover:bg-white/[0.05] transition cursor-pointer"
      >
        <CloseIcon size={12} />
      </button>
    </div>
  );
};
