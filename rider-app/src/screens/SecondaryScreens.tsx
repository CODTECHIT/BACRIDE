import React, { useState } from 'react';
import { ArrowLeft, Headset, Siren } from '@phosphor-icons/react';
import { BacrideSoloScooterMark } from '../components/BacrideIcons';
import { RiderBottomNav } from '../components/BottomNav';
import type { RiderRouteName } from '../navigation/types';

type TripFilter = 'All' | 'Completed' | 'Cancelled';

interface TripItem {
  id: string;
  title: string;
  type: 'ride' | 'parcel' | 'pickdrop';
  status: 'Completed' | 'Cancelled';
  amount: string;
  pickup: string;
  drop: string;
  meta: string;
}

const TRIPS_DATA: TripItem[] = [
  {
    id: 'BR892',
    title: 'Ride #BR892',
    type: 'ride',
    status: 'Completed',
    amount: '₹132',
    pickup: 'Miyapur, Hyderabad',
    drop: 'Kukatpally, Hyderabad',
    meta: '5.4 km • 18 min • Today, 05:14 PM',
  },
  {
    id: 'BR889',
    title: 'Parcel #BR889',
    type: 'parcel',
    status: 'Completed',
    amount: '₹95',
    pickup: 'Ameerpet, Hyderabad',
    drop: 'Madhapur, Hyderabad',
    meta: '4.2 km • 15 min • Today, 02:30 PM',
  },
  {
    id: 'BR885',
    title: 'Pick & Drop #BR885',
    type: 'pickdrop',
    status: 'Cancelled',
    amount: '₹0',
    pickup: 'Gachibowli, Hyderabad',
    drop: 'Kondapur, Hyderabad',
    meta: '3.1 km • Yesterday, 06:45 PM',
  },
];

const PickDropTripBadgeIcon: React.FC = () => (
  <svg viewBox="0 0 28 24" className="w-6 h-5 shrink-0" aria-hidden="true">
    <path
      d="M7 18 C12 20, 17 18, 21 12"
      fill="none"
      stroke="#F59E0B"
      strokeWidth="1.6"
      strokeDasharray="2 2"
      strokeLinecap="round"
    />
    <path
      d="M7 6 C4.8 6 3 7.8 3 10 C3 13.2 7 17.5 7 17.5 C7 17.5 11 13.2 11 10 C11 7.8 9.2 6 7 6 Z"
      fill="#F59E0B"
    />
    <circle cx="7" cy="9.8" r="1.7" fill="#FFFFFF" />
    <path
      d="M21 2 C19.2 2 17.8 3.4 17.8 5.2 C17.8 7.8 21 11.2 21 11.2 C21 11.2 24.2 7.8 24.2 5.2 C24.2 3.4 22.8 2 21 2 Z"
      fill="#EA580C"
    />
    <circle cx="21" cy="5" r="1.4" fill="#FFFFFF" />
  </svg>
);

export const RiderHistoryScreen: React.FC<{ onNavigate: (route: RiderRouteName) => void }> = ({ onNavigate }) => {
  const [filter, setFilter] = useState<TripFilter>('All');

  const filteredTrips = filter === 'All' ? TRIPS_DATA : TRIPS_DATA.filter((t) => t.status === filter);

  const renderTripIcon = (type: TripItem['type']) => {
    if (type === 'ride') {
      return (
        <img
          src={`${import.meta.env.BASE_URL}assets/scooty.png`}
          alt=""
          className="w-7 h-6 object-contain select-none"
        />
      );
    }
    if (type === 'parcel') {
      return (
        <img
          src={`${import.meta.env.BASE_URL}assets/parcel.png`}
          alt=""
          className="w-7 h-6 object-contain select-none"
        />
      );
    }
    return <PickDropTripBadgeIcon />;
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#16191F]">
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
          Trips
        </h1>
      </div>

      {/* Main White Rounded Sheet */}
      <div className="flex-1 min-h-0 bg-white rounded-t-[28px] px-4 pt-5 pb-4 overflow-y-auto thin-scroll space-y-4">
        {/* Filter Pills */}
        <div className="flex items-center justify-between gap-2">
          {(['All', 'Completed', 'Cancelled'] as const).map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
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

        {/* Trip Cards */}
        <div className="space-y-3">
          {filteredTrips.map((trip) => {
            const isCompleted = trip.status === 'Completed';
            return (
              <div
                key={trip.id}
                className="bg-white rounded-2xl border border-gray-100 shadow-[0_6px_20px_rgba(17,19,24,0.06)] p-4 space-y-2.5"
              >
                {/* Top row: Icon + Title + Status + Fare */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-10 h-10 rounded-full bg-[#F3F4F6] flex items-center justify-center shrink-0">
                      {renderTripIcon(trip.type)}
                    </span>
                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                      <span className="font-display text-[15px] font-bold text-[#111318] truncate">
                        {trip.title}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                          isCompleted
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FEE2E2] text-[#B91C1C]'
                        }`}
                      >
                        {trip.status}
                      </span>
                    </div>
                  </div>

                  <span className="font-display text-[17px] font-extrabold text-[#111318] shrink-0">
                    {trip.amount}
                  </span>
                </div>

                {/* Pickup -> Drop Timeline */}
                <div className="flex items-stretch gap-2.5 pl-11">
                  <div className="flex flex-col items-center py-1 shrink-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" />
                    <span className="w-0.5 flex-1 my-0.5 border-l border-dashed border-gray-300 min-h-[14px]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5 text-[13px] font-medium text-[#111318]">
                    <div className="truncate">{trip.pickup}</div>
                    <div className="truncate">{trip.drop}</div>
                  </div>
                </div>

                {/* Meta Footer */}
                <div className="pt-2 border-t border-gray-100 text-[12px] text-gray-500 font-medium pl-11">
                  {trip.meta}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Navigation */}
      <RiderBottomNav active="Trips" onNavigate={onNavigate} />
    </div>
  );
};

export const RiderSupportScreen: React.FC<{ onNavigate: (route: RiderRouteName) => void }> = ({ onNavigate }) => {
  const [sent, setSent] = useState(false);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F9FAFB]">
      <div className="bg-gradient-to-b from-[#ffae2e] via-[#ffbe4d] to-[#ffb338] px-5 pt-7 pb-8 rounded-b-[32px] flex items-center justify-between shrink-0 shadow-md relative z-10">
        <button type="button" onClick={() => onNavigate('Home')} className="p-2.5 rounded-2xl bg-white/30 hover:bg-white/50 text-gray-900 cursor-pointer transition-colors shadow-2xs" aria-label="Back">
          <ArrowLeft size={24} weight="bold" />
        </button>
        <div className="flex items-center gap-2.5">
          <BacrideSoloScooterMark className="w-13 h-8.5 text-[#111318]" />
          <h2 className="font-black text-xl sm:text-2xl text-gray-900 tracking-tight">Partner Support &amp; SOS</h2>
        </div>
        <span className="w-11" />
      </div>
      <div className="flex-1 min-h-0 p-4 space-y-3 overflow-y-auto thin-scroll">
        <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Siren size={20} weight="fill" className="text-red-600" />
            <div>
              <div className="text-xs font-extrabold text-red-900">Emergency Partner SOS</div>
              <div className="text-[11px] text-red-700">24/7 Hyderabad Safety Helpline</div>
            </div>
          </div>
          <button type="button" className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer">
            Call SOS
          </button>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-gray-900">
            <Headset size={17} weight="duotone" className="text-amber-600" />
            <span>Contact Partner Helpdesk</span>
          </div>
          <textarea rows={3} placeholder="Describe payout, KYC, or trip issue..." className="w-full rounded-xl border border-gray-200 p-2.5 text-xs focus:outline-none focus:border-amber-400" />
          <button type="button" onClick={() => setSent(true)} className="w-full py-2.5 rounded-full bg-[#ffae2e] hover:bg-[#f09f20] text-[#111318] text-xs font-bold cursor-pointer transition-colors">
            {sent ? 'Ticket Raised (#PTR-819)' : 'Submit Ticket'}
          </button>
        </div>
      </div>
    </div>
  );
};
