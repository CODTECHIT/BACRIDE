import React, { useEffect } from 'react';
import { BacrideSoloScooterMark } from '../components/BacrideIcons';
import type { RiderRouteName } from '../navigation/types';

export const SplashScreen: React.FC<{ onNavigate: (route: RiderRouteName) => void }> = ({ onNavigate }) => {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onNavigate('Login');
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [onNavigate]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Bacride Riders App splash screen, tap to continue"
      onClick={() => onNavigate('Login')}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onNavigate('Login');
        }
      }}
      className="flex-1 min-h-0 flex flex-col items-center relative overflow-hidden cursor-pointer select-none bg-[#FFCB05]"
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
            'linear-gradient(to bottom, #FFC400 0%, #FFD41D 36%, rgba(255, 224, 92, 0.72) 68%, rgba(255, 245, 204, 0) 100%)',
        }}
      />

      {/* Top branding: circular badge + title + tagline */}
      <div className="relative z-10 pt-9 px-6 flex flex-col items-center text-center">
        <div
          className="w-[148px] h-[148px] rounded-full border-[4px] border-white flex flex-col items-center justify-center shadow-[0_10px_28px_rgba(17,19,24,0.14)]"
          style={{
            background: 'radial-gradient(circle at 35% 30%, #FFE135 0%, #FFD000 70%, #FFC000 100%)',
          }}
        >
          <BacrideSoloScooterMark className="w-[74px] h-[52px] -mt-1" />
          <span className="font-display text-[23px] font-extrabold text-[#111318] leading-none tracking-tight mt-0.5">
            Bacride
          </span>
          <span className="text-[12px] font-bold text-[#111318] leading-tight mt-0.5">
            Riders App
          </span>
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
