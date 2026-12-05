import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, DeviceMobile, EnvelopeSimple, Lock, User } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { BacrideLogoLockup } from '../components/BacrideIcons';
import { LanguageChip, LanguageSelectorModal } from '../components/LanguageSelectorModal';
import type { CustomerRouteName } from '../navigation/types';
import { apiRequest, saveAuthSession, type CustomerUser } from '../services/api';

export const LoginScreen: React.FC<{
  onNavigate: (route: CustomerRouteName) => void;
  onAuthSuccess: (user: CustomerUser, isNewUser: boolean) => void;
}> = ({ onNavigate, onAuthSuccess }) => {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [langOpen, setLangOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'register') {
        const res = await apiRequest<{
          isNewUser: boolean;
          user: CustomerUser;
          accessToken: string;
          refreshToken: string;
        }>('/api/v1/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            password,
            phone: phone.trim() || undefined,
            role: 'CUSTOMER',
          }),
        });
        saveAuthSession(res);
        onAuthSuccess(res.user, true);
      } else {
        const res = await apiRequest<{
          isNewUser: boolean;
          user: CustomerUser;
          accessToken: string;
          refreshToken: string;
        }>('/api/v1/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        });
        saveAuthSession(res);
        onAuthSuccess(res.user, res.isNewUser);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-white relative overflow-y-auto thin-scroll">
      <div className="bg-gradient-to-b from-[#ffae2e] to-[#fff8eb] px-5 pt-8 pb-7 rounded-b-[36px] shrink-0 shadow-md">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('Splash')}
            className="p-2.5 rounded-full bg-white/80 hover:bg-white text-gray-900 cursor-pointer shadow-xs"
            aria-label={t('common.back')}
          >
            <ArrowLeft size={22} weight="bold" />
          </button>
          <LanguageChip onClick={() => setLangOpen(true)} />
        </div>
        <div className="mt-3 flex flex-col items-center text-center">
          <BacrideLogoLockup size="md" />
          <h1 className="mt-3 text-lg font-extrabold text-gray-900">
            {mode === 'login' ? 'Sign in to Bacride' : 'Create your Bacride Account'}
          </h1>
          <p className="text-xs text-gray-700 mt-1">
            {mode === 'login'
              ? 'Enter your email and password to continue'
              : 'Sign up in seconds — get 50% OFF your first ride!'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 p-5 flex flex-col justify-between gap-4">
        <div className="space-y-3.5">
          {/* Mode Toggle */}
          <div className="grid grid-cols-2 bg-gray-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                mode === 'login' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                mode === 'register' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-semibold px-3 py-2.5 rounded-xl">
              {error}
            </div>
          )}

          {mode === 'register' && (
            <label className="block space-y-1">
              <span className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                <User size={15} weight="duotone" className="text-amber-600" />
                <span>Full Name</span>
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="w-full px-3.5 py-2.5 text-sm font-semibold text-gray-900 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:border-amber-500"
              />
            </label>
          )}

          <label className="block space-y-1">
            <span className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
              <EnvelopeSimple size={15} weight="duotone" className="text-amber-600" />
              <span>Email Address</span>
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm font-semibold text-gray-900 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:border-amber-500"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
              <Lock size={15} weight="duotone" className="text-amber-600" />
              <span>Password</span>
            </span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
              className="w-full px-3.5 py-2.5 text-sm font-semibold text-gray-900 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:border-amber-500"
            />
          </label>

          {mode === 'register' && (
            <label className="block space-y-1">
              <span className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                <DeviceMobile size={15} weight="duotone" className="text-amber-600" />
                <span>Mobile Number (Optional)</span>
              </span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+919848012345"
                className="w-full px-3.5 py-2.5 text-sm font-semibold text-gray-900 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:border-amber-500"
              />
            </label>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-full btn-glass-primary font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 mt-2"
          >
            <span>
              {loading
                ? mode === 'register'
                  ? 'Creating Account...'
                  : 'Signing In...'
                : mode === 'register'
                ? 'Create Account & Start'
                : 'Sign In'}
            </span>
            <ArrowRight size={16} weight="bold" />
          </button>
        </div>

        <p className="text-[11px] text-center text-gray-400 leading-relaxed pb-2">
          {t('login.termsNotice')}
        </p>
      </form>

      <LanguageSelectorModal open={langOpen} onClose={() => setLangOpen(false)} />
    </div>
  );
};
