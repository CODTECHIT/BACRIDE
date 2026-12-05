import React, { useEffect } from 'react';
import type { RiderRouteName } from '../navigation/types';
import { getStoredToken } from '../services/api';

export const SplashScreen: React.FC<{ onNavigate: (route: RiderRouteName) => void }> = ({ onNavigate }) => {
  useEffect(() => {
    const next: RiderRouteName = getStoredToken() ? 'Home' : 'Login';
    const timer = window.setTimeout(() => {
      onNavigate(next);
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [onNavigate]);

  const handleContinue = () => {
    onNavigate(getStoredToken() ? 'Home' : 'Login');
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Bacride Riders App splash screen, tap to continue"
      onClick={handleContinue}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleContinue();
        }
      }}
      className="flex-1 min-h-0 flex flex-col items-center relative overflow-hidden cursor-pointer select-none bg-[#ffae2e]"
    >
      {/* Bottom hero illustration */}
      <img
        src={`${import.meta.env.BASE_URL}assets/splash-rider-hero.jpg`}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-bottom pointer-events-none"
      />

      {/* Seamless golden-yellow top gradient blending into the illustration sky */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[56%] pointer-events-none"
        style={{
          background:
            'linear-gradient(to bottom, #e89a1f 0%, #ffbe4d 36%, rgba(255, 224, 92, 0.72) 68%, rgba(255, 245, 204, 0) 100%)',
        }}
      />

      {/* Top branding: circular rider logo + title + tagline */}
      <div className="relative z-10 pt-9 px-6 flex flex-col items-center text-center">
        <div className="w-[152px] h-[152px] rounded-full border-[4px] border-white overflow-hidden shadow-[0_10px_28px_rgba(17,19,24,0.14)] shrink-0">
          <img
            src={`${import.meta.env.BASE_URL}assets/bacride-rider-logo.jpeg`}
            alt="Bacride Riders App"
            className="w-full h-full object-cover select-none"
          />
        </div>

        <h1 className="font-display mt-5 text-[34px] font-extrabold text-[#181611] leading-[1.08] tracking-tight">
          Bacride
          <br />
          Riders App
        </h1>

        <p className="mt-2.5 text-[15px] font-semibold text-[#2B261C] tracking-wide">
          Ride &bull; Parcel &bull; Pick &amp; Drop
        </p>
      </div>
    </div>
  );
};
