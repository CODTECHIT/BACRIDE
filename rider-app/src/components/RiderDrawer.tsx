import React, { useState } from 'react';
import {
  Broadcast,
  Clock,
  Headset,
  House,
  IdentificationCard,
  Motorcycle,
  SignOut,
  Star,
  Translate,
  Wallet,
  X,
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { getLanguageOption } from '../i18n/languages';
import type { RiderRouteName } from '../navigation/types';
import { BacrideSoloScooterMark } from './BacrideIcons';
import { LanguageSelectorModal } from './LanguageSelectorModal';

export const RiderDrawer: React.FC<{
  open: boolean;
  activeRoute: RiderRouteName;
  walletBalance: number;
  userName?: string;
  vehicleNumber?: string;
  rating?: number;
  kycStatus?: string;
  onClose: () => void;
  onNavigate: (route: RiderRouteName) => void;
  onLogout?: () => void;
}> = ({
  open,
  activeRoute,
  walletBalance,
  userName = 'Partner',
  vehicleNumber = 'Vehicle Pending',
  rating = 5.0,
  kycStatus = 'PENDING',
  onClose,
  onNavigate,
  onLogout,
}) => {
  const { t, i18n } = useTranslation();
  const [langOpen, setLangOpen] = useState(false);

  if (!open) return null;

  const currentLang = getLanguageOption(i18n.resolvedLanguage || i18n.language);

  const navItems: { label: string; icon: React.ElementType; target: RiderRouteName }[] = [
    { label: t('rider.partnerHome'), icon: House, target: 'Home' },
    { label: t('rider.selectTripType'), icon: Motorcycle, target: 'SelectTripType' },
    { label: t('rider.incomingRequests'), icon: Broadcast, target: 'IncomingRequest' },
    { label: t('rider.activeTrip'), icon: Motorcycle, target: 'OnTrip' },
    { label: t('rider.earningsWallet'), icon: Wallet, target: 'Earnings' },
    { label: t('rider.registrationKyc'), icon: IdentificationCard, target: 'Kyc' },
    { label: t('rider.tripHistory'), icon: Clock, target: 'History' },
    { label: t('rider.supportSos'), icon: Headset, target: 'Support' },
  ];

  return (
    <div className="absolute inset-0 z-40 bg-black/50 backdrop-blur-[1px] flex">
      <div className="w-[82%] max-w-[320px] bg-white h-full flex flex-col justify-between shadow-2xl overflow-hidden">
        <div>
          <div className="bg-gradient-to-br from-[#ffae2e] via-[#ffbe4d] to-[#ffd27d] px-5 pt-7 pb-6 rounded-b-[28px] shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex flex-col items-start select-none">
                <BacrideSoloScooterMark className="w-12 h-8 text-[#111318]" />
                <span className="font-display font-black text-base tracking-tight text-[#111318] leading-none mt-1">Bacride Partner</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/70 hover:bg-white flex items-center justify-center text-gray-800 cursor-pointer"
                aria-label="Close menu"
              >
                <X size={16} weight="bold" />
              </button>
            </div>

            <div className="bg-[#161920] text-white rounded-2xl p-3 flex items-center justify-between gap-2 shadow-md">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#ffae2e] text-[#111318] font-black text-base flex items-center justify-center border-2 border-white shrink-0">
                  {userName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate">{userName}</div>
                  <div className="text-[10px] text-gray-400 truncate">{vehicleNumber}</div>
                  <div className="flex items-center gap-1 text-[10px] text-amber-400 font-bold mt-0.5">
                    <Star size={10} weight="fill" />
                    <span>{rating.toFixed(1)} • {kycStatus}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('Earnings');
                }}
                className="px-2.5 py-1 rounded-full bg-[#ffae2e] text-[#111318] text-[10px] font-extrabold whitespace-nowrap shrink-0 hover:brightness-105 cursor-pointer"
              >
                ₹{walletBalance.toLocaleString('en-IN')}
              </button>
            </div>
          </div>

          <div className="p-3 space-y-0.5 overflow-y-auto max-h-[calc(100dvh-230px)] thin-scroll">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeRoute === item.target;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate(item.target);
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-xs font-bold transition cursor-pointer ${isActive
                    ? 'bg-[#FFF8DC] text-amber-700 border border-amber-200'
                    : 'text-gray-700 hover:bg-gray-50'
                    }`}
                >
                  <Icon size={18} weight={isActive ? 'fill' : 'duotone'} className={isActive ? 'text-amber-600' : 'text-gray-500'} />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setLangOpen(true)}
              className="w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-xs font-bold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <Translate size={18} weight="duotone" className="text-amber-600" />
                <span>{t('drawer.changeLanguage')}</span>
              </span>
              <span className="text-[11px] font-extrabold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                {currentLang.nativeName}
              </span>
            </button>
          </div>
        </div>

        <div className="p-3 border-t border-gray-100">
          <button
            type="button"
            onClick={() => {
              onClose();
              if (onLogout) {
                onLogout();
              } else {
                onNavigate('Login');
              }
            }}
            className="w-full px-3 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center gap-2 text-xs font-bold cursor-pointer"
          >
            <SignOut size={16} weight="bold" />
            <span>{t('common.logout')}</span>
          </button>
        </div>
      </div>

      <div className="flex-1" onClick={onClose} />
      <LanguageSelectorModal open={langOpen} onClose={() => setLangOpen(false)} />
    </div>
  );
};

