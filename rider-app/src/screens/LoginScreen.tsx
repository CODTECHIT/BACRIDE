import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CaretDown, ShieldCheck } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { LanguageChip, LanguageSelectorModal } from '../components/LanguageSelectorModal';
import type { RiderRouteName } from '../navigation/types';

const IndiaFlagIcon: React.FC = () => (
  <svg viewBox="0 0 24 16" className="w-6 h-4 rounded-[2px] shrink-0 shadow-[0_0_0_1px_rgba(0,0,0,0.08)]" aria-hidden="true">
    <rect width="24" height="5.33" fill="#FF9933" />
    <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
    <rect y="10.67" width="24" height="5.33" fill="#138808" />
    <circle cx="12" cy="8" r="1.9" fill="none" stroke="#000080" strokeWidth="0.8" />
    <circle cx="12" cy="8" r="0.45" fill="#000080" />
  </svg>
);

const GoogleLogoIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.62H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4.01-3.1Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4.01 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"
    />
  </svg>
);

export const LoginScreen: React.FC<{ onNavigate: (route: RiderRouteName) => void }> = ({ onNavigate }) => {
  const { t } = useTranslation();
  const [phone, setPhone] = useState('97034 56789');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [otp, setOtp] = useState(['1', '8', '6', '4']);
  const [langOpen, setLangOpen] = useState(false);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-white relative overflow-hidden">
      <div className="absolute top-5 right-5 z-20">
        <LanguageChip onClick={() => setLangOpen(true)} />
      </div>
      {/* Subtle top-left back button only during OTP step */}
      {step === 'otp' && (
        <button
          type="button"
          onClick={() => setStep('phone')}
          className="absolute top-5 left-5 z-20 p-2.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-900 cursor-pointer transition-colors"
          aria-label={t('common.back')}
        >
          <ArrowLeft size={20} weight="bold" />
        </button>
      )}

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex flex-col items-center px-6 pt-12 pb-6">
        {/* Official circular logo from public/assets */}
        <div className="w-40 h-40 rounded-full overflow-hidden shadow-[0_8px_24px_rgba(255,192,0,0.22)] shrink-0">
          <img
            src={`${import.meta.env.BASE_URL}assets/bacride-rider-logo.jpeg`}
            alt="Bacride Riders App"
            className="w-full h-full object-cover select-none"
          />
        </div>

        {/* Heading & Subtitle */}
        <div className="mt-6 text-center">
          <h1 className="font-display text-[26px] font-extrabold text-[#111318] tracking-tight leading-tight">
            {step === 'phone' ? t('rider.loginTitle') : t('rider.verifyOtpTitle')}
          </h1>
          <p className="mt-1.5 text-[15px] text-gray-500 font-medium">
            {step === 'phone' ? t('rider.loginSubtitle') : t('login.otpSent', { phone })}
          </p>
        </div>

        {/* Form */}
        {step === 'phone' ? (
          <div className="w-full mt-8 space-y-4">
            {/* Phone pill input */}
            <label className="flex items-center w-full h-14 px-4 rounded-2xl border border-gray-200 bg-white shadow-[0_2px_10px_rgba(17,19,24,0.04)] focus-within:border-[#ffae2e] focus-within:ring-2 focus-within:ring-[#ffae2e]/25 transition-all">
              <div className="flex items-center gap-1.5 pr-2.5 shrink-0">
                <IndiaFlagIcon />
                <CaretDown size={14} weight="bold" className="text-gray-700" />
              </div>
              <span className="text-[16px] font-semibold text-[#111318] mr-1.5 select-none">+91</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="97034 56789"
                aria-label={t('login.mobileNumber')}
                className="flex-1 min-w-0 text-[16px] font-semibold text-[#111318] placeholder:text-gray-400 bg-transparent focus:outline-none"
              />
            </label>

            {/* Send OTP primary CTA */}
            <button
              type="button"
              onClick={() => setStep('otp')}
              className="w-full h-14 rounded-full bg-[#ffae2e] hover:bg-[#e89a1f] active:scale-[0.99] text-[#111318] font-bold text-[16px] flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(255,174,46,0.35)] transition-all cursor-pointer"
            >
              <span>{t('login.sendOtp')}</span>
              <ArrowRight size={19} weight="bold" />
            </button>

            {/* Or divider */}
            <div className="flex items-center gap-3 py-1">
              <span className="flex-1 h-px bg-gray-200" />
              <span className="text-sm font-medium text-gray-500">{t('rider.or')}</span>
              <span className="flex-1 h-px bg-gray-200" />
            </div>

            {/* Continue with Google */}
            <button
              type="button"
              onClick={() => onNavigate('Home')}
              className="w-full h-14 rounded-full border border-gray-200 bg-white hover:bg-gray-50 active:scale-[0.99] text-[#111318] font-semibold text-[15px] flex items-center justify-center gap-3 shadow-[0_2px_10px_rgba(17,19,24,0.04)] transition-all cursor-pointer"
            >
              <GoogleLogoIcon />
              <span>{t('rider.continueWithGoogle')}</span>
            </button>
          </div>
        ) : (
          <div className="w-full mt-8 space-y-4">
            <div className="grid grid-cols-4 gap-3 max-w-[268px] mx-auto">
              {otp.map((digit, idx) => (
                <input
                  key={idx}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => {
                    const next = [...otp];
                    next[idx] = e.target.value;
                    setOtp(next);
                  }}
                  className="h-14 rounded-2xl border-2 border-gray-200 focus:border-[#ffae2e] text-center text-xl font-extrabold text-[#111318] bg-gray-50/70 focus:bg-white focus:outline-none transition-colors"
                  aria-label={`OTP digit ${idx + 1}`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('Home')}
              className="w-full h-14 rounded-full bg-[#ffae2e] hover:bg-[#e89a1f] active:scale-[0.99] text-[#111318] font-bold text-[16px] flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(255,174,46,0.35)] transition-all cursor-pointer"
            >
              <ShieldCheck size={19} weight="bold" />
              <span>{t('login.verifyContinue')}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('Kyc')}
              className="w-full h-12 rounded-full border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer transition-colors"
            >
              {t('rider.completeKyc')}
            </button>
          </div>
        )}
      </div>

      {/* Bottom decorative subtle city skyline + golden-yellow wave */}
      <div className="pointer-events-none select-none relative h-24 w-full shrink-0" aria-hidden="true">
        <svg viewBox="0 0 430 96" preserveAspectRatio="none" className="w-full h-full block">
          {/* Faint city skyline */}
          <g fill="#E5E7EB" opacity="0.65">
            <rect x="26" y="48" width="22" height="48" rx="1" />
            <rect x="56" y="34" width="26" height="62" rx="1" />
            <rect x="64" y="26" width="10" height="8" rx="1" />
            <rect x="92" y="54" width="20" height="42" rx="1" />
            <rect x="120" y="40" width="24" height="56" rx="1" />
            <rect x="158" y="28" width="28" height="68" rx="1" />
            <rect x="196" y="46" width="22" height="50" rx="1" />
            <rect x="228" y="18" width="30" height="78" rx="1" />
            <rect x="239" y="10" width="8" height="8" rx="1" />
            <rect x="268" y="38" width="24" height="58" rx="1" />
            <rect x="304" y="48" width="22" height="48" rx="1" />
            <rect x="336" y="32" width="28" height="64" rx="1" />
            <rect x="374" y="44" width="24" height="52" rx="1" />
          </g>
          {/* Sweeping golden-yellow wave */}
          <path
            d="M0,78 C120,76 260,52 430,12 L430,96 L0,96 Z"
            fill="#ffae2e"
          />
        </svg>
      </div>
      <LanguageSelectorModal open={langOpen} onClose={() => setLangOpen(false)} />
    </div>
  );
};
