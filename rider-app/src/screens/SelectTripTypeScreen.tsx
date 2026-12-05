import React, { useState } from 'react';
import { ArrowLeft, CaretRight } from '@phosphor-icons/react';
import { RiderBottomNav } from '../components/BottomNav';
import type { RiderRouteName } from '../navigation/types';
import { apiRequest } from '../services/api';
import type { RiderProfileData } from '../types/rider';

type TripTypeId = 'Ride' | 'Parcel' | 'Pick & Drop';

const PickDropRouteIcon: React.FC = () => (
  <svg viewBox="0 0 64 48" className="w-14 h-11 shrink-0" aria-hidden="true">
    <path
      d="M15 35 C25 41, 38 35, 48 23"
      fill="none"
      stroke="#F59E0B"
      strokeWidth="2.2"
      strokeDasharray="3.5 3.5"
      strokeLinecap="round"
    />
    <path
      d="M15 11 C9.5 11 5 15.5 5 21 C5 28 15 37 15 37 C15 37 25 28 25 21 C25 15.5 20.5 11 15 11 Z"
      fill="#F59E0B"
    />
    <circle cx="15" cy="20.5" r="3.8" fill="#FFFFFF" />
    <path
      d="M48 4 C43.5 4 40 7.5 40 12 C40 17.5 48 25 48 25 C48 25 56 17.5 56 12 C56 7.5 52.5 4 48 4 Z"
      fill="#EA580C"
    />
    <circle cx="48" cy="11.5" r="3" fill="#FFFFFF" />
  </svg>
);

export const SelectTripTypeScreen: React.FC<{
  onNavigate: (route: RiderRouteName) => void;
  profile?: RiderProfileData | null;
  onProfileUpdated?: (p: RiderProfileData) => void;
}> = ({ onNavigate, profile, onProfileUpdated }) => {
  const [selected, setSelected] = useState<TripTypeId>(
    profile?.acceptsParcel && !profile?.acceptsRide ? 'Parcel' : 'Ride'
  );
  const [saving, setSaving] = useState(false);

  const options: {
    id: TripTypeId;
    title: string;
    subtitle: string;
    target: RiderRouteName;
    renderIcon: () => React.ReactNode;
  }[] = [
    {
      id: 'Ride',
      title: 'Ride',
      subtitle: 'Take a passenger',
      target: 'IncomingRequest',
      renderIcon: () => (
        <img
          src={`${import.meta.env.BASE_URL}assets/scooty.png`}
          alt="Ride"
          className="w-14 h-11 object-contain drop-shadow-[0_4px_6px_rgba(17,19,24,0.14)] shrink-0 select-none"
        />
      ),
    },
    {
      id: 'Parcel',
      title: 'Parcel',
      subtitle: 'Deliver a package',
      target: 'OnTrip',
      renderIcon: () => (
        <img
          src={`${import.meta.env.BASE_URL}assets/parcel.png`}
          alt="Parcel"
          className="w-13 h-11 object-contain drop-shadow-[0_4px_6px_rgba(217,119,6,0.18)] shrink-0 select-none"
        />
      ),
    },
    {
      id: 'Pick & Drop',
      title: 'Pick & Drop',
      subtitle: 'Personal / Local trip',
      target: 'IncomingRequest',
      renderIcon: () => <PickDropRouteIcon />,
    },
  ];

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
          Select Trip Type
        </h1>
      </div>

      {/* White Rounded Content Sheet */}
      <div className="flex-1 min-h-0 bg-white rounded-t-[28px] px-4 pt-6 pb-4 overflow-y-auto thin-scroll space-y-3.5">
        {options.map((opt) => {
          const isSelected = selected === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={saving}
              onClick={async () => {
                setSelected(opt.id);
                setSaving(true);
                try {
                  const updated = await apiRequest<RiderProfileData>('/api/v1/rider/availability', {
                    method: 'PATCH',
                    body: JSON.stringify({
                      isOnline: profile?.isOnline ?? true,
                      acceptsRide: opt.id !== 'Parcel',
                      acceptsParcel: opt.id !== 'Ride',
                    }),
                  });
                  onProfileUpdated?.(updated);
                } catch {
                  // ignore
                } finally {
                  setSaving(false);
                }
                onNavigate(opt.target);
              }}
              className={`w-full rounded-2xl px-4 py-4 flex items-center justify-between gap-3 text-left transition-all cursor-pointer active:scale-[0.99] ${
                isSelected
                  ? 'bg-[#fff8eb] border-2 border-[#ffae2e] shadow-[0_6px_18px_rgba(255,174,46,0.18)]'
                  : 'bg-white border border-gray-200/80 shadow-[0_4px_14px_rgba(17,19,24,0.05)] hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-14 flex items-center justify-center shrink-0">
                  {opt.renderIcon()}
                </div>
                <div className="min-w-0">
                  <div className="font-display text-[19px] font-extrabold text-[#111318] leading-tight">
                    {opt.title}
                  </div>
                  <div className="text-[13px] font-medium text-gray-600 mt-0.5">
                    {opt.subtitle}
                  </div>
                </div>
              </div>

              <CaretRight size={20} weight="bold" className="text-[#111318] shrink-0" />
            </button>
          );
        })}
      </div>

      {/* Bottom Navigation */}
      <RiderBottomNav active="Trips" onNavigate={onNavigate} />
    </div>
  );
};
