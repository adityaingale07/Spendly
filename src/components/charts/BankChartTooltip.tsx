import React from 'react';
import type { CurrencyCode } from '@/types';
import { formatCurrency } from '@/utils/format';

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
}

interface BankChartTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  currency: CurrencyCode;
  isPercentage?: boolean;
}

export const BankChartTooltip: React.FC<BankChartTooltipProps> = ({
  active,
  payload,
  label,
  currency,
  isPercentage = false,
}) => {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div
      className="rounded-xl px-3.5 py-2.5 border shadow-elevated text-xs space-y-1.5"
      style={{
        backgroundColor: 'var(--tooltip-bg)',
        borderColor: 'var(--tooltip-border)',
        color: 'var(--text-primary)',
      }}
    >
      {label && (
        <p className="font-semibold text-[11px] uppercase tracking-wider text-text-secondary pb-0.5 border-b border-border-subtle">
          {label}
        </p>
      )}
      {payload.map((entry, idx) => {
        const val = Number(entry.value ?? 0);
        const formatted = isPercentage
          ? `${val.toFixed(1)}%`
          : formatCurrency(val, currency);

        return (
          <div key={`${entry.name}-${idx}`} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-text-secondary">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color || 'var(--accent-green)' }}
              />
              <span className="capitalize">{entry.name}</span>
            </span>
            <span className="font-semibold tabular-nums text-text-primary">{formatted}</span>
          </div>
        );
      })}
    </div>
  );
};
