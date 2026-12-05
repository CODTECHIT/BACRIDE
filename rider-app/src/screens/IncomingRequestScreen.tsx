import React, { useEffect, useState } from 'react';
import { ArrowClockwise, ArrowLeft, Check, Clock, MapPin, Path, X } from '@phosphor-icons/react';
import { BacrideSoloScooterMark } from '../components/BacrideIcons';
import type { RiderRouteName } from '../navigation/types';
import { apiRequest } from '../services/api';
import type { ActiveRiderTrip, TripOfferData } from '../types/rider';

interface NearbyRideRaw {
  id: string;
  bookingCode: string;
  vehicleType: string;
  pickupAddress: string;
  pickupLat: number;
  pickupLng: number;
  dropAddress: string;
  dropLat: number;
  dropLng: number;
  distanceKm: number;
  estimatedFare: number | string;
}

export const IncomingRequestScreen: React.FC<{
  onNavigate: (route: RiderRouteName) => void;
  offers: TripOfferData[];
  riderCoords: { lat: number; lng: number } | null;
  onSyncOffers: (offers: TripOfferData[]) => void;
  onDeclineOffer: (rideId: string) => void;
  onTripAccepted: (trip: ActiveRiderTrip) => void;
}> = ({
  onNavigate,
  offers,
  riderCoords,
  onSyncOffers,
  onDeclineOffer,
  onTripAccepted,
}) => {
  const totalSeconds = 28;
  const [countdown, setCountdown] = useState(totalSeconds);
  const [loading, setLoading] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState('');

  const fetchNearby = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ rides: NearbyRideRaw[] }>('/api/v1/rider/requests/nearby');
      const mapped: TripOfferData[] = (res.rides || []).map((r) => ({
        rideId: r.id,
        bookingCode: r.bookingCode,
        vehicleType: r.vehicleType,
        pickupAddress: r.pickupAddress,
        pickupLat: r.pickupLat,
        pickupLng: r.pickupLng,
        dropAddress: r.dropAddress,
        dropLat: r.dropLat,
        dropLng: r.dropLng,
        distanceKm: r.distanceKm,
        estimatedFare: Number(r.estimatedFare),
      }));
      onSyncOffers(mapped);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch nearby requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (offers.length === 0) {
      void fetchNearby();
    }
  }, []);

  useEffect(() => {
    if (offers.length === 0) return;
    setCountdown(totalSeconds);
    const t = window.setInterval(() => {
      setCountdown((c) => (c <= 1 ? totalSeconds : c - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [offers[0]?.rideId]);

  const currentOffer = offers[0] || null;
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const progressOffset = circumference * (1 - countdown / totalSeconds);

  const handleAccept = async () => {
    if (!currentOffer) return;
    setAccepting(true);
    setError('');
    try {
      const trip = await apiRequest<ActiveRiderTrip>(
        `/api/v1/rider/trips/${currentOffer.rideId}/accept`,
        {
          method: 'POST',
          body: JSON.stringify({
            lat: riderCoords?.lat ?? currentOffer.pickupLat,
            lng: riderCoords?.lng ?? currentOffer.pickupLng,
          }),
        }
      );
      onTripAccepted(trip);
      onNavigate('OnTrip');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not accept ride');
      onDeclineOffer(currentOffer.rideId);
    } finally {
      setAccepting(false);
    }
  };

  const estMinutes = currentOffer
    ? Math.max(3, Math.round(currentOffer.distanceKm * 3.2))
    : 0;

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#16191F] px-5 pt-6 pb-7 justify-between overflow-y-auto thin-scroll">
      <div className="shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('Home')}
              className="p-2 -ml-2 rounded-xl text-white hover:bg-white/10 cursor-pointer transition-colors"
              aria-label="Back to Home"
            >
              <ArrowLeft size={22} weight="bold" />
            </button>
            <h1 className="font-display text-[19px] font-bold text-white tracking-tight">
              Incoming Request
            </h1>
          </div>

          <button
            type="button"
            onClick={fetchNearby}
            disabled={loading}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer disabled:opacity-50"
            aria-label="Refresh requests"
          >
            <ArrowClockwise size={18} weight="bold" className={loading ? 'animate-spin' : ''} />
          </button>
        </div>

        {currentOffer && (
          <div className="mt-2 flex justify-end">
            <div className="relative w-[72px] h-[72px] flex items-center justify-center">
              <div aria-hidden="true" className="absolute inset-0 rounded-full blur-md bg-[#ffae2e]/35" />
              <svg viewBox="0 0 72 72" className="w-full h-full -rotate-90 relative z-10">
                <circle cx="36" cy="36" r={radius} fill="#1C2029" stroke="rgba(255,174,46, 0.22)" strokeWidth="4.5" />
                <circle
                  cx="36"
                  cy="36"
                  r={radius}
                  fill="none"
                  stroke="#ffae2e"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={progressOffset}
                  className="transition-[stroke-dashoffset] duration-500 ease-linear"
                />
              </svg>
              <span className="absolute z-20 font-display text-[19px] font-extrabold text-white">
                {countdown}s
              </span>
            </div>
          </div>
        )}
      </div>

      {!currentOffer ? (
        <div className="bg-white rounded-[28px] p-6 text-center space-y-3 my-auto">
          <div className="w-14 h-14 mx-auto rounded-full bg-amber-100 flex items-center justify-center">
            <BacrideSoloScooterMark className="w-9 h-7" />
          </div>
          <h2 className="font-display text-lg font-extrabold text-[#111318]">
            {loading ? 'Checking nearby requests...' : 'No Pending Ride Requests'}
          </h2>
          <p className="text-xs text-gray-500 leading-relaxed">
            Stay Online on the Home screen. New customer bookings within 5 km will appear here automatically in real time.
          </p>
          {error && (
            <div className="text-xs font-semibold text-red-600 bg-red-50 rounded-xl px-3 py-2">{error}</div>
          )}
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={fetchNearby}
              disabled={loading}
              className="flex-1 py-3 rounded-full bg-[#ffae2e] text-[#111318] font-bold text-xs cursor-pointer"
            >
              Refresh Radar
            </button>
            <button
              type="button"
              onClick={() => onNavigate('Home')}
              className="flex-1 py-3 rounded-full bg-gray-100 text-gray-800 font-bold text-xs cursor-pointer"
            >
              Back Home
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-[28px] p-5 shadow-[0_14px_34px_rgba(0,0,0,0.28)] my-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center justify-center bg-[#ffae2e] rounded-full px-3.5 py-1.5 shadow-2xs">
                  <BacrideSoloScooterMark className="w-8 h-6" />
                </span>
                <div>
                  <span className="font-display text-[16px] font-extrabold text-[#111318] block">
                    {currentOffer.vehicleType} Request
                  </span>
                  <span className="text-[11px] font-semibold text-gray-500">
                    #{currentOffer.bookingCode}
                  </span>
                </div>
              </div>
              {offers.length > 1 && (
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                  +{offers.length - 1} more
                </span>
              )}
            </div>

            <div className="mt-5 text-center">
              <div className="font-display text-[42px] font-extrabold text-[#111318] leading-none tracking-tight">
                ₹{currentOffer.estimatedFare}
              </div>
              <div className="mt-1.5 text-[13px] font-medium text-gray-500">
                Estimated Trip Fare
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-gray-100 grid grid-cols-2 divide-x divide-gray-100">
              <div className="flex items-center justify-center gap-2.5 pr-2">
                <Path size={24} weight="bold" className="text-[#111318] shrink-0" />
                <div>
                  <div className="font-display text-[17px] font-extrabold text-[#111318] leading-tight">
                    {currentOffer.distanceKm} km
                  </div>
                  <div className="text-[12px] font-medium text-gray-500">Distance</div>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2.5 pl-2">
                <Clock size={24} weight="regular" className="text-[#111318] shrink-0" />
                <div>
                  <div className="font-display text-[17px] font-extrabold text-[#111318] leading-tight">
                    ~{estMinutes} min
                  </div>
                  <div className="text-[12px] font-medium text-gray-500">Est. Time</div>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-gray-100 flex gap-3.5">
              <div className="flex flex-col items-center pt-1 shrink-0">
                <MapPin size={24} weight="fill" className="text-[#16A34A]" />
                <div className="w-0.5 flex-1 my-1 border-l-2 border-dashed border-gray-300 min-h-[28px]" />
                <MapPin size={24} weight="fill" className="text-[#DC2626]" />
              </div>

              <div className="flex-1 min-w-0 space-y-3">
                <div className="pb-3 border-b border-gray-100">
                  <div className="text-[12px] font-medium text-gray-500">Pickup</div>
                  <div className="text-[15px] font-bold text-[#111318] mt-0.5 truncate">
                    {currentOffer.pickupAddress}
                  </div>
                </div>

                <div>
                  <div className="text-[12px] font-medium text-gray-500">Drop</div>
                  <div className="text-[15px] font-bold text-[#111318] mt-0.5 truncate">
                    {currentOffer.dropAddress}
                  </div>
                </div>
              </div>
            </div>

            {error && (
              <div className="mt-3 text-xs font-semibold text-red-600 bg-red-50 rounded-xl px-3 py-2">
                {error}
              </div>
            )}
          </div>

          <div className="space-y-3 pt-1 shrink-0">
            <button
              type="button"
              disabled={accepting}
              onClick={handleAccept}
              className="w-full h-14 rounded-full bg-[#ffae2e] hover:bg-[#e89a1f] active:scale-[0.99] text-[#111318] font-bold text-[17px] flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(255,174,46,0.28)] transition-all cursor-pointer disabled:opacity-60"
            >
              <Check size={20} weight="bold" />
              <span>{accepting ? 'Accepting...' : 'Accept Ride'}</span>
            </button>

            <button
              type="button"
              disabled={accepting}
              onClick={() => onDeclineOffer(currentOffer.rideId)}
              className="w-full h-12 rounded-full bg-white/10 hover:bg-white/15 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <X size={18} weight="bold" />
              <span>Decline</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
};
