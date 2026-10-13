import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
  color?: string;
}

// 1. Authentic Linear Geometric Monogram Mark
export const LinearMark: React.FC<IconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M3.5 12C3.5 7.30558 7.30558 3.5 12 3.5C16.6944 3.5 20.5 7.30558 20.5 12C20.5 16.6944 16.6944 20.5 12 20.5"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M12 7.5C9.51472 7.5 7.5 9.51472 7.5 12C7.5 14.4853 9.51472 16.5 12 16.5C14.4853 16.5 16.5 14.4853 16.5 12"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" />
  </svg>
);

// 2. Linear Issue Priority Icons
export const PriorityUrgentIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`text-rose-500 shrink-0 ${className}`}
  >
    <rect x="2" y="2" width="12" height="12" rx="3" stroke="currentColor" strokeWidth="1.5" />
    <path d="M8 5V9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="8" cy="11.5" r="0.8" fill="currentColor" />
  </svg>
);

export const PriorityHighIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`text-amber-400 shrink-0 ${className}`}
  >
    <path d="M3 11.5H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M3 4.5H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const PriorityMediumIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`text-[#6ec4be] shrink-0 ${className}`}
  >
    <path d="M3 10.5H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M3 6H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const PriorityLowIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`text-[#8a8f98] shrink-0 ${className}`}
  >
    <path d="M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

// 3. Linear Issue Status Icons
export const StatusBacklogIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`text-[#8a8f98] shrink-0 ${className}`}
  >
    <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" />
  </svg>
);

export const StatusTodoIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`text-[#8a8f98] shrink-0 ${className}`}
  >
    <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

export const StatusInProgressIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`text-amber-400 shrink-0 ${className}`}
  >
    <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" />
    <path d="M8 2A6 6 0 0 1 14 8L8 8Z" fill="currentColor" />
  </svg>
);

export const StatusDoneIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`text-[#3F9C96] shrink-0 ${className}`}
  >
    <circle cx="8" cy="8" r="6" fill="#3F9C96" />
    <path d="M5.5 8L7.2 9.7L10.5 6.3" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const StatusCanceledIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`text-[#62666d] shrink-0 ${className}`}
  >
    <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" />
    <path d="M4 12L12 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

// 4. Linear System Glyphs
export const CommandIcon: React.FC<IconProps> = ({ className = '', size = 13 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M5 2C3.34315 2 2 3.34315 2 5C2 6.65685 3.34315 8 5 8H11C12.6569 8 14 6.65685 14 5C14 3.34315 12.6569 2 11 2C9.34315 2 8 3.34315 8 5V11C8 12.6569 9.34315 14 11 14C12.6569 14 14 12.6569 14 11C14 9.34315 12.6569 8 11 8H5C3.34315 8 2 9.34315 2 11C2 12.6569 3.34315 14 5 14C6.65685 14 8 12.6569 8 11V5C8 3.34315 6.65685 2 5 2Z"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const SearchIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.3" />
    <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const TerminalIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M3.5 5L6.5 8L3.5 11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M8.5 11.5H12.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const DatabaseIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <ellipse cx="8" cy="4" rx="5.5" ry="2" stroke="currentColor" strokeWidth="1.3" />
    <path d="M2.5 4V8C2.5 9.1 5 10 8 10C11 10 13.5 9.1 13.5 8V4" stroke="currentColor" strokeWidth="1.3" />
    <path d="M2.5 8V12C2.5 13.1 5 14 8 14C11 14 13.5 13.1 13.5 12V8" stroke="currentColor" strokeWidth="1.3" />
  </svg>
);

export const BookIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M2.5 3.5C3.5 3 5 3 8 4.2C11 3 12.5 3 13.5 3.5V12.5C12.5 12 11 12 8 13.2C5 12 3.5 12 2.5 12.5V3.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    <path d="M8 4.2V13.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const ClockIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.3" />
    <path d="M8 5V8L10 10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ShieldIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M8 2.5L13.5 4.5V8.5C13.5 11.5 10.5 13.5 8 14.5C5.5 13.5 2.5 11.5 2.5 8.5V4.5L8 2.5Z"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
  </svg>
);

export const GaugeIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M3 11C2.4 10 2.2 8.8 2.5 7.5C3.2 4.5 6 2.5 9 2.5C12 2.5 14.2 4.5 14.8 7.5C15 8.8 14.8 10 14.2 11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    <circle cx="8.5" cy="9.5" r="1.5" fill="currentColor" />
    <path d="M8.5 9.5L11.5 6.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const LockIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect x="3.5" y="6.5" width="9" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
    <path d="M5.5 6.5V4.5C5.5 3.1 6.6 2 8 2C9.4 2 10.5 3.1 10.5 4.5V6.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    <circle cx="8" cy="10" r="1" fill="currentColor" />
  </svg>
);

export const RotateIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M2.5 7.5C2.8 4.7 5.2 2.5 8 2.5C11 2.5 13.5 5 13.5 8C13.5 11 11 13.5 8 13.5C5.8 13.5 3.9 12.2 3 10.3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M2.5 3.5V7.5H6.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const LayersIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M8 2.5L14 5.5L8 8.5L2 5.5L8 2.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    <path d="M2 8.5L8 11.5L14 8.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M2 11.5L8 14.5L14 11.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const GitForkIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <circle cx="4" cy="4" r="1.5" stroke="currentColor" strokeWidth="1.3" />
    <circle cx="12" cy="4" r="1.5" stroke="currentColor" strokeWidth="1.3" />
    <circle cx="8" cy="12.5" r="1.5" stroke="currentColor" strokeWidth="1.3" />
    <path d="M4 5.5V7C4 8.5 6 9.5 8 9.5V11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M12 5.5V7C12 8.5 10 9.5 8 9.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const CheckIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M3.5 8.5L6.5 11.5L12.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const CloseIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M4 4L12 12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M12 4L4 12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const ArrowRightIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M3.5 8H12.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M9 4.5L12.5 8L9 11.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ChevronRightIcon: React.FC<IconProps> = ({ className = '', size = 12 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M6 3.5L10.5 8L6 12.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ChevronDownIcon: React.FC<IconProps> = ({ className = '', size = 12 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M3.5 6L8 10.5L12.5 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const PlayScenarioIcon: React.FC<IconProps> = ({ className = '', size = 12 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M4.5 3.5V12.5L12.5 8L4.5 3.5Z" fill="currentColor" />
  </svg>
);

export const StopIcon: React.FC<IconProps> = ({ className = '', size = 12 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect x="3.5" y="3.5" width="9" height="9" rx="1.5" fill="currentColor" />
  </svg>
);

export const ZoomInIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.3" />
    <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M7 4.5V9.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M4.5 7H9.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const ZoomOutIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.3" />
    <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M4.5 7H9.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const FitIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M2.5 5.5V3C2.5 2.7 2.7 2.5 3 2.5H5.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M13.5 5.5V3C13.5 2.7 13.3 2.5 13 2.5H10.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M2.5 10.5V13C2.5 13.3 2.7 13.5 3 13.5H5.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M13.5 10.5V13C13.5 13.3 13.3 13.5 13 13.5H10.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const WebhookIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M12 4.5C12 3.12 10.88 2 9.5 2C8.12 2 7 3.12 7 4.5C7 5.88 8.12 7 9.5 7C10.88 7 12 5.88 12 4.5Z" stroke="currentColor" strokeWidth="1.3" />
    <path d="M4 11.5C4 10.12 2.88 9 1.5 9C0.12 9 -1 10.12 -1 11.5C-1 12.88 0.12 14 1.5 14C2.88 14 4 12.88 4 11.5Z" transform="translate(3 -2)" stroke="currentColor" strokeWidth="1.3" />
    <path d="M7 4.5H4C2.9 4.5 2 5.4 2 6.5V9.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M9.5 7V10C9.5 11.1 10.4 12 11.5 12H13.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const DownloadIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M8 2.5V10.5M8 10.5L5 7.5M8 10.5L11 7.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M2.5 11.5V13C2.5 13.3 2.7 13.5 3 13.5H13C13.3 13.5 13.5 13.3 13.5 13V11.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const CopyIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
    <path d="M3.5 10.5H3C2.45 10.5 2 10.05 2 9.5V3C2 2.45 2.45 2 3 2H9.5C10.05 2 10.5 2.45 10.5 3V3.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const ThumbUpIcon: React.FC<IconProps> = ({ className = '', size = 13 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M5 6.5V13.5M2 7.5V13.5H5V6.5H3C2.45 6.5 2 6.95 2 7.5ZM5 6.5L8.5 2.5C8.8 2.5 9 2.7 9 3V5.5H13C13.55 5.5 14 5.95 14 6.5L13 11.5C12.9 12.1 12.4 12.5 11.8 12.5H5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ThumbDownIcon: React.FC<IconProps> = ({ className = '', size = 13 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M5 9.5V2.5M2 8.5V2.5H5V9.5H3C2.45 9.5 2 9.05 2 8.5ZM5 9.5L8.5 13.5C8.8 13.5 9 13.3 9 13V10.5H13C13.55 10.5 14 10.05 14 9.5L13 4.5C12.9 3.9 12.4 3.5 11.8 3.5H5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// 5. Authentic Linear-style Assignee / Agent Avatar with role initials

interface AgentAvatarProps {
  name: string;
  size?: number;
  className?: string;
}

const AGENT_AVATAR_CONFIG: Record<string, { initials: string; ringColor: string; bg: string }> = {
  TriageAgent: { initials: 'TL', ringColor: 'ring-sky-500/40 text-sky-300', bg: 'bg-sky-950/60' },
  InvestigatorAgent: { initials: 'GI', ringColor: 'ring-[#3F9C96]/50 text-[#6ec4be]', bg: 'bg-[#0f1f1e]' },
  ResponderAgent: { initials: 'RR', ringColor: 'ring-teal-500/30 text-teal-200', bg: 'bg-[#12181a]' },
  HistorianAgent: { initials: 'HM', ringColor: 'ring-amber-500/40 text-amber-300', bg: 'bg-amber-950/60' },
};

export const LinearAgentAvatar: React.FC<AgentAvatarProps> = ({ name, size = 18, className = '' }) => {
  const conf = AGENT_AVATAR_CONFIG[name] || {
    initials: name.slice(0, 2).toUpperCase(),
    ringColor: 'ring-white/20 text-[#d0d6e0]',
    bg: 'bg-white/[0.08]',
  };

  return (
    <div
      style={{ width: size, height: size }}
      className={`rounded-full flex items-center justify-center font-mono font-semibold text-[9px] ring-1 select-none shrink-0 ${conf.bg} ${conf.ringColor} ${className}`}
      title={name}
    >
      {conf.initials}
    </div>
  );
};

export const PlusIcon: React.FC<IconProps> = ({ className = '', size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M8 3.5V12.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M3.5 8H12.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const MaximizeIcon: React.FC<IconProps> = ({ className = '', size = 13 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M2.5 6V2.5H6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M13.5 6V2.5H10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M2.5 10V13.5H6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M13.5 10V13.5H10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const MinimizeIcon: React.FC<IconProps> = ({ className = '', size = 13 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M6 2.5V6H2.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M10 2.5V6H13.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M6 13.5V10H2.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M10 13.5V10H13.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);


