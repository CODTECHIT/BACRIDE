import React, { useState } from 'react';
import { EnvelopeSimple, Eye, EyeSlash, Lock, ShieldCheck } from '@phosphor-icons/react';
import { apiRequest, saveAuthSession, type AdminUser } from '../services/api';

export const AdminLoginScreen: React.FC<{
  onLoginSuccess: (user: AdminUser) => void;
}> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Enter admin email and password');
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest<{ accessToken: string; user: AdminUser }>(
        '/api/v1/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
        }
      );
      if (data.user.role !== 'ADMIN' && data.user.role !== 'SUBADMIN') {
        setError('Access denied: Admin or Sub-Admin account required.');
        setLoading(false);
        return;
      }
      saveAuthSession(data);
      onLoginSuccess(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#111318] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#ffae2e] text-[#111318] flex items-center justify-center shadow-md">
            <ShieldCheck size={30} weight="fill" />
          </div>
          <h1 className="font-display text-2xl font-black text-[#111318]">
            Bacride Admin Ops
          </h1>
          <p className="text-xs text-gray-500 font-medium">
            Sign in to review Rider KYC documents, Users, Live Rides, and Payouts
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="text-xs font-bold text-gray-600 block mb-1">Admin Email</span>
            <div className="flex items-center gap-2.5 px-3.5 h-11 rounded-xl border border-gray-200 focus-within:border-[#ffae2e]">
              <EnvelopeSimple size={18} className="text-gray-400 shrink-0" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@bacride.com"
                className="flex-1 text-sm font-semibold text-gray-900 focus:outline-none"
              />
            </div>
          </label>

          <label className="block">
            <span className="text-xs font-bold text-gray-600 block mb-1">Password</span>
            <div className="flex items-center gap-2.5 px-3.5 h-11 rounded-xl border border-gray-200 focus-within:border-[#ffae2e]">
              <Lock size={18} className="text-gray-400 shrink-0" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="flex-1 text-sm font-semibold text-gray-900 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="text-gray-500 hover:text-gray-800 cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeSlash size={18} weight="bold" /> : <Eye size={18} weight="bold" />}
              </button>
            </div>
          </label>

          {error && (
            <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 rounded-full bg-[#ffae2e] hover:bg-[#e89a1f] text-[#111318] font-extrabold text-sm cursor-pointer shadow-md disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In to Admin Panel'}
          </button>
        </form>
      </div>
    </div>
  );
};
