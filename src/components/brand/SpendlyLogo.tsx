import React from 'react';

interface SpendlyLogoProps {
  collapsed?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export const SpendlyLogo: React.FC<SpendlyLogoProps> = ({
  collapsed = false,
  size = 'md',
  showTagline = false,
}) => {
  const iconSize = size === 'sm' ? 30 : size === 'lg' ? 42 : 34;

  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className="relative flex items-center justify-center rounded-xl border border-border bg-bg-elevated shrink-0"
        style={{ width: iconSize, height: iconSize }}
        aria-hidden="true"
      >
        <svg
          width={iconSize * 0.58}
          height={iconSize * 0.58}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4 8.5C4 6.01472 6.01472 4 8.5 4H17.5C18.8807 4 20 5.11929 20 6.5C20 7.88071 18.8807 9 17.5 9H9.5C8.11929 9 7 10.1193 7 11.5C7 12.8807 8.11929 14 9.5 14H15.5C17.9853 14 20 16.0147 20 18.5C20 19.3284 19.3284 20 18.5 20H6.5C5.11929 20 4 18.8807 4 17.5"
            stroke="var(--accent-green)"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <circle cx="17.5" cy="6.5" r="1.5" fill="var(--accent-blue)" />
        </svg>
      </div>

      {!collapsed && (
        <div className="flex flex-col leading-tight overflow-hidden">
          <span
            className={`font-bold tracking-tight text-text-primary ${
              size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-base' : 'text-[17px]'
            }`}
          >
            Spendly
          </span>
          {showTagline && (
            <span className="text-[11px] font-medium text-text-secondary truncate">
              Your Money. Your Control.
            </span>
          )}
        </div>
      )}
    </div>
  );
};
