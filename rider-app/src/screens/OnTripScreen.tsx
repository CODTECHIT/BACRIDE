import React, { useState } from 'react';
import { ArrowLeft, CaretDoubleRight, Crosshair, MapPin, Phone } from '@phosphor-icons/react';
import { BacrideSoloScooterMark } from '../components/BacrideIcons';
import { RiderBottomNav } from '../components/BottomNav';
import type { RiderRouteName } from '../navigation/types';

export const OnTripScreen: React.FC<{ onNavigate: (route: RiderRouteName) => void }> = ({ onNavigate }) => {
  const [tripMode, setTripMode] = useState<'Ride' | 'Parcel'>('Ride');
  const [recentered, setRecentered] = useState(false);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#16191F]">
      {/* Dark Header */}
      <div className="px-5 pt-5 pb-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('IncomingRequest')}
            className="p-2 -ml-2 rounded-xl text-white hover:bg-white/10 cursor-pointer transition-colors"
            aria-label="Back"
          >
            <ArrowLeft size={22} weight="bold" />
          </button>
          <h1 className="font-display text-[19px] font-bold text-white tracking-tight">
            Trip in Progress
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setTripMode((m) => (m === 'Ride' ? 'Parcel' : 'Ride'))}
          className="px-4 py-1.5 rounded-full bg-[#ffae2e] hover:bg-[#e89a1f] text-[#111318] font-bold text-[13px] shadow-xs cursor-pointer transition-colors"
        >
          {tripMode}
        </button>
      </div>

      {/* Rounded Map Container */}
      <div className="flex-1 min-h-0 relative rounded-t-[28px] overflow-hidden bg-[#EAECEF]">
        {/* Crisp Vector Street Map + Blue Route + Pins */}
        <svg
          viewBox="0 0 400 460"
          preserveAspectRatio="xMidYMid slice"
          className={`w-full h-full block transition-transform duration-300 ${recentered ? 'scale-[1.03]' : 'scale-100'}`}
          aria-label="Live trip route map"
        >
          <rect width="400" height="460" fill="#EAECEF" />

          {/* Subtle green park blocks */}
          <rect x="24" y="34" width="66" height="54" rx="12" fill="#DCEBD5" />
          <rect x="290" y="290" width="84" height="62" rx="12" fill="#DCEBD5" />

          {/* Secondary streets */}
          <g stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" fill="none">
            <path d="M-10 95 L410 55" />
            <path d="M-10 175 L410 195" />
            <path d="M-10 265 L410 245" />
            <path d="M-10 355 L410 330" />
            <path d="M75 -10 L55 470" />
            <path d="M165 -10 L185 470" />
            <path d="M270 -10 L250 470" />
            <path d="M350 -10 L365 470" />
            <path d="M20 420 Q160 320 260 220 T390 60" />
            <path d="M10 30 Q140 130 220 290 T330 450" />
          </g>

          {/* Major avenues */}
          <g stroke="#FFFFFF" strokeWidth="11" strokeLinecap="round" fill="none">
            <path d="M-10 215 Q160 155 410 120" />
            <path d="M130 -10 Q165 210 140 470" />
            <path d="M295 -10 Q275 190 325 470" />
          </g>

          {/* Blue Route Line */}
          <path
            d="M78 104 C82 140, 128 118, 162 128 C186 135, 198 185, 196 226 C194 268, 212 288, 250 282 C282 276, 304 282, 326 292"
            fill="none"
            stroke="#2563EB"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Green Pickup Pin (Top-Left) */}
          <g transform="translate(78, 102)">
            <ellipse cx="0" cy="4" rx="7" ry="3" fill="rgba(0,0,0,0.16)" />
            <path
              d="M0 -30 C-10 -30 -17 -22 -17 -12 C-17 0 0 12 0 12 C0 12 17 0 17 -12 C17 -22 10 -30 0 -30 Z"
              fill="#16A34A"
              stroke="#FFFFFF"
              strokeWidth="2.5"
            />
            <circle cy="-13" r="5.5" fill="#FFFFFF" />
          </g>

          {/* Red Drop Pin (Right) */}
          <g transform="translate(326, 290)">
            <ellipse cx="0" cy="4" rx="7" ry="3" fill="rgba(0,0,0,0.16)" />
            <path
              d="M0 -30 C-10 -30 -17 -22 -17 -12 C-17 0 0 12 0 12 C0 12 17 0 17 -12 C17 -22 10 -30 0 -30 Z"
              fill="#DC2626"
              stroke="#FFFFFF"
              strokeWidth="2.5"
            />
            <circle cy="-13" r="5.5" fill="#FFFFFF" />
          </g>
        </svg>

        {/* Center Yellow Scooter Rider Marker */}
        <div
          className="absolute left-1/2 top-[47%] -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-[#ffae2e] border-[3px] border-white shadow-[0_8px_20px_rgba(255,174,46,0.55)] flex items-center justify-center pointer-events-none"
          aria-hidden="true"
        >
          <BacrideSoloScooterMark className="w-9 h-7" />
        </div>

        {/* Floating Recenter Button */}
        <button
          type="button"
          onClick={() => setRecentered((r) => !r)}
          className="absolute bottom-8 right-4 w-11 h-11 rounded-full bg-white hover:bg-gray-50 active:scale-95 shadow-[0_4px_14px_rgba(0,0,0,0.14)] border border-gray-100 flex items-center justify-center text-[#111318] cursor-pointer transition-all"
          aria-label="Recenter map"
        >
          <Crosshair size={22} weight="bold" />
        </button>
      </div>

      {/* Bottom White Action Sheet */}
      <div className="bg-white rounded-t-[28px] -mt-5 relative z-10 px-5 pt-5 pb-4 shadow-[0_-8px_28px_rgba(0,0,0,0.12)] shrink-0">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <MapPin size={28} weight="fill" className="text-[#DC2626] shrink-0" />
            <div className="min-w-0">
              <div className="text-[12px] font-medium text-gray-500">Drop to</div>
              <div className="font-display text-[17px] font-extrabold text-[#111318] truncate leading-snug">
                Kukatpally, Hyderabad
              </div>
            </div>
          </div>

          <a
            href="tel:+919703456789"
            className="w-11 h-11 rounded-full bg-gray-100 hover:bg-gray-200 active:scale-95 text-[#111318] flex items-center justify-center shrink-0 transition-all"
            aria-label="Call customer"
          >
            <Phone size={20} weight="fill" />
          </a>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('Earnings')}
          className="w-full h-14 mt-4 rounded-full bg-[#ffae2e] hover:bg-[#e89a1f] active:scale-[0.99] text-[#111318] font-extrabold text-[17px] flex items-center justify-center gap-2.5 shadow-[0_6px_18px_rgba(255,174,46,0.32)] transition-all cursor-pointer"
        >
          <CaretDoubleRight size={20} weight="bold" />
          <span>Complete Trip</span>
        </button>
      </div>

      {/* Bottom Navigation */}
      <RiderBottomNav active="Home" onNavigate={onNavigate} />
    </div>
  );
};
