import React from 'react';
import { ChartBar, ClipboardText, House, User, Wallet } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { RiderRouteName } from '../navigation/types';

export type RiderBottomTab = 'Home' | 'Trips' | 'Earnings' | 'Wallet' | 'Profile';

export const RiderBottomNav: React.FC<{
  active: RiderBottomTab;
  onNavigate: (route: RiderRouteName) => void;
}> = ({ active, onNavigate }) => {
  const { t } = useTranslation();
  const tabs: { id: RiderBottomTab; label: string; icon: typeof House; target: RiderRouteName }[] = [
    { id: 'Home', label: t('rider.home'), icon: House, target: 'Home' },
    { id: 'Trips', label: t('rider.trips'), icon: ClipboardText, target: 'History' },
    { id: 'Earnings', label: t('rider.earnings'), icon: ChartBar, target: 'Earnings' },
    { id: 'Wallet', label: t('rider.wallet'), icon: Wallet, target: 'Wallet' },
    { id: 'Profile', label: t('rider.profile'), icon: User, target: 'Kyc' },
  ];

  return (
    <nav
      className="shrink-0 bg-[#16191F] px-3 py-2 flex items-center justify-between gap-1 relative z-20"
      aria-label="Partner Bottom Navigation"
    >
      {tabs.map((tab) => {
        const isActive = active === tab.id;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onNavigate(tab.target)}
            className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded-2xl transition-all duration-150 cursor-pointer select-none focus:outline-none ${
              isActive
                ? 'bg-[#ffae2e] text-[#111318] shadow-sm'
                : 'text-gray-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Icon
              size={21}
              weight={isActive ? 'fill' : 'regular'}
              className={isActive ? 'text-[#111318]' : 'text-gray-300'}
            />
            <span className={`text-[11px] leading-tight ${isActive ? 'font-bold text-[#111318]' : 'font-medium text-gray-300'}`}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
