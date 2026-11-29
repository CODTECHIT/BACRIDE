import React, { useState } from 'react';
import {
  ArrowLeft,
  Bank,
  Camera,
  CaretRight,
  Check,
  CheckCircle,
  FileText,
  Gear,
  Headset,
  IdentificationCard,
  PencilSimple,
  ShieldCheck,
  SignOut,
  User,
  X,
} from '@phosphor-icons/react';
import { BacrideSoloScooterMark } from '../components/BacrideIcons';
import { RiderBottomNav } from '../components/BottomNav';
import type { RiderRouteName } from '../navigation/types';

export const KycScreen: React.FC<{ onNavigate: (route: RiderRouteName) => void }> = ({ onNavigate }) => {
  const [docsOpen, setDocsOpen] = useState(false);

  const menuItems: {
    label: string;
    icon: React.ReactNode;
    badge?: string;
    onClick: () => void;
  }[] = [
    {
      label: 'Personal Details',
      icon: <User size={21} weight="regular" className="text-[#111318]" />,
      onClick: () => setDocsOpen(true),
    },
    {
      label: 'Vehicle Details',
      icon: <BacrideSoloScooterMark className="w-6 h-5" />,
      onClick: () => setDocsOpen(true),
    },
    {
      label: 'Documents',
      icon: <FileText size={21} weight="regular" className="text-[#111318]" />,
      badge: 'Verified',
      onClick: () => setDocsOpen(true),
    },
    {
      label: 'Payout & Bank',
      icon: <Bank size={21} weight="regular" className="text-[#111318]" />,
      onClick: () => onNavigate('Earnings'),
    },
    {
      label: 'Settings',
      icon: <Gear size={21} weight="regular" className="text-[#111318]" />,
      onClick: () => setDocsOpen(true),
    },
    {
      label: 'Support / Help',
      icon: <Headset size={21} weight="regular" className="text-[#111318]" />,
      onClick: () => onNavigate('Support'),
    },
  ];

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
          Profile
        </h1>
      </div>

      {/* Main White Rounded Sheet */}
      <div className="flex-1 min-h-0 bg-white rounded-t-[28px] px-5 pt-5 pb-5 overflow-y-auto thin-scroll flex flex-col justify-between">
        <div>
          {/* Rider Avatar & Verified Badge */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="relative shrink-0">
                <img
                  src={`${import.meta.env.BASE_URL}assets/avatar-arif.png`}
                  alt="Raju Kumar"
                  className="w-20 h-20 rounded-full object-cover bg-gray-100 border border-gray-200"
                />
                <button
                  type="button"
                  onClick={() => setDocsOpen(true)}
                  className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#16191F] border-2 border-white text-white flex items-center justify-center shadow-xs cursor-pointer"
                  aria-label="Update profile photo"
                >
                  <Camera size={13} weight="fill" />
                </button>
              </div>

              <div className="min-w-0">
                <h2 className="font-display text-[20px] font-extrabold text-[#111318] leading-tight truncate">
                  Raju Kumar
                </h2>
                <p className="text-[13px] font-medium text-gray-500 mt-0.5">
                  Rider ID: BR10234
                </p>
                <span className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] text-[12px] font-bold">
                  <CheckCircle size={15} weight="fill" className="text-[#16A34A]" />
                  <span>Verified Rider</span>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setDocsOpen(true)}
              className="w-9 h-9 rounded-full bg-white border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.06)] hover:bg-gray-50 flex items-center justify-center text-[#111318] shrink-0 cursor-pointer transition-colors"
              aria-label="Edit profile"
            >
              <PencilSimple size={17} weight="bold" />
            </button>
          </div>

          {/* Menu List */}
          <div className="mt-5 divide-y divide-gray-100">
            {menuItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-gray-50/80 rounded-xl px-1 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="w-6 flex items-center justify-center shrink-0">
                    {item.icon}
                  </span>
                  <span className="text-[15px] font-semibold text-[#111318] truncate">
                    {item.label}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {item.badge && (
                    <span className="px-3 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[12px] font-bold">
                      {item.badge}
                    </span>
                  )}
                  <CaretRight size={17} weight="bold" className="text-[#111318]" />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Logout Pill */}
        <button
          type="button"
          onClick={() => onNavigate('Splash')}
          className="w-full h-14 mt-5 rounded-full bg-[#FDECEC] hover:bg-[#FADADA] active:scale-[0.99] text-[#B91C1C] font-bold text-[17px] flex items-center justify-center gap-2.5 transition-all cursor-pointer shrink-0"
        >
          <SignOut size={21} weight="bold" />
          <span>Logout</span>
        </button>
      </div>

      {/* Bottom Navigation */}
      <RiderBottomNav active="Profile" onNavigate={onNavigate} />

      {/* KYC Documents & Vehicle Sheet */}
      {docsOpen && (
        <div className="absolute inset-0 z-30 bg-black/45 flex items-end">
          <div className="w-full bg-white rounded-t-3xl p-5 space-y-3.5 shadow-2xl max-h-[82vh] overflow-y-auto thin-scroll">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[#111318]">
                Verified Documents &amp; Vehicle
              </h3>
              <button
                type="button"
                onClick={() => setDocsOpen(false)}
                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
                aria-label="Close"
              >
                <X size={18} weight="bold" />
              </button>
            </div>

            <div className="bg-gray-50 rounded-2xl border border-gray-100 divide-y divide-gray-200/70">
              {[
                { title: 'Driving Licence', sub: 'DL (Front & Back)', icon: IdentificationCard },
                { title: 'Aadhaar Card', sub: 'UID (Front & Back)', icon: IdentificationCard },
                { title: 'Registration Certificate (RC)', sub: 'TS09 AB 5836', icon: FileText },
                { title: 'Vehicle Insurance', sub: 'Valid Insurance Copy', icon: ShieldCheck },
              ].map((doc) => {
                const Icon = doc.icon;
                return (
                  <div key={doc.title} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon size={18} weight="duotone" className="text-gray-600 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#111318] truncate">{doc.title}</div>
                        <div className="text-[11px] text-gray-500">{doc.sub}</div>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold inline-flex items-center gap-1 shrink-0">
                      <Check size={11} weight="bold" /> Verified
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <img
                src={`${import.meta.env.BASE_URL}assets/veh-side.png`}
                alt="Vehicle side view"
                className="w-full h-14 object-cover rounded-xl border border-gray-200"
              />
              <img
                src={`${import.meta.env.BASE_URL}assets/veh-front.png`}
                alt="Vehicle front view"
                className="w-full h-14 object-cover rounded-xl border border-gray-200"
              />
              <div className="bg-[#16191F] rounded-xl flex items-center justify-center p-1.5">
                <span className="bg-white text-[#111318] font-extrabold text-[10px] px-2 py-0.5 rounded border border-gray-300">
                  TS09 AB 5836
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
