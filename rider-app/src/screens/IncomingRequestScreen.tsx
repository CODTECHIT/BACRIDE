import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Clock, MapPin, Path, X } from '@phosphor-icons/react';
import { BacrideSoloScooterMark } from '../components/BacrideIcons';
import type { RiderRouteName } from '../navigation/types';

export const IncomingRequestScreen: React.FC<{ onNavigate: (route: RiderRouteName) => void }> = ({ onNavigate }) => {
  const totalSeconds = 28;
  const [countdown, setCountdown] = useState(totalSeconds);

  useEffect(() => {
    const t = window.setInterval(() => {
      setCountdown((c) => (c <= 1 ? totalSeconds : c - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, []);

  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const progressOffset = circumference * (1 - countdown / totalSeconds);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#16191F] px-5 pt-6 pb-7 justify-between overflow-y-auto thin-scroll">
      {/* Top Bar + Countdown Ring */}
      <div className="shrink-0">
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
            Incoming Request
          </h1>
        </div>

        {/* Glowing circular countdown badge */}
        <div className="mt-2 flex justify-end">
          <div className="relative w-[72px] h-[72px] flex items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full blur-md bg-[#ffae2e]/35"
            />
            <svg viewBox="0 0 72 72" className="w-full h-full -rotate-90 relative z-10">
              <circle
                cx="36"
                cy="36"
                r={radius}
                fill="#1C2029"
                stroke="rgba(255,174,46, 0.22)"
                strokeWidth="4.5"
              />
              <circle
                cx="36"
                cy="36"
                r={radius}
                fill="none"
                stroke="#ffae2e"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={progressOffset}
                className="transition-[stroke-dashoffset] duration-500 ease-linear"
              />
            </svg>
            <span className="absolute z-20 font-display text-[19px] font-extrabold text-white">
              {countdown}s
            </span>
          </div>
        </div>
      </div>

      {/* Main White Request Card */}
      <div className="bg-white rounded-[28px] p-5 shadow-[0_14px_34px_rgba(0,0,0,0.28)] my-3">
        {/* Badge + Title */}
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center justify-center bg-[#ffae2e] rounded-full px-3.5 py-1.5 shadow-2xs">
            <BacrideSoloScooterMark className="w-8 h-6" />
          </span>
          <span className="font-display text-[16px] font-extrabold text-[#111318]">
            Ride Request
          </span>
        </div>

        {/* Hero Fare */}
        <div className="mt-5 text-center">
          <div className="font-display text-[42px] font-extrabold text-[#111318] leading-none tracking-tight">
            ₹132
          </div>
          <div className="mt-1.5 text-[13px] font-medium text-gray-500">
            Est. Earnings
          </div>
        </div>

        {/* Distance & Time */}
        <div className="mt-5 pt-4 border-t border-gray-100 grid grid-cols-2 divide-x divide-gray-100">
          <div className="flex items-center justify-center gap-2.5 pr-2">
            <Path size={24} weight="bold" className="text-[#111318] shrink-0" />
            <div>
              <div className="font-display text-[17px] font-extrabold text-[#111318] leading-tight">
                5.4 km
              </div>
              <div className="text-[12px] font-medium text-gray-500">Distance</div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2.5 pl-2">
            <Clock size={24} weight="regular" className="text-[#111318] shrink-0" />
            <div>
              <div className="font-display text-[17px] font-extrabold text-[#111318] leading-tight">
                18 min
              </div>
              <div className="text-[12px] font-medium text-gray-500">Est. Time</div>
            </div>
          </div>
        </div>

        {/* Pickup & Drop Route */}
        <div className="mt-5 pt-4 border-t border-gray-100 flex gap-3.5">
          {/* Vertical Pin Connector */}
          <div className="flex flex-col items-center pt-1 shrink-0">
            <MapPin size={24} weight="fill" className="text-[#16A34A]" />
            <div className="w-0.5 flex-1 my-1 border-l-2 border-dashed border-gray-300 min-h-[28px]" />
            <MapPin size={24} weight="fill" className="text-[#DC2626]" />
          </div>

          {/* Addresses */}
          <div className="flex-1 min-w-0 space-y-3">
            <div className="pb-3 border-b border-gray-100">
              <div className="text-[12px] font-medium text-gray-500">Pickup</div>
              <div className="text-[16px] font-bold text-[#111318] mt-0.5 truncate">
                Miyapur, Hyderabad
              </div>
            </div>

            <div>
              <div className="text-[12px] font-medium text-gray-500">Drop</div>
              <div className="text-[16px] font-bold text-[#111318] mt-0.5 truncate">
                Kukatpally, Hyderabad
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stacked Action Buttons */}
      <div className="space-y-3 pt-1 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('OnTrip')}
          className="w-full h-14 rounded-full bg-[#ffae2e] hover:bg-[#e89a1f] active:scale-[0.99] text-[#111318] font-bold text-[17px] flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(255,174,46,0.28)] transition-all cursor-pointer"
        >
          <Check size={20} weight="bold" />
          <span>Accept</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('Home')}
          className="w-full h-14 rounded-full bg-[#FDECEC] hover:bg-[#FADADA] active:scale-[0.99] text-[#B91C1C] font-bold text-[17px] flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <X size={20} weight="bold" />
          <span>Reject</span>
        </button>
      </div>
    </div>
  );
};
