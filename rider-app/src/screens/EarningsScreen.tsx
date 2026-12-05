import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Wallet } from '@phosphor-icons/react';
import { RiderBottomNav } from '../components/BottomNav';
import type { RiderRouteName } from '../navigation/types';
import { apiRequest } from '../services/api';
import type { DailyEarningsSummary } from '../types/rider';
import type { WalletTransaction } from './WalletScreen';

type PeriodKey = 'Daily' | 'Weekly' | 'Monthly';

const StackedCoinsIllustration: React.FC = () => (
  <svg viewBox="0 0 84 74" className="w-20 h-18 shrink-0" aria-hidden="true">
    <g transform="translate(42, 6)">
      {[34, 28, 22, 16, 10, 4].map((y, i) => (
        <g key={i} transform={`translate(0, ${y})`}>
          <ellipse cx="16" cy="9" rx="16" ry="6.5" fill="#D97706" />
          <rect x="0" y="5" width="32" height="4" fill="#F59E0B" />
          <ellipse cx="16" cy="5" rx="16" ry="6.5" fill="#FDE047" stroke="#F59E0B" strokeWidth="0.9" />
        </g>
      ))}
    </g>
    <g transform="translate(22, 24)">
      {[20, 14, 8, 2].map((y, i) => (
        <g key={i} transform={`translate(0, ${y})`}>
          <ellipse cx="16" cy="9" rx="16" ry="6.5" fill="#D97706" />
          <rect x="0" y="5" width="32" height="4" fill="#F59E0B" />
          <ellipse cx="16" cy="5" rx="16" ry="6.5" fill="#FDE047" stroke="#F59E0B" strokeWidth="0.9" />
        </g>
      ))}
    </g>
  </svg>
);

export const EarningsScreen: React.FC<{
  onNavigate: (route: RiderRouteName) => void;
  walletBalance: number;
  transactions?: WalletTransaction[];
  onWithdraw: (amount: number, method: 'UPI' | 'BANK', destination: string) => Promise<void> | void;
}> = ({ onNavigate, walletBalance, transactions = [] }) => {
  const [period, setPeriod] = useState<PeriodKey>('Daily');
  const [summary, setSummary] = useState<DailyEarningsSummary>({
    period: 'Daily',
    trips: 0,
    gross: 0,
    commission: 0,
    net: 0,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiRequest<DailyEarningsSummary>(`/api/v1/rider/earnings?period=${period}`)
      .then((data) => {
        if (data) setSummary(data);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [period]);

  const periodLabels: Record<PeriodKey, string> = {
    Daily: 'Today',
    Weekly: 'This Week',
    Monthly: 'This Month',
  };

  const creditTx = transactions.filter((t) => t.type === 'credit').slice(0, 8);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#16191F] relative">
      {/* Dark Header */}
      <div className="px-5 pt-6 pb-5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('Home')}
            className="p-2 -ml-2 rounded-xl text-white hover:bg-white/10 cursor-pointer transition-colors"
            aria-label="Back to Home"
          >
            <ArrowLeft size={22} weight="bold" />
          </button>
          <h1 className="font-display text-[19px] font-bold text-white tracking-tight">
            Earnings
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('Wallet')}
          className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Wallet size={15} weight="fill" />
          <span>₹{walletBalance.toLocaleString('en-IN')}</span>
        </button>
      </div>

      {/* Main White Rounded Sheet */}
      <div className="flex-1 min-h-0 bg-white rounded-t-[28px] px-4 pt-5 pb-4 overflow-y-auto thin-scroll space-y-4">
        {/* Period Segmented Tabs */}
        <div className="grid grid-cols-3 bg-gray-100 rounded-full p-1">
          {(['Daily', 'Weekly', 'Monthly'] as PeriodKey[]).map((key) => {
            const active = period === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setPeriod(key)}
                className={`py-2 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                  active ? 'bg-[#111318] text-white shadow-xs' : 'text-gray-600'
                }`}
              >
                {periodLabels[key]}
              </button>
            );
          })}
        </div>

        {/* Summary Card */}
        <div className="bg-gradient-to-br from-[#FFFDF2] via-[#FFF6CC] to-[#FFE89E] border border-[#F59E0B]/30 rounded-3xl p-5 flex items-center justify-between shadow-sm">
          <div>
            <div className="text-xs font-bold text-amber-900">
              {periodLabels[period]}&apos;s Net Earnings
            </div>
            <div className="font-display text-4xl font-black text-[#111318] mt-1 leading-none">
              {loading ? '...' : `₹${summary.net.toLocaleString('en-IN')}`}
            </div>
            <div className="text-[11px] font-semibold text-gray-700 mt-2">
              {summary.trips} completed trips • Gross ₹{summary.gross}
            </div>
          </div>
          <StackedCoinsIllustration />
        </div>

        {/* Breakdown Row */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-gray-50 rounded-2xl p-3 border border-gray-100 text-center">
            <div className="text-[11px] text-gray-500 font-medium">Trips</div>
            <div className="text-base font-black text-gray-900 mt-0.5">{summary.trips}</div>
          </div>
          <div className="bg-gray-50 rounded-2xl p-3 border border-gray-100 text-center">
            <div className="text-[11px] text-gray-500 font-medium">Gross</div>
            <div className="text-base font-black text-gray-900 mt-0.5">₹{summary.gross}</div>
          </div>
          <div className="bg-gray-50 rounded-2xl p-3 border border-gray-100 text-center">
            <div className="text-[11px] text-gray-500 font-medium">Platform Fee</div>
            <div className="text-base font-black text-gray-900 mt-0.5">₹{summary.commission}</div>
          </div>
        </div>

        {/* Withdraw CTA */}
        <button
          type="button"
          onClick={() => onNavigate('Wallet')}
          className="w-full py-3.5 rounded-full bg-[#ffae2e] hover:bg-[#e89a1f] text-[#111318] font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
        >
          <span>Withdraw from Wallet (₹{walletBalance.toLocaleString('en-IN')})</span>
          <ArrowRight size={16} weight="bold" />
        </button>

        {/* Recent Earnings Transactions */}
        <div className="space-y-2 pt-1">
          <div className="text-xs font-extrabold uppercase tracking-wider text-gray-400 px-1">
            Recent Payouts &amp; Trip Credits
          </div>
          {creditTx.length === 0 ? (
            <div className="bg-gray-50 rounded-2xl p-4 text-center text-xs text-gray-500">
              Completed trip earnings will appear here.
            </div>
          ) : (
            creditTx.map((tx) => (
              <div
                key={tx.id}
                className="bg-white rounded-2xl border border-gray-100 px-4 py-3 flex items-center justify-between shadow-2xs"
              >
                <div className="min-w-0 pr-3">
                  <div className="text-xs font-bold text-gray-900 truncate">{tx.title}</div>
                  <div className="text-[11px] text-gray-500 truncate mt-0.5">{tx.timestamp}</div>
                </div>
                <div className="text-sm font-black text-emerald-600 shrink-0">
                  +₹{tx.amount.toLocaleString('en-IN')}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <RiderBottomNav active="Earnings" onNavigate={onNavigate} />
    </div>
  );
};
