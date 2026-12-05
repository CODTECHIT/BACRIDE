import React, { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import {
  ArrowLeft,
  CaretDoubleRight,
  ChatCircleDots,
  CheckCircle,
  CurrencyInr,
  Key,
  MapPin,
  NavigationArrow,
  PaperPlaneRight,
  Phone,
  QrCode,
  Star,
  X,
} from '@phosphor-icons/react';
import { RiderBottomNav } from '../components/BottomNav';
import { RiderMobileMap } from '../components/MobileMap';
import type { RiderRouteName } from '../navigation/types';
import { API_BASE_URL, apiRequest, getStoredToken } from '../services/api';
import type { ActiveRiderTrip } from '../types/rider';

export const OnTripScreen: React.FC<{
  onNavigate: (route: RiderRouteName) => void;
  activeTrip: ActiveRiderTrip | null;
  riderCoords: { lat: number; lng: number } | null;
  vehicleType?: string;
  onTripUpdated: (trip: ActiveRiderTrip) => void;
  onTripCompleted: () => void;
}> = ({
  onNavigate,
  activeTrip,
  riderCoords,
  vehicleType = 'BIKE',
  onTripUpdated,
  onTripCompleted,
}) => {
  const [routePoints, setRoutePoints] = useState<[number, number][]>([]);
  const [routeDistanceKm, setRouteDistanceKm] = useState<number | null>(null);
  const [routeDurationMin, setRouteDurationMin] = useState<number | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Destination arrival -> Payment collection -> Rating flow
  const [arrivedAtDest, setArrivedAtDest] = useState(false);
  const [slideProgress, setSlideProgress] = useState(0);
  const [collectMethod, setCollectMethod] = useState<'ONLINE' | 'CASH'>('ONLINE');
  const [ratingOpen, setRatingOpen] = useState(false);
  const [completedTripId, setCompletedTripId] = useState<string | null>(null);
  const [customerRating, setCustomerRating] = useState(5);
  const [customerFeedback, setCustomerFeedback] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);

  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<{ from: string; text: string }[]>([]);
  const [draft, setDraft] = useState('');
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    setArrivedAtDest(false);
    setSlideProgress(0);
  }, [activeTrip?.id, activeTrip?.status]);

  useEffect(() => {
    if (!activeTrip) {
      setRoutePoints([]);
      setRouteDistanceKm(null);
      setRouteDurationMin(null);
      return;
    }

    const headingToPickup = activeTrip.status === 'ACCEPTED' || activeTrip.status === 'ARRIVED';
    const originLat = headingToPickup ? riderCoords?.lat ?? activeTrip.pickupLat : activeTrip.pickupLat;
    const originLng = headingToPickup ? riderCoords?.lng ?? activeTrip.pickupLng : activeTrip.pickupLng;
    const destLat = headingToPickup ? activeTrip.pickupLat : activeTrip.dropLat;
    const destLng = headingToPickup ? activeTrip.pickupLng : activeTrip.dropLng;

    apiRequest<{ distanceKm: number; durationMin: number; polyline: [number, number][] }>(
      `/api/v1/places/directions?originLat=${originLat}&originLng=${originLng}&destLat=${destLat}&destLng=${destLng}&vehicleType=${encodeURIComponent(activeTrip.vehicleType)}`
    )
      .then((res) => {
        setRoutePoints(res.polyline || []);
        setRouteDistanceKm(res.distanceKm ?? null);
        setRouteDurationMin(res.durationMin ?? null);
      })
      .catch(() => setRoutePoints([]));
  }, [
    activeTrip?.id,
    activeTrip?.status,
    activeTrip?.pickupLat,
    activeTrip?.pickupLng,
    activeTrip?.dropLat,
    activeTrip?.dropLng,
    riderCoords?.lat,
    riderCoords?.lng,
  ]);

  useEffect(() => {
    if (!activeTrip?.id) return;
    const token = getStoredToken();
    const socket = io(API_BASE_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('trip:join', activeTrip.id);
    });

    socket.on('trip:chat', (msg: { senderRole: string; text: string }) => {
      setMessages((prev) => [
        ...prev,
        { from: msg.senderRole === 'RIDER' ? 'me' : 'customer', text: msg.text },
      ]);
    });

    return () => {
      socket.emit('trip:leave', activeTrip.id);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [activeTrip?.id]);

  const handleArrive = async () => {
    if (!activeTrip) return;
    setSubmitting(true);
    setError('');
    try {
      const updated = await apiRequest<ActiveRiderTrip>(`/api/v1/rider/trips/${activeTrip.id}/arrive`, {
        method: 'POST',
      });
      onTripUpdated({ ...activeTrip, status: updated.status });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to mark arrived');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartTrip = async () => {
    if (!activeTrip) return;
    if (otpInput.trim().length !== 4) {
      setError('Enter the 4-digit OTP from the customer');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const updated = await apiRequest<ActiveRiderTrip>(`/api/v1/rider/trips/${activeTrip.id}/start`, {
        method: 'POST',
        body: JSON.stringify({ otp: otpInput.trim() }),
      });
      onTripUpdated({ ...activeTrip, status: updated.status });
      setOtpInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid OTP');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteTrip = async () => {
    if (!activeTrip) return;
    setSubmitting(true);
    setError('');
    try {
      await apiRequest(`/api/v1/rider/trips/${activeTrip.id}/complete`, {
        method: 'POST',
        body: JSON.stringify({ paymentCollectedMethod: collectMethod }),
      });
      setCompletedTripId(activeTrip.id);
      setRatingOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete trip');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitCustomerRating = async () => {
    if (completedTripId) {
      setSubmittingRating(true);
      try {
        await apiRequest(`/api/v1/rider/trips/${completedTripId}/rate-customer`, {
          method: 'POST',
          body: JSON.stringify({
            rating: customerRating,
            feedback: customerFeedback.trim() || undefined,
          }),
        });
      } catch {
        // ignore if skipped/failed
      } finally {
        setSubmittingRating(false);
      }
    }
    setRatingOpen(false);
    setCompletedTripId(null);
    onTripCompleted();
    onNavigate('Earnings');
  };

  const fare = activeTrip ? Number(activeTrip.estimatedFare) : 0;
  const upiUri = activeTrip
    ? `upi://pay?pa=bacride@upi&pn=Bacride&am=${fare}&cu=INR&tn=Ride-${activeTrip.bookingCode}`
    : '';
  const qrUrl = upiUri
    ? `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUri)}`
    : '';

  const headingToPickup =
    activeTrip?.status === 'ACCEPTED' || activeTrip?.status === 'ARRIVED';
  const mapDistText = activeTrip
    ? headingToPickup
      ? routeDistanceKm !== null
        ? `${routeDistanceKm} km to pickup${routeDurationMin ? ` • ${routeDurationMin} min` : ''}`
        : 'Calculating pickup distance...'
      : `${routeDistanceKm ?? activeTrip.distanceKm} km to drop`
    : 'GPS Active';

  const openGoogleMapsNav = (lat: number, lng: number) => {
    const vt = (activeTrip?.vehicleType || '').toUpperCase();
    const mode = vt === 'BIKE' || vt === 'SCOOTY' || vt === 'BIKE_LITE' ? 'two-wheeler' : 'driving';
    window.open(
      `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=${mode}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const statusHeading = !activeTrip
    ? 'No Active Trip'
    : activeTrip.status === 'ACCEPTED'
    ? 'Heading to Pickup'
    : activeTrip.status === 'ARRIVED'
    ? 'Arrived at Pickup'
    : arrivedAtDest
    ? 'Collect Payment'
    : 'Trip in Progress';

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#16191F] relative">
      {/* Dark Header */}
      <div className="px-5 pt-5 pb-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('Home')}
            className="p-2 -ml-2 rounded-xl text-white hover:bg-white/10 cursor-pointer transition-colors"
            aria-label="Back"
          >
            <ArrowLeft size={22} weight="bold" />
          </button>
          <div>
            <h1 className="font-display text-[18px] font-bold text-white tracking-tight leading-none">
              {statusHeading}
            </h1>
            {activeTrip && (
              <span className="text-[11px] text-amber-300 font-semibold">
                #{activeTrip.bookingCode} • ₹{fare}
              </span>
            )}
          </div>
        </div>

        {activeTrip && (
          <span className="px-3 py-1 rounded-full bg-[#ffae2e] text-[#111318] font-bold text-[12px]">
            {activeTrip.vehicleType}
          </span>
        )}
      </div>

      {/* Live Map */}
      <div className="flex-1 min-h-0 relative rounded-t-[28px] overflow-hidden bg-[#EAECEF]">
        <RiderMobileMap
          variant="route-live"
          etaText={statusHeading}
          distText={mapDistText}
          riderCoords={riderCoords ?? undefined}
          vehicleType={activeTrip?.vehicleType || vehicleType}
          pickupCoords={
            activeTrip
              ? headingToPickup
                ? riderCoords ?? { lat: activeTrip.pickupLat, lng: activeTrip.pickupLng }
                : { lat: activeTrip.pickupLat, lng: activeTrip.pickupLng }
              : undefined
          }
          dropCoords={
            activeTrip
              ? headingToPickup
                ? { lat: activeTrip.pickupLat, lng: activeTrip.pickupLng }
                : { lat: activeTrip.dropLat, lng: activeTrip.dropLng }
              : undefined
          }
          routePoints={routePoints}
        />
      </div>

      {/* Bottom White Action Sheet */}
      {!activeTrip ? (
        <div className="bg-white rounded-t-[28px] -mt-5 relative z-10 px-5 pt-5 pb-5 shadow-[0_-8px_28px_rgba(0,0,0,0.12)] shrink-0 text-center space-y-3">
          <div className="text-sm font-bold text-gray-800">You have no active trip right now.</div>
          <button
            type="button"
            onClick={() => onNavigate('IncomingRequest')}
            className="w-full py-3.5 rounded-full bg-[#ffae2e] text-[#111318] font-extrabold text-sm cursor-pointer"
          >
            Check Incoming Requests
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-t-[28px] -mt-5 relative z-10 px-5 pt-4 pb-4 shadow-[0_-8px_28px_rgba(0,0,0,0.12)] shrink-0 space-y-3 max-h-[62%] overflow-y-auto thin-scroll">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <MapPin
                size={26}
                weight="fill"
                className={activeTrip.status === 'ON_TRIP' ? 'text-[#DC2626]' : 'text-[#16A34A]'}
              />
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-gray-500">
                  {activeTrip.status === 'ON_TRIP' ? 'Drop Destination' : 'Pickup Customer'} •{' '}
                  {activeTrip.customer?.name || 'Customer'}
                </div>
                <div className="font-display text-[15px] font-extrabold text-[#111318] truncate leading-snug">
                  {activeTrip.status === 'ON_TRIP' ? activeTrip.dropAddress : activeTrip.pickupAddress}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setChatOpen(true)}
                className="w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-[#111318] flex items-center justify-center cursor-pointer"
                aria-label="Chat with customer"
              >
                <ChatCircleDots size={19} weight="fill" />
              </button>
              <a
                href={activeTrip.customer?.phone ? `tel:${activeTrip.customer.phone}` : '#'}
                className="w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-[#111318] flex items-center justify-center"
                aria-label="Call customer"
              >
                <Phone size={19} weight="fill" />
              </a>
            </div>
          </div>

          {error && (
            <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {error}
            </div>
          )}

          {activeTrip.status === 'ACCEPTED' && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => openGoogleMapsNav(activeTrip.pickupLat, activeTrip.pickupLng)}
                className="h-13 rounded-full bg-[#111318] hover:bg-gray-900 text-white font-extrabold text-[13px] flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
              >
                <NavigationArrow size={17} weight="fill" className="text-[#ffae2e]" />
                <span>Navigate to Pickup</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleArrive}
                className="h-13 rounded-full bg-[#ffae2e] hover:bg-[#e89a1f] text-[#111318] font-extrabold text-[13px] flex items-center justify-center gap-1.5 shadow-md cursor-pointer disabled:opacity-60"
              >
                <CheckCircle size={17} weight="bold" />
                <span>{submitting ? 'Updating...' : 'Arrived at Pickup'}</span>
              </button>
            </div>
          )}

          {activeTrip.status === 'ARRIVED' && (
            <div className="space-y-2.5">
              <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border border-amber-300 bg-amber-50/60">
                <Key size={18} weight="bold" className="text-amber-700 shrink-0" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="Enter 4-digit Customer Ride OTP"
                  className="flex-1 bg-transparent text-sm font-extrabold tracking-widest text-gray-900 focus:outline-none"
                />
              </label>
              <button
                type="button"
                disabled={submitting}
                onClick={handleStartTrip}
                className="w-full h-13 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-[16px] flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
              >
                <CaretDoubleRight size={20} weight="bold" />
                <span>{submitting ? 'Verifying OTP...' : 'Verify OTP & Start Ride'}</span>
              </button>
            </div>
          )}

          {activeTrip.status === 'ON_TRIP' && !arrivedAtDest && (
            <div className="space-y-2">
              <div className="relative h-13 rounded-full bg-[#111318] p-1 flex items-center overflow-hidden">
                <span className="w-full text-center text-xs font-extrabold text-amber-300 pointer-events-none select-none">
                  Slide to Arrived at Destination →
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={slideProgress}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setSlideProgress(val);
                    if (val >= 90) {
                      setArrivedAtDest(true);
                    }
                  }}
                  onMouseUp={() => {
                    if (slideProgress < 90) setSlideProgress(0);
                  }}
                  onTouchEnd={() => {
                    if (slideProgress < 90) setSlideProgress(0);
                  }}
                  aria-label="Slide to Arrived at Destination"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                />
                <div
                  className="absolute left-1 top-1 bottom-1 w-11 rounded-full bg-[#ffae2e] text-[#111318] flex items-center justify-center shadow-md pointer-events-none transition-all"
                  style={{ transform: `translateX(${slideProgress * 2.2}px)` }}
                >
                  <CaretDoubleRight size={18} weight="bold" />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setArrivedAtDest(true)}
                className="w-full py-2 text-[11px] font-bold text-gray-500 hover:text-gray-800 cursor-pointer"
              >
                Or tap here to confirm Arrived at Destination
              </button>
            </div>
          )}

          {activeTrip.status === 'ON_TRIP' && arrivedAtDest && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCollectMethod('ONLINE')}
                  className={`py-2.5 rounded-2xl border text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
                    collectMethod === 'ONLINE'
                      ? 'bg-[#111318] text-white border-[#111318]'
                      : 'bg-gray-50 text-gray-700 border-gray-200'
                  }`}
                >
                  <QrCode size={16} weight="bold" />
                  <span>Online (Company QR)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCollectMethod('CASH')}
                  className={`py-2.5 rounded-2xl border text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
                    collectMethod === 'CASH'
                      ? 'bg-[#111318] text-white border-[#111318]'
                      : 'bg-gray-50 text-gray-700 border-gray-200'
                  }`}
                >
                  <CurrencyInr size={16} weight="bold" />
                  <span>Cash</span>
                </button>
              </div>

              {collectMethod === 'ONLINE' ? (
                <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3 flex items-center gap-3">
                  <img
                    src={qrUrl}
                    alt="Bacride Company Payment QR"
                    className="w-24 h-24 rounded-xl bg-white p-1 border border-amber-200 shrink-0"
                  />
                  <div className="text-xs space-y-1">
                    <div className="font-black text-gray-900">Bacride Official UPI QR</div>
                    <div className="text-gray-600">
                      Ask customer to scan &amp; pay <b>₹{fare}</b>.
                    </div>
                    <div className="text-[10px] font-bold text-emerald-700">
                      85% credited to your wallet (after 15% fee &amp; any debt settlement).
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-gray-50 border border-gray-200 rounded-2xl p-3 text-xs space-y-1">
                  <div className="font-black text-gray-900">Collect ₹{fare} Cash from Customer</div>
                  <div className="text-[11px] text-gray-600">
                    15% platform fee (₹{Math.round(fare * 0.15)}) will be added to your wallet Company Debt and auto-deducted from your next online ride.
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={handleCompleteTrip}
                className="w-full h-13 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-[15px] flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
              >
                <CheckCircle size={20} weight="bold" />
                <span>
                  {submitting
                    ? 'Completing...'
                    : `Collect ₹${fare} (${collectMethod}) & Complete Ride`}
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Post-Ride Customer Rating Modal */}
      {ratingOpen && (
        <div className="absolute inset-0 z-40 bg-black/55 flex items-center justify-center p-5">
          <div className="w-full bg-white rounded-3xl p-5 space-y-4 shadow-2xl border border-amber-200">
            <div className="text-center space-y-1">
              <div className="text-xs font-black uppercase tracking-wider text-emerald-600">
                Ride Completed
              </div>
              <h3 className="text-lg font-black text-gray-900">
                Rate {activeTrip?.customer?.name || 'Customer'}
              </h3>
              <p className="text-xs text-gray-500">
                Collected ₹{fare} ({collectMethod})
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 py-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setCustomerRating(star)}
                  className="p-1 cursor-pointer hover:scale-110 transition-transform"
                  aria-label={`Rate ${star} stars`}
                >
                  <Star
                    size={32}
                    weight={star <= customerRating ? 'fill' : 'regular'}
                    className={star <= customerRating ? 'text-[#FFAE2E]' : 'text-gray-300'}
                  />
                </button>
              ))}
            </div>

            <textarea
              rows={2}
              value={customerFeedback}
              onChange={(e) => setCustomerFeedback(e.target.value)}
              placeholder="Optional review about customer..."
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-amber-400 resize-none"
            />

            <button
              type="button"
              disabled={submittingRating}
              onClick={handleSubmitCustomerRating}
              className="w-full py-3.5 rounded-full bg-[#ffae2e] hover:bg-[#e89a1f] text-[#111318] font-extrabold text-sm cursor-pointer disabled:opacity-60"
            >
              {submittingRating ? 'Submitting...' : 'Submit Rating & View Earnings'}
            </button>
          </div>
        </div>
      )}

      {chatOpen && activeTrip && (
        <div className="absolute inset-0 z-30 bg-black/40 flex items-end">
          <div className="w-full bg-white rounded-t-3xl p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-2">
              <div className="font-bold text-sm text-gray-900">
                Chat with {activeTrip.customer?.name || 'Customer'}
              </div>
              <button type="button" onClick={() => setChatOpen(false)} className="p-1 text-gray-500 cursor-pointer">
                <X size={18} weight="bold" />
              </button>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.from === 'me' ? 'justify-end' : 'justify-start'}`}>
                  <span
                    className={`px-3 py-2 rounded-2xl text-xs max-w-[80%] ${
                      m.from === 'me' ? 'bg-[#ffae2e] text-[#111318] font-semibold' : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {m.text}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-amber-400"
              />
              <button
                type="button"
                onClick={() => {
                  if (draft.trim()) {
                    socketRef.current?.emit('trip:chat', { tripId: activeTrip.id, text: draft.trim() });
                    setDraft('');
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-[#111318] text-white cursor-pointer"
                aria-label="Send"
              >
                <PaperPlaneRight size={15} weight="fill" />
              </button>
            </div>
          </div>
        </div>
      )}

      <RiderBottomNav active="Home" onNavigate={onNavigate} />
    </div>
  );
};
