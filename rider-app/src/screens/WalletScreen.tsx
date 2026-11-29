import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Bank, Gift, Package, Wallet, X } from '@phosphor-icons/react';
import { BacrideSoloScooterMark } from '../components/BacrideIcons';
import { RiderBottomNav } from '../components/BottomNav';
import type { RiderRouteName } from '../navigation/types';

export interface WalletTransaction {
  id: string;
  title: string;
  timestamp: string;
  amount: number;
  type: 'credit' | 'debit';
  category: 'ride' | 'parcel' | 'withdraw' | 'bonus';
}

export const INITIAL_WALLET_TRANSACTIONS: WalletTransaction[] = [
  {
    id: 'tx-1',
    title: 'Ride Payout (#BR892)',
    timestamp: 'Nov 29, 2026 • 05:14 PM',
    amount: 132,
    type: 'credit',
    category: 'ride',
  },
  {
    id: 'tx-2',
    title: 'Parcel Delivery (#BR889)',
    timestamp: 'Nov 29, 2026 • 02:30 PM',
    amount: 95,
    type: 'credit',
    category: 'parcel',
  },
  {
    id: 'tx-3',
    title: 'Bank Withdrawal',
    timestamp: 'Nov 28, 2026 • 11:15 AM',
    amount: 1500,
    type: 'debit',
    category: 'withdraw',
  },
  {
    id: 'tx-4',
    title: 'Daily Bonus Credited',
    timestamp: 'Nov 27, 2026 • 10:00 AM',
    amount: 150,
    type: 'credit',
    category: 'bonus',
  },
];

export const WalletScreen: React.FC<{
  onNavigate: (route: RiderRouteName) => void;
  walletBalance: number;
  transactions: WalletTransaction[];
  onWithdraw: (amount: number) => void;
}> = ({ onNavigate, walletBalance, transactions, onWithdraw }) => {
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawSuccess, setWithdrawSuccess] = useState<string | null>(null);

  const renderCategoryIcon = (category: WalletTransaction['category']) => {
    switch (category) {
      case 'ride':
        return <BacrideSoloScooterMark className="w-6 h-5" />;
      case 'parcel':
        return <Package size={20} weight="fill" className="text-[#111318]" />;
      case 'withdraw':
        return <Bank size={20} weight="fill" className="text-[#111318]" />;
      case 'bonus':
        return <Gift size={20} weight="fill" className="text-[#111318]" />;
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#16191F] relative">
      {/* Dark Header */}
      <div className="px-5 pt-6 pb-5 flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('Home')}
          className="p-2 -ml-2 rounded-xl text-white hover:bg-white/10 cursor-pointer transition-colors"
          aria-label="Back to Home"
        >
          <ArrowLeft size={22} weight="bold" />
        </button>
        <h1 className="font-display text-[19px] font-bold text-white tracking-tight">
          Wallet
        </h1>
      </div>

      {/* Main White Rounded Sheet */}
      <div className="flex-1 min-h-0 bg-white rounded-t-[28px] px-5 pt-5 pb-4 overflow-y-auto thin-scroll space-y-5">
        {/* Dark Available Balance Card */}
        <div className="bg-[#16191F] rounded-[24px] p-5 shadow-[0_12px_28px_rgba(17,19,24,0.22)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[13px] font-medium text-gray-300">
                Available Balance
              </div>
              <div className="font-display text-[36px] font-extrabold text-white tracking-tight leading-tight mt-1">
                ₹{walletBalance.toLocaleString('en-IN')}
              </div>
            </div>
            <Wallet size={46} weight="fill" className="text-[#ffae2e] shrink-0" />
          </div>

          <button
            type="button"
            onClick={() => setWithdrawOpen(true)}
            className="w-full h-12 mt-4 rounded-full bg-[#ffae2e] hover:bg-[#e89a1f] active:scale-[0.99] text-[#111318] font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_6px_16px_rgba(255,174,46,0.25)] transition-all cursor-pointer"
          >
            <span>Withdraw to Bank</span>
            <ArrowRight size={18} weight="bold" />
          </button>
        </div>

        {withdrawSuccess && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-3.5 py-2.5 rounded-2xl text-center">
            {withdrawSuccess}
          </div>
        )}

        {/* Recent Transactions (Incoming & Withdrawals) */}
        <div>
          <h2 className="font-display text-[18px] font-extrabold text-[#111318] mb-2">
            Recent Transactions
          </h2>

          <div className="divide-y divide-gray-100">
            {transactions.map((tx) => {
              const isCredit = tx.type === 'credit';
              return (
                <div key={tx.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-11 h-11 rounded-full bg-[#F3F4F6] flex items-center justify-center shrink-0">
                      {renderCategoryIcon(tx.category)}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[15px] font-semibold text-[#111318] truncate leading-snug">
                        {tx.title}
                      </div>
                      <div className="text-[12px] text-gray-500 mt-0.5 truncate">
                        {tx.timestamp}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`font-display text-[16px] font-extrabold shrink-0 ${
                      isCredit ? 'text-[#16A34A]' : 'text-[#DC2626]'
                    }`}
                  >
                    {isCredit ? '+' : '-'}₹{tx.amount.toLocaleString('en-IN')}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Navigation */}
      <RiderBottomNav active="Wallet" onNavigate={onNavigate} />

      {/* Withdraw to Bank Sheet */}
      {withdrawOpen && (
        <div className="absolute inset-0 z-30 bg-black/45 flex items-end">
          <div className="w-full bg-white rounded-t-3xl p-5 space-y-3.5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[#111318]">
                Withdraw to Bank Account
              </h3>
              <button
                type="button"
                onClick={() => setWithdrawOpen(false)}
                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
                aria-label="Close"
              >
                <X size={18} weight="bold" />
              </button>
            </div>
            <div className="text-xs text-gray-500">
              Available: <strong className="text-[#111318]">₹{walletBalance.toLocaleString('en-IN')}</strong> &bull; HDFC Bank •••• 4821
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {[500, 1000, 1500].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  disabled={walletBalance < amt}
                  onClick={() => {
                    onWithdraw(amt);
                    setWithdrawOpen(false);
                    setWithdrawSuccess(`₹${amt.toLocaleString('en-IN')} withdrawal initiated to HDFC •••• 4821.`);
                    window.setTimeout(() => setWithdrawSuccess(null), 3000);
                  }}
                  className="py-3 rounded-xl border border-[#ffae2e]/60 bg-[#fff8eb] hover:bg-[#ffae2e] text-sm font-extrabold text-[#111318] disabled:opacity-40 cursor-pointer transition-colors"
                >
                  ₹{amt.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
