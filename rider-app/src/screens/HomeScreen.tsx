import React from 'react';
import { ArrowRight, Bell, CheckCircle, Clock, List, MapPin, WarningCircle, X } from '@phosphor-icons/react';
import { RiderBottomNav } from '../components/BottomNav';
import type { RiderRouteName } from '../navigation/types';
import type { DailyEarningsSummary, RiderProfileData } from '../types/rider';

const YellowWalletIllustration: React.FC = () => (
  <svg viewBox="0 0 64 56" className="w-16 h-14 shrink-0" aria-hidden="true">
    <path d="M16 14 L46 4 L52 18 L20 24 Z" fill="#FDE047" stroke="#F59E0B" strokeWidth="1.2" />
    <path d="M22 16 L50 10 L53 22 L24 25 Z" fill="#FEF08A" stroke="#F59E0B" strokeWidth="1" />
    <rect x="8" y="16" width="46" height="34" rx="8" fill="url(#walletGrad)" />
    <rect x="38" y="27" width="18" height="12" rx="6" fill="#F59E0B" />
    <circle cx="44" cy="33" r="3" fill="#1F2937" />
    <defs>
      <linearGradient id="walletGrad" x1="8" y1="16" x2="54" y2="50" gradientUnits="userSpaceOnUse">
        <stop stopColor="#ffbe4d" />
        <stop offset="1" stopColor="#F59E0B" />
      </linearGradient>
    </defs>
  </svg>
);

const PickDropPinsIcon: React.FC = () => (
  <svg viewBox="0 0 72 48" className="w-16 h-11 shrink-0" aria-hidden="true">
    <path
      d="M18 36 C28 42, 42 36, 52 24"
      fill="none"
      stroke="#D97706"
      strokeWidth="2"
      strokeDasharray="3.5 3.5"
      strokeLinecap="round"
    />
    <path
      d="M18 12 C12.5 12 8 16.5 8 22 C8 29 18 38 18 38 C18 38 28 29 28 22 C28 16.5 23.5 12 18 12 Z"
      fill="#F59E0B"
    />
    <circle cx="18" cy="21.5" r="4" fill="#FFF7ED" />
    <path
      d="M52 4 C47.5 4 44 7.5 44 12 C44 17.5 52 25 52 25 C52 25 60 17.5 60 12 C60 7.5 56.5 4 52 4 Z"
      fill="#EA580C"
    />
    <circle cx="52" cy="11.5" r="3.2" fill="#FFF7ED" />
  </svg>
);

export const HomeScreen: React.FC<{
  onNavigate: (route: RiderRouteName) => void;
  onOpenMenu: () => void;
  walletBalance: number;
  companyDebt?: number;
  userName?: string;
  profile: RiderProfileData | null;
  todayEarnings: DailyEarningsSummary | null;
  pendingOffersCount: number;
  hasActiveTrip: boolean;
  onToggleOnline: (nextOnline: boolean) => void;
  onDismissApprovalBanner?: () => void;
  togglingOnline?: boolean;
  riderCoords?: { lat: number; lng: number } | null;
}> = ({
  onNavigate,
  onOpenMenu,
  walletBalance,
  companyDebt = 0,
  userName = 'Partner',
  profile,
  todayEarnings,
  pendingOffersCount,
  hasActiveTrip,
  onToggleOnline,
  onDismissApprovalBanner,
  togglingOnline = false,
  riderCoords,
}) => {
  const online = Boolean(profile?.isOnline);
  const firstName = userName.split(' ')[0] || 'Partner';

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#16191F]">
      {/* Top Dark Header */}
      <div className="px-5 pt-6 pb-5 shrink-0">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onOpenMenu}
            className="p-2 -ml-2 rounded-xl text-white hover:bg-white/10 cursor-pointer transition-colors"
            aria-label="Open menu"
          >
            <List size={26} weight="bold" />
          </button>

          <div className="flex items-center gap-2.5 select-none">
            <div className="w-10 h-10 rounded-full overflow-hidden border border-[#ffae2e]/40 shrink-0">
              <img
                src={`${import.meta.env.BASE_URL}assets/bacride-rider-logo.jpeg`}
                alt="Bacride"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="leading-tight">
              <div className="font-display text-[19px] font-extrabold text-[#ffae2e] tracking-tight leading-none">
                Bacride
              </div>
              <div className="text-[11px] font-medium text-gray-200 leading-tight mt-0.5">
                Riders App
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('IncomingRequest')}
            className="relative p-2 -mr-2 rounded-xl text-white hover:bg-white/10 cursor-pointer transition-colors"
            aria-label="Incoming requests"
          >
            <Bell size={24} weight="regular" />
            {pendingOffersCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center leading-none">
                {pendingOffersCount}
              </span>
            )}
          </button>
        </div>

        {/* Rider Greeting + Online Toggle */}
        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-full bg-[#ffae2e] text-[#111318] font-black text-lg flex items-center justify-center border-2 border-white shrink-0">
              {firstName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-[17px] font-bold text-white truncate leading-snug">
                Hi {firstName}
              </h1>
              <p className="text-[12px] text-gray-300 font-medium truncate flex items-center gap-1">
                <MapPin size={12} weight="fill" className="text-[#ffae2e] shrink-0" />
                <span>
                  {profile?.vehicleNumber || profile?.vehicleType || 'BIKE'} •{' '}
                  {riderCoords ? 'GPS Ready' : 'Locating...'}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            disabled={togglingOnline}
            aria-checked={online}
            onClick={() => onToggleOnline(!online)}
            className={`shrink-0 h-9 px-1.5 rounded-full flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-70 ${
              online ? 'bg-[#16A34A] pl-3.5' : 'bg-gray-600 pr-3.5 flex-row-reverse'
            }`}
          >
            <span className="text-[13px] font-bold text-white">
              {online ? 'Online' : 'Offline'}
            </span>
            <span className="w-6 h-6 rounded-full bg-white shadow-sm" />
          </button>
        </div>
      </div>

      {/* Main White Rounded Content Sheet */}
      <div className="flex-1 min-h-0 bg-white rounded-t-[28px] px-4 pt-5 pb-4 overflow-y-auto thin-scroll space-y-3.5">
        {profile && !profile.approvalBannerDismissed && (
          <>
            {profile.kycStatus === 'APPROVED' ? (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start justify-between gap-3 shadow-2xs">
                <div className="flex items-start gap-2.5">
                  <CheckCircle size={22} weight="fill" className="text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-extrabold text-emerald-900">
                      Account Approved!
                    </div>
                    <p className="text-[11px] text-emerald-800 mt-0.5 leading-snug">
                      Your documents are verified. Go Online above to start receiving ride &amp; parcel orders.
                    </p>
                  </div>
                </div>
                {onDismissApprovalBanner && (
                  <button
                    type="button"
                    onClick={onDismissApprovalBanner}
                    className="p-1 rounded-full text-emerald-700 hover:bg-emerald-100 cursor-pointer shrink-0"
                    aria-label="Close approval banner permanently"
                  >
                    <X size={16} weight="bold" />
                  </button>
                )}
              </div>
            ) : profile.kycStatus === 'REJECTED' ? (
              <div className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <WarningCircle size={22} weight="fill" className="text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-extrabold text-red-900">Verification Needs Attention</div>
                    <p className="text-[11px] text-red-700 mt-0.5">
                      Please update your documents in Onboarding to get approved.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('Kyc')}
                  className="px-3 py-1.5 rounded-full bg-red-600 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                >
                  Update
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Clock size={22} weight="fill" className="text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-extrabold text-amber-950">
                      {profile.onboardingSubmitted
                        ? 'Account Status: Under Review'
                        : 'Complete Partner Onboarding'}
                    </div>
                    <p className="text-[11px] text-amber-800 mt-0.5 leading-snug">
                      {profile.onboardingSubmitted
                        ? 'Our support team will review your documents and approve your account within 24 hours.'
                        : 'Submit your vehicle, KYC documents, bank & nominee details to start receiving orders.'}
                    </p>
                  </div>
                </div>
                {!profile.onboardingSubmitted && (
                  <button
                    type="button"
                    onClick={() => onNavigate('Kyc')}
                    className="px-3 py-1.5 rounded-full bg-[#111318] text-white text-[11px] font-bold shrink-0 cursor-pointer"
                  >
                    Start
                  </button>
                )}
              </div>
            )}
          </>
        )}

        {hasActiveTrip && (
          <button
            type="button"
            onClick={() => onNavigate('OnTrip')}
            className="w-full py-3 px-4 rounded-2xl bg-emerald-600 text-white font-bold text-xs flex items-center justify-between shadow-md cursor-pointer"
          >
            <span>You have an active trip in progress</span>
            <span className="inline-flex items-center gap-1 bg-white/20 px-2.5 py-1 rounded-full">
              Resume <ArrowRight size={13} weight="bold" />
            </span>
          </button>
        )}

        {/* Today's Earnings Card */}
        <div
          onClick={() => onNavigate('Earnings')}
          className="bg-white rounded-2xl border border-gray-100 shadow-[0_6px_20px_rgba(17,19,24,0.06)] px-5 py-4 flex items-center justify-between gap-3 cursor-pointer"
        >
          <div>
            <div className="text-[13px] font-medium text-gray-600">Today&apos;s Net Earnings</div>
            <div className="font-display text-[30px] font-extrabold text-[#111318] tracking-tight leading-tight mt-0.5">
              ₹{(todayEarnings?.net ?? 0).toLocaleString('en-IN')}
            </div>
            <div className="text-[12px] font-semibold text-[#16A34A] mt-1">
              Wallet Balance: ₹{walletBalance.toLocaleString('en-IN')}
            </div>
            {companyDebt > 0 && (
              <div className="text-[11px] font-bold text-red-600 mt-0.5">
                Company Debt Due: ₹{companyDebt.toLocaleString('en-IN')}
              </div>
            )}
          </div>
          <YellowWalletIllustration />
        </div>

        {/* 3-Column Metrics */}
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { label: 'Today Trips', value: String(todayEarnings?.trips ?? 0) },
            { label: 'Total Trips', value: String(profile?.totalTrips ?? 0) },
            { label: 'Rating', value: `${(profile?.rating ?? 5).toFixed(1)} ★` },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-white rounded-2xl border border-gray-100 shadow-[0_4px_14px_rgba(17,19,24,0.05)] py-3 px-2 text-center"
            >
              <div className="text-[12px] font-medium text-gray-500">{stat.label}</div>
              <div className="font-display text-[17px] font-extrabold text-[#111318] mt-0.5">
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        {/* Ride & Parcel 2-Column Cards */}
        <div className="grid grid-cols-2 gap-3 pt-0.5">
          <button
            type="button"
            onClick={() => onNavigate('IncomingRequest')}
            className="group relative overflow-hidden bg-gradient-to-br from-[#FFFDF2] via-[#FFF6CC] to-[#FFE89E] border border-[#F59E0B]/30 rounded-2xl pt-3 pb-4 px-3 flex flex-col items-center justify-center text-center shadow-[0_6px_18px_rgba(245,158,11,0.12)] hover:-translate-y-0.5 transition-all cursor-pointer"
          >
            <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/85 text-[10px] font-bold text-emerald-700 shadow-2xs">
              <span className={`w-1.5 h-1.5 rounded-full ${online ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'}`} />
              {pendingOffersCount > 0 ? `${pendingOffersCount} New` : online ? 'Live' : 'Offline'}
            </span>
            <img
              src={`${import.meta.env.BASE_URL}assets/bike.png`}
              alt="Ride Requests"
              className="w-20 h-16 object-contain drop-shadow-[0_6px_10px_rgba(17,19,24,0.18)] group-hover:scale-105 transition-transform duration-200 select-none"
            />
            <span className="font-display text-[18px] font-extrabold text-[#111318] mt-1 leading-tight">
              Ride Radar
            </span>
            <span className="text-[12px] font-medium text-gray-700 mt-0.5">
              Nearby Requests
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('SelectTripType')}
            className="group relative overflow-hidden bg-gradient-to-br from-[#FFFFFF] via-[#F8FAFC] to-[#ECEFF4] border border-gray-200/90 rounded-2xl pt-3 pb-4 px-3 flex flex-col items-center justify-center text-center shadow-[0_6px_18px_rgba(17,19,24,0.06)] hover:-translate-y-0.5 transition-all cursor-pointer"
          >
            <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-amber-100/90 text-[10px] font-bold text-amber-800">
              Prefs
            </span>
            <img
              src={`${import.meta.env.BASE_URL}assets/parcel.png`}
              alt="Trip Preferences"
              className="w-16 h-16 object-contain drop-shadow-[0_6px_10px_rgba(217,119,6,0.2)] group-hover:scale-105 transition-transform duration-200 select-none"
            />
            <span className="font-display text-[18px] font-extrabold text-[#111318] mt-1 leading-tight">
              Trip Types
            </span>
            <span className="text-[12px] font-medium text-gray-600 mt-0.5">
              Ride &amp; Parcel
            </span>
          </button>
        </div>

        {/* Full-Width KYC / Vehicle Setup Card */}
        <button
          type="button"
          onClick={() => onNavigate('Kyc')}
          className="group w-full relative overflow-hidden bg-gradient-to-r from-[#FFF7ED] via-[#FFEDD5] to-[#FFE2BF] border border-[#FB923C]/35 rounded-2xl py-3.5 px-4 flex items-center justify-between gap-3 shadow-[0_6px_18px_rgba(249,115,22,0.1)] hover:-translate-y-0.5 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={`${import.meta.env.BASE_URL}assets/scooty.png`}
              alt="Vehicle & KYC"
              className="w-16 h-12 object-contain drop-shadow-[0_5px_8px_rgba(17,19,24,0.16)] shrink-0 select-none"
            />
            <div className="text-left min-w-0">
              <div className="font-display text-[17px] font-extrabold text-[#111318] leading-tight">
                KYC &amp; Vehicle Setup
              </div>
              <div className="text-[12px] font-medium text-gray-700 mt-0.5">
                Status: {profile?.kycStatus || 'PENDING'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PickDropPinsIcon />
            <span className="w-8 h-8 rounded-full bg-white/90 text-[#111318] flex items-center justify-center shadow-2xs">
              <ArrowRight size={16} weight="bold" />
            </span>
          </div>
        </button>
      </div>

      <RiderBottomNav active="Home" onNavigate={onNavigate} />
    </div>
  );
};
