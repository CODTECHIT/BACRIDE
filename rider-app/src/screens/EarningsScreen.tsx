import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarBlank, Wallet } from '@phosphor-icons/react';
import { RiderBottomNav } from '../components/BottomNav';
import type { RiderRouteName } from '../navigation/types';

type PeriodKey = 'Today' | 'This Week' | 'This Month';

interface EarningHistoryItem {
  id: string;
  label: string;
  sub: string;
  amount: string;
  type: 'ride' | 'parcel' | 'pickdrop';
}

const PERIOD_DATA: Record<
  PeriodKey,
  {
    total: string;
    subtitle: string;
    delta: string;
    ride: string;
    parcel: string;
    pickDrop: string;
    history: EarningHistoryItem[];
  }
> = {
  Today: {
    total: '₹1,248',
    subtitle: "Today's Earnings",
    delta: '+12% vs yesterday',
    ride: '₹860',
    parcel: '₹388',
    pickDrop: '₹0',
    history: [
      { id: 'e1', label: 'Ride #BR892 • Miyapur → Kukatpally', sub: '05:14 PM • 5.4 km', amount: '+₹132', type: 'ride' },
      { id: 'e2', label: 'Parcel #BR889 • Madhapur → Kondapur', sub: '02:30 PM • 3.8 km', amount: '+₹95', type: 'parcel' },
      { id: 'e3', label: 'Ride #BR884 • Ameerpet → Begumpet', sub: '12:10 PM • 4.2 km', amount: '+₹118', type: 'ride' },
      { id: 'e4', label: 'Parcel #BR879 • Gachibowli → Jubilee Hills', sub: '10:05 AM • 7.1 km', amount: '+₹148', type: 'parcel' },
    ],
  },
  'This Week': {
    total: '₹6,840',
    subtitle: "This Week's Earnings",
    delta: '+18% vs last week',
    ride: '₹4,520',
    parcel: '₹1,840',
    pickDrop: '₹480',
    history: [
      { id: 'w1', label: 'Sun, Nov 29 • 16 trips', sub: '11 Rides • 5 Parcels', amount: '+₹1,248', type: 'ride' },
      { id: 'w2', label: 'Sat, Nov 28 • 19 trips', sub: '13 Rides • 4 Parcels • 2 Pick & Drop', amount: '+₹1,490', type: 'pickdrop' },
      { id: 'w3', label: 'Fri, Nov 27 • 14 trips', sub: '10 Rides • 4 Parcels', amount: '+₹1,120', type: 'parcel' },
      { id: 'w4', label: 'Thu, Nov 26 • 15 trips', sub: '11 Rides • 4 Parcels', amount: '+₹1,182', type: 'ride' },
    ],
  },
  'This Month': {
    total: '₹26,450',
    subtitle: "This Month's Earnings",
    delta: '+24% vs last month',
    ride: '₹17,900',
    parcel: '₹6,850',
    pickDrop: '₹1,700',
    history: [
      { id: 'm1', label: 'Week 4 (Nov 22 – Nov 29)', sub: '68 trips • 412 km', amount: '+₹6,840', type: 'ride' },
      { id: 'm2', label: 'Week 3 (Nov 15 – Nov 21)', sub: '64 trips • 389 km', amount: '+₹6,520', type: 'parcel' },
      { id: 'm3', label: 'Week 2 (Nov 08 – Nov 14)', sub: '61 trips • 370 km', amount: '+₹6,390', type: 'pickdrop' },
      { id: 'm4', label: 'Week 1 (Nov 01 – Nov 07)', sub: '65 trips • 395 km', amount: '+₹6,700', type: 'ride' },
    ],
  },
};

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
    <g transform="translate(4, 40)">
      {[12, 6, 0].map((y, i) => (
        <g key={i} transform={`translate(0, ${y})`}>
          <ellipse cx="16" cy="9" rx="16" ry="6.5" fill="#D97706" />
          <rect x="0" y="5" width="32" height="4" fill="#F59E0B" />
          <ellipse cx="16" cy="5" rx="16" ry="6.5" fill="#FDE047" stroke="#F59E0B" strokeWidth="0.9" />
        </g>
      ))}
      <text x="16" y="7.5" textAnchor="middle" fontSize="8" fontWeight="800" fill="#B45309">
        ₹
      </text>
    </g>
  </svg>
);

const PickDropMiniIcon: React.FC = () => (
  <svg viewBox="0 0 36 28" className="w-8 h-6 shrink-0" aria-hidden="true">
    <path
      d="M9 21 C15 24, 22 21, 27 14"
      fill="none"
      stroke="#F59E0B"
      strokeWidth="1.8"
      strokeDasharray="2.5 2.5"
      strokeLinecap="round"
    />
    <path
      d="M9 7 C6 7 3.5 9.5 3.5 12.5 C3.5 16.5 9 21.5 9 21.5 C9 21.5 14.5 16.5 14.5 12.5 C14.5 9.5 12 7 9 7 Z"
      fill="#F59E0B"
    />
    <circle cx="9" cy="12" r="2.2" fill="#FFFFFF" />
    <path
      d="M27 2 C24.5 2 22.5 4 22.5 6.5 C22.5 9.8 27 14 27 14 C27 14 31.5 9.8 31.5 6.5 C31.5 4 29.5 2 27 2 Z"
      fill="#EA580C"
    />
    <circle cx="27" cy="6.2" r="1.8" fill="#FFFFFF" />
  </svg>
);

export const EarningsScreen: React.FC<{
  onNavigate: (route: RiderRouteName) => void;
  walletBalance: number;
  onWithdraw: (amount: number) => void;
}> = ({ onNavigate }) => {
  const [period, setPeriod] = useState<PeriodKey>('Today');
  const [selectedDate, setSelectedDate] = useState('2026-11-29');
  const [selectedMonth, setSelectedMonth] = useState('2026-11');

  const current = PERIOD_DATA[period];

  const formattedSelection = useMemo(() => {
    if (period === 'This Month') {
      const [y, m] = selectedMonth.split('-').map(Number);
      return new Date(y, (m || 1) - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }
    const [y, m, d] = selectedDate.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, [period, selectedDate, selectedMonth]);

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
          My Earnings
        </h1>
      </div>

      {/* Main White Rounded Sheet */}
      <div className="flex-1 min-h-0 bg-white rounded-t-[28px] px-5 pt-5 pb-5 overflow-y-auto thin-scroll space-y-4">
        {/* Period Filter Pills */}
        <div className="flex items-center justify-between gap-2">
          {(['Today', 'This Week', 'This Month'] as const).map((tab) => {
            const active = period === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setPeriod(tab)}
                className={`flex-1 py-2.5 px-3 rounded-full text-[13px] transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#FFD000] text-[#111318] font-bold shadow-2xs'
                    : 'bg-[#F3F4F6] text-gray-600 font-semibold hover:bg-gray-200/70'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* Date / Month Selector */}
        <div className="flex items-center justify-between bg-[#F9FAFB] border border-gray-200/70 rounded-xl px-3.5 py-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-600">
            <CalendarBlank size={16} weight="duotone" className="text-amber-600" />
            <span>{period === 'This Month' ? 'Selected Month' : 'Selected Date'}:</span>
            <span className="font-bold text-[#111318]">{formattedSelection}</span>
          </div>
          {period === 'This Month' ? (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
              aria-label="Select month"
              className="text-xs font-bold text-[#111318] bg-white border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:border-[#FFD000] cursor-pointer"
            />
          ) : (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              aria-label="Select date"
              className="text-xs font-bold text-[#111318] bg-white border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:border-[#FFD000] cursor-pointer"
            />
          )}
        </div>

        {/* Hero Summary + Stacked Coins */}
        <div className="flex items-center justify-between gap-3 px-1">
          <div>
            <div className="font-display text-[36px] font-extrabold text-[#111318] tracking-tight leading-none">
              {current.total}
            </div>
            <div className="text-[14px] font-medium text-gray-500 mt-1.5">
              {current.subtitle}
            </div>
            <div className="text-[13px] font-semibold text-[#16A34A] mt-1 flex items-center gap-1">
              <span aria-hidden="true">▲</span>
              <span>{current.delta}</span>
            </div>
          </div>

          <StackedCoinsIllustration />
        </div>

        {/* Earnings Breakdown Card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_6px_22px_rgba(17,19,24,0.06)] divide-y divide-gray-100">
          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <img
                src={`${import.meta.env.BASE_URL}assets/scooty.png`}
                alt=""
                className="w-8 h-7 object-contain shrink-0 select-none"
              />
              <span className="text-[15px] font-semibold text-[#111318] truncate">
                Ride Earnings
              </span>
            </div>
            <span className="font-display text-[17px] font-extrabold text-[#111318] shrink-0">
              {current.ride}
            </span>
          </div>

          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <img
                src={`${import.meta.env.BASE_URL}assets/parcel.png`}
                alt=""
                className="w-8 h-7 object-contain shrink-0 select-none"
              />
              <span className="text-[15px] font-semibold text-[#111318] truncate">
                Parcel Earnings
              </span>
            </div>
            <span className="font-display text-[17px] font-extrabold text-[#111318] shrink-0">
              {current.parcel}
            </span>
          </div>

          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <PickDropMiniIcon />
              <span className="text-[15px] font-semibold text-[#111318] truncate">
                Pick &amp; Drop Earnings
              </span>
            </div>
            <span className="font-display text-[17px] font-extrabold text-[#111318] shrink-0">
              {current.pickDrop}
            </span>
          </div>
        </div>

        {/* Earnings History for Today / Selected Date / Month */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-display text-[15px] font-extrabold text-[#111318]">
              Earnings History ({formattedSelection})
            </h2>
            <span className="text-[11px] font-semibold text-gray-400">
              {current.history.length} entries
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_4px_14px_rgba(17,19,24,0.04)] divide-y divide-gray-100">
            {current.history.map((item) => (
              <div key={item.id} className="px-3.5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[13px] font-bold text-[#111318] truncate">
                    {item.label}
                  </div>
                  <div className="text-[11px] text-gray-500 mt-0.5 truncate">
                    {item.sub}
                  </div>
                </div>
                <span className="font-display text-[14px] font-extrabold text-[#16A34A] shrink-0">
                  {item.amount}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Withdraw Earnings Dark Pill CTA -> goes to Wallet */}
        <button
          type="button"
          onClick={() => onNavigate('Wallet')}
          className="w-full h-14 rounded-full bg-[#16191F] hover:bg-[#1F242D] active:scale-[0.99] text-white font-bold text-[16px] flex items-center justify-between px-5 shadow-[0_10px_24px_rgba(17,19,24,0.22)] transition-all cursor-pointer"
        >
          <span className="flex items-center gap-3">
            <Wallet size={24} weight="fill" className="text-[#FFD000]" />
            <span>Withdraw Earnings</span>
          </span>
          <ArrowRight size={20} weight="bold" className="text-white" />
        </button>
      </div>

      {/* Bottom Navigation */}
      <RiderBottomNav active="Earnings" onNavigate={onNavigate} />
    </div>
  );
};
