import React, { useState } from 'react';
import {
  ArrowRight,
  EnvelopeSimple,
  Eye,
  EyeSlash,
  Lock,
  ShieldCheck,
  User,
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { LanguageChip, LanguageSelectorModal } from '../components/LanguageSelectorModal';
import type { RiderRouteName } from '../navigation/types';
import { apiRequest, saveAuthSession, type RiderUser } from '../services/api';

export const LoginScreen: React.FC<{
  onNavigate: (route: RiderRouteName) => void;
  onAuthSuccess?: (user: RiderUser, isNewRegistration?: boolean) => void;
}> = ({ onNavigate, onAuthSuccess }) => {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [langOpen, setLangOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password');
      return;
    }
    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Please enter your full name');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters');
        return;
      }
      if (password !== confirmPassword) {
        setError('Password and Confirm Password do not match');
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/v1/auth/login' : '/api/v1/auth/register';
      const body =
        mode === 'login'
          ? { email: email.trim().toLowerCase(), password }
          : {
              name: name.trim(),
              email: email.trim().toLowerCase(),
              password,
              phone: phone.trim() || undefined,
              role: 'RIDER' as const,
            };

      const data = await apiRequest<{
        accessToken: string;
        refreshToken: string;
        user: RiderUser;
      }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });

      if (data.user.role !== 'RIDER' && data.user.role !== 'ADMIN') {
        setError('This account is not a Rider Partner account. Please register as a Rider.');
        setLoading(false);
        return;
      }

      saveAuthSession(data);
      if (onAuthSuccess) {
        onAuthSuccess(data.user, mode === 'register');
      } else {
        onNavigate(mode === 'register' ? 'Kyc' : 'Home');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-white relative overflow-hidden">
      <div className="absolute top-5 right-5 z-20">
        <LanguageChip onClick={() => setLangOpen(true)} />
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex-1 overflow-y-auto thin-scroll flex flex-col items-center px-6 pt-9 pb-6">
        <div className="w-28 h-28 rounded-full overflow-hidden shadow-[0_8px_24px_rgba(255,192,0,0.22)] shrink-0">
          <img
            src={`${import.meta.env.BASE_URL}assets/bacride-rider-logo.jpeg`}
            alt="Bacride Riders App"
            className="w-full h-full object-cover select-none"
          />
        </div>

        <div className="mt-4 text-center">
          <h1 className="font-display text-[23px] font-extrabold text-[#111318] tracking-tight leading-tight">
            {mode === 'login' ? t('rider.loginTitle') : 'Partner Registration'}
          </h1>
          <p className="mt-1 text-[12px] text-gray-500 font-medium">
            {mode === 'login'
              ? 'Sign in with your partner email & password'
              : 'Create your account to start 4-step partner onboarding'}
          </p>
        </div>

        <div className="w-full grid grid-cols-2 bg-gray-100 rounded-full p-1 mt-4">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2 rounded-full text-xs font-extrabold cursor-pointer transition-all ${
              mode === 'login' ? 'bg-[#111318] text-white shadow-xs' : 'text-gray-600'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`py-2 rounded-full text-xs font-extrabold cursor-pointer transition-all ${
              mode === 'register' ? 'bg-[#111318] text-white shadow-xs' : 'text-gray-600'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="w-full mt-4 space-y-2.5">
          {mode === 'register' && (
            <>
              <label className="flex items-center gap-2.5 w-full h-11 px-3.5 rounded-2xl border border-gray-200 bg-white focus-within:border-[#ffae2e]">
                <User size={17} weight="duotone" className="text-gray-500 shrink-0" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name (Rider Name)"
                  className="flex-1 min-w-0 text-xs font-semibold text-[#111318] focus:outline-none"
                />
              </label>

              <label className="flex items-center gap-2.5 w-full h-11 px-3.5 rounded-2xl border border-gray-200 bg-white focus-within:border-[#ffae2e]">
                <span className="text-xs font-bold text-gray-500 shrink-0">+91</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Mobile Number (optional)"
                  className="flex-1 min-w-0 text-xs font-semibold text-[#111318] focus:outline-none"
                />
              </label>
            </>
          )}

          <label className="flex items-center gap-2.5 w-full h-11 px-3.5 rounded-2xl border border-gray-200 bg-white focus-within:border-[#ffae2e]">
            <EnvelopeSimple size={17} weight="duotone" className="text-gray-500 shrink-0" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Partner Email"
              className="flex-1 min-w-0 text-xs font-semibold text-[#111318] focus:outline-none"
            />
          </label>

          <div className="flex items-center gap-2.5 w-full h-11 px-3.5 rounded-2xl border border-gray-200 bg-white focus-within:border-[#ffae2e]">
            <Lock size={17} weight="duotone" className="text-gray-500 shrink-0" />
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 6 chars)"
              className="flex-1 min-w-0 text-xs font-semibold text-[#111318] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="p-1 text-gray-500 hover:text-gray-800 cursor-pointer shrink-0"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeSlash size={17} weight="bold" /> : <Eye size={17} weight="bold" />}
            </button>
          </div>

          {mode === 'register' && (
            <>
              <div className="flex items-center gap-2.5 w-full h-11 px-3.5 rounded-2xl border border-gray-200 bg-white focus-within:border-[#ffae2e]">
                <Lock size={17} weight="duotone" className="text-gray-500 shrink-0" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm Password"
                  className="flex-1 min-w-0 text-xs font-semibold text-[#111318] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((s) => !s)}
                  className="p-1 text-gray-500 hover:text-gray-800 cursor-pointer shrink-0"
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? <EyeSlash size={17} weight="bold" /> : <Eye size={17} weight="bold" />}
                </button>
              </div>

              <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200/80 text-[10px] font-semibold text-amber-900">
                Email OTP verification will activate once SMTP is connected. You can create your account directly with your password now.
              </div>
            </>
          )}

          {error && (
            <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 rounded-full bg-[#ffae2e] hover:bg-[#e89a1f] active:scale-[0.99] text-[#111318] font-bold text-sm flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(255,174,46,0.35)] transition-all cursor-pointer disabled:opacity-60"
          >
            {mode === 'login' ? <ShieldCheck size={18} weight="bold" /> : <ArrowRight size={18} weight="bold" />}
            <span>{loading ? 'Please wait...' : mode === 'login' ? 'Sign In as Partner' : 'Create Account & Start Onboarding'}</span>
          </button>
        </form>
      </div>

      {/* Bottom decorative golden wave */}
      <div className="pointer-events-none select-none relative h-12 w-full shrink-0" aria-hidden="true">
        <svg viewBox="0 0 430 96" preserveAspectRatio="none" className="w-full h-full block">
          <path d="M0,78 C120,76 260,52 430,12 L430,96 L0,96 Z" fill="#ffae2e" />
        </svg>
      </div>
      <LanguageSelectorModal open={langOpen} onClose={() => setLangOpen(false)} />
    </div>
  );
};
