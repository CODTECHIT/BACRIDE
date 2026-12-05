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

export const WalletScreen: React.FC<{
  onNavigate: (route: RiderRouteName) => void;
  walletBalance: number;
  companyDebt?: number;
  transactions: WalletTransaction[];
  defaultUpiId?: string;
  onWithdraw: (amount: number, method: 'UPI' | 'BANK', destination: string) => Promise<void>;
}> = ({ onNavigate, walletBalance, companyDebt = 0, transactions, defaultUpiId = '', onWithdraw }) => {
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [amount, setAmount] = useState('500');
  const [method, setMethod] = useState<'UPI' | 'BANK'>('UPI');
  const [destination, setDestination] = useState(defaultUpiId);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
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

  const handleSubmitWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const amt = Number(amount);
    if (!amt || amt < 50) {
      setError('Minimum withdrawal is ₹50');
      return;
    }
    if (amt > walletBalance) {
      setError('Insufficient wallet balance');
      return;
    }
    if (destination.trim().length < 3) {
      setError(method === 'UPI' ? 'Enter a valid UPI ID' : 'Enter bank account details');
      return;
    }

    setSubmitting(true);
    try {
      await onWithdraw(amt, method, destination.trim());
      setWithdrawOpen(false);
      setWithdrawSuccess(`Withdrawal request for ₹${amt} submitted!`);
      setTimeout(() => setWithdrawSuccess(null), 3500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Withdrawal failed');
    } finally {
      setSubmitting(false);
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
      <div className="flex-1 min-h-0 bg-white rounded-t-[28px] px-4 pt-5 pb-4 overflow-y-auto thin-scroll space-y-4">
        <div className="bg-[#16191F] text-white rounded-3xl p-5 flex items-center justify-between shadow-md">
          <div>
            <div className="text-xs text-gray-400 font-semibold">Available Balance</div>
            <div className="font-display text-3xl font-black text-[#ffae2e] mt-1">
              ₹{walletBalance.toLocaleString('en-IN')}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setError('');
              setWithdrawOpen(true);
            }}
            className="px-4 py-2.5 rounded-full bg-[#ffae2e] hover:bg-[#e89a1f] text-[#111318] font-extrabold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Wallet size={15} weight="fill" />
            <span>Withdraw</span>
          </button>
        </div>

        {companyDebt > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-extrabold text-red-900">
                Company Debt Due: ₹{companyDebt.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-red-700 mt-0.5">
                15% commission from cash rides. Auto-deducted from your next online ride earnings.
              </div>
            </div>
          </div>
        )}

        {withdrawSuccess && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold px-4 py-3 rounded-2xl text-center">
            {withdrawSuccess}
          </div>
        )}

        <div className="space-y-2">
          <div className="text-xs font-extrabold uppercase tracking-wider text-gray-400 px-1">
            Transaction History
          </div>

          {transactions.length === 0 ? (
            <div className="bg-gray-50 rounded-2xl p-6 text-center text-xs text-gray-500">
              No wallet transactions yet. Complete trips to earn!
            </div>
          ) : (
            transactions.map((tx) => (
              <div
                key={tx.id}
                className="bg-white rounded-2xl border border-gray-100 p-3.5 flex items-center justify-between gap-3 shadow-2xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center shrink-0">
                    {renderCategoryIcon(tx.category)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-gray-900 truncate">{tx.title}</div>
                    <div className="text-[11px] text-gray-500 truncate mt-0.5">{tx.timestamp}</div>
                  </div>
                </div>
                <div
                  className={`text-sm font-black shrink-0 ${
                    tx.type === 'credit' ? 'text-emerald-600' : 'text-red-600'
                  }`}
                >
                  {tx.type === 'credit' ? '+' : '-'}₹{tx.amount.toLocaleString('en-IN')}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {withdrawOpen && (
        <div className="absolute inset-0 z-30 bg-black/50 flex items-end">
          <form onSubmit={handleSubmitWithdraw} className="w-full bg-white rounded-t-3xl p-5 space-y-3.5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-extrabold text-gray-900">Withdraw Earnings</h3>
              <button
                type="button"
                onClick={() => setWithdrawOpen(false)}
                className="p-1 text-gray-500 cursor-pointer"
                aria-label="Close"
              >
                <X size={18} weight="bold" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(['UPI', 'BANK'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={`py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                    method === m ? 'bg-[#111318] text-white border-[#111318]' : 'bg-white text-gray-700 border-gray-200'
                  }`}
                >
                  {m === 'UPI' ? 'Instant UPI' : 'Bank Transfer'}
                </button>
              ))}
            </div>

            <label className="block">
              <span className="text-[11px] font-bold text-gray-500 block mb-1">Amount (₹)</span>
              <input
                type="number"
                min={50}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm font-bold focus:outline-none focus:border-amber-400"
              />
            </label>

            <label className="block">
              <span className="text-[11px] font-bold text-gray-500 block mb-1">
                {method === 'UPI' ? 'UPI ID' : 'Account / IFSC'}
              </span>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder={method === 'UPI' ? 'name@upi' : 'Account Number • IFSC'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold focus:outline-none focus:border-amber-400"
              />
            </label>

            {error && (
              <div className="text-xs font-semibold text-red-600 bg-red-50 rounded-xl px-3 py-2">{error}</div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-full bg-[#ffae2e] hover:bg-[#e89a1f] text-[#111318] font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <span>{submitting ? 'Submitting...' : 'Confirm Withdrawal'}</span>
              <ArrowRight size={16} weight="bold" />
            </button>
          </form>
        </div>
      )}

      <RiderBottomNav active="Wallet" onNavigate={onNavigate} />
    </div>
  );
};
