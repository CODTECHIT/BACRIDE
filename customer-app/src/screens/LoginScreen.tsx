import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, DeviceMobile, ShieldCheck } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { BacrideLogoLockup } from '../components/BacrideIcons';
import { LanguageChip, LanguageSelectorModal } from '../components/LanguageSelectorModal';
import type { CustomerRouteName } from '../navigation/types';

export const LoginScreen: React.FC<{ onNavigate: (route: CustomerRouteName) => void }> = ({ onNavigate }) => {
  const { t } = useTranslation();
  const [phone, setPhone] = useState('98480 12345');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [otp, setOtp] = useState(['4', '7', '2', '9']);
  const [langOpen, setLangOpen] = useState(false);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-white relative">
      <div className="bg-gradient-to-b from-[#ffae2e] to-[#fff8eb] px-5 pt-8 pb-9 rounded-b-[36px] shrink-0 shadow-md">
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => (step === 'otp' ? setStep('phone') : onNavigate('Splash'))} className="p-2.5 rounded-full bg-white/80 hover:bg-white text-gray-900 cursor-pointer shadow-xs" aria-label={t('common.back')}>
            <ArrowLeft size={22} weight="bold" />
          </button>
          <LanguageChip onClick={() => setLangOpen(true)} />
        </div>
        <div className="mt-4 flex flex-col items-center text-center">
          <BacrideLogoLockup size="md" />
          <h1 className="mt-3 text-lg font-extrabold text-gray-900">
            {step === 'phone' ? t('login.signInTitle') : t('login.verifyOtpTitle')}
          </h1>
          <p className="text-xs text-gray-700 mt-1">
            {step === 'phone' ? t('login.signInSubtitle') : t('login.otpSent', { phone })}
          </p>
        </div>
      </div>

      <div className="flex-1 p-6 flex flex-col justify-between">
        {step === 'phone' ? (
          <div className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                <DeviceMobile size={15} weight="duotone" className="text-amber-600" />
                <span>{t('login.mobileNumber')}</span>
              </span>
              <div className="flex items-center border border-gray-300 rounded-xl overflow-hidden focus-within:border-amber-500 bg-gray-50">
                <span className="px-3.5 py-3 text-sm font-bold text-gray-700 bg-gray-100 border-r border-gray-200">+91</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="flex-1 px-3.5 py-3 text-sm font-bold text-gray-900 bg-transparent focus:outline-none"
                  placeholder="98480 12345"
                />
              </div>
            </label>

            <button
              type="button"
              onClick={() => setStep('otp')}
              className="w-full py-3.5 rounded-full btn-glass-primary font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{t('login.sendOtp')}</span>
              <ArrowRight size={16} weight="bold" />
            </button>

            <div className="relative py-2 flex items-center">
              <div className="flex-1 border-t border-gray-200" />
              <span className="px-3 text-[11px] text-gray-400 font-medium">{t('login.orContinueWith')}</span>
              <div className="flex-1 border-t border-gray-200" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => onNavigate('Home')} className="py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-800 hover:bg-gray-50 cursor-pointer">
                {t('login.google')}
              </button>
              <button type="button" onClick={() => onNavigate('Home')} className="py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-800 hover:bg-gray-50 cursor-pointer">
                {t('login.appleId')}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-4 gap-3 max-w-[260px] mx-auto">
              {otp.map((digit, idx) => (
                <input
                  key={idx}
                  type="text"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => {
                    const next = [...otp];
                    next[idx] = e.target.value;
                    setOtp(next);
                  }}
                  className="h-14 rounded-xl border-2 border-gray-200 focus:border-amber-400 text-center text-xl font-extrabold text-gray-900 bg-gray-50 focus:outline-none"
                  aria-label={`OTP digit ${idx + 1}`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('Home')}
              className="w-full py-3.5 rounded-full btn-glass-primary font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck size={17} weight="bold" />
              <span>{t('login.verifyContinue')}</span>
            </button>

            <p className="text-center text-xs text-gray-500">
              {t('login.didntReceive')}{' '}
              <button type="button" className="text-amber-600 font-bold hover:underline cursor-pointer">
                {t('login.resendOtp')}
              </button>
            </p>
          </div>
        )}

        <p className="text-[11px] text-center text-gray-400 leading-relaxed">
          {t('login.termsNotice')}
        </p>
      </div>

      <LanguageSelectorModal open={langOpen} onClose={() => setLangOpen(false)} />
    </div>
  );
};
