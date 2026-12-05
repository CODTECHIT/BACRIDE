import React, { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { ArrowLeft, ChatCircleDots, PaperPlaneRight, Phone, ShareNetwork, ShieldCheck, Siren, Star, X } from '@phosphor-icons/react';
import { BacrideDualScooterMark, RealisticVehicleIcon } from '../components/BacrideIcons';
import { MobileMap, type LiveRiderPosition } from '../components/MobileMap';
import type { CustomerRouteName } from '../navigation/types';
import { API_BASE_URL, apiRequest, getStoredToken } from '../services/api';
import type { ActiveRideData } from './ChooseRideScreen';

export const TrackingScreen: React.FC<{
  onNavigate: (route: CustomerRouteName) => void;
  activeRide: ActiveRideData | null;
  onRideEnded: () => void;
}> = ({ onNavigate, activeRide, onRideEnded }) => {
  const [ride, setRide] = useState<ActiveRideData | null>(activeRide);
  const [riderPos, setRiderPos] = useState<LiveRiderPosition | null>(null);
  const [routePoints, setRoutePoints] = useState<[number, number][]>([]);
  const [pickupEtaText, setPickupEtaText] = useState<string | null>(null);
  const [searchProgress, setSearchProgress] = useState(20);
  const [cancelling, setCancelling] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [sosSent, setSosSent] = useState(false);
  const [shareMsg, setShareMsg] = useState(false);
  const [messages, setMessages] = useState<{ from: string; text: string }[]>([]);
  const [draft, setDraft] = useState('');
  const [ratingOpen, setRatingOpen] = useState(false);
  const [ratingValue, setRatingValue] = useState(5);
  const [ratingFeedback, setRatingFeedback] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    setRide(activeRide);
    if (!activeRide) {
      setRoutePoints([]);
      setPickupEtaText(null);
      return;
    }
  }, [activeRide?.id]);

  useEffect(() => {
    if (!ride) return;
    const isComingToPickup = ride.status === 'ACCEPTED';
    const originLat = isComingToPickup && riderPos ? riderPos.lat : ride.pickupLat;
    const originLng = isComingToPickup && riderPos ? riderPos.lng : ride.pickupLng;
    const destLat = isComingToPickup ? ride.pickupLat : ride.dropLat;
    const destLng = isComingToPickup ? ride.pickupLng : ride.dropLng;

    apiRequest<{ distanceKm: number; durationMin: number; polyline: [number, number][] }>(
      `/api/v1/places/directions?originLat=${originLat}&originLng=${originLng}&destLat=${destLat}&destLng=${destLng}&vehicleType=${encodeURIComponent(ride.vehicleType)}`
    )
      .then((res) => {
        setRoutePoints(res.polyline || []);
        if (isComingToPickup && riderPos) {
          setPickupEtaText(`${res.distanceKm} km • ${res.durationMin} min away`);
        } else {
          setPickupEtaText(null);
        }
      })
      .catch(() => setRoutePoints([]));
  }, [ride?.id, ride?.status, riderPos?.lat, riderPos?.lng]);

  useEffect(() => {
    const rideId = ride?.id;
    if (!rideId) return;

    const token = getStoredToken();
    const socket = io(API_BASE_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('trip:join', rideId);
    });

    socket.on('ride:status', (payload: { rideId: string; status: string; rider?: ActiveRideData['rider']; riderLocation?: LiveRiderPosition }) => {
      if (payload.rideId !== rideId) return;
      setRide((prev) =>
        prev
          ? {
              ...prev,
              status: payload.status,
              ...(payload.rider ? { rider: payload.rider } : {}),
            }
          : prev
      );
      if (payload.riderLocation) {
        setRiderPos(payload.riderLocation);
      }
      if (payload.status === 'COMPLETED') {
        setRatingOpen(true);
      } else if (payload.status === 'CANCELLED') {
        onRideEnded();
      }
    });

    socket.on('ride:location', (payload: LiveRiderPosition & { rideId?: string }) => {
      if (payload.rideId && payload.rideId !== rideId) return;
      setRiderPos({
        lat: payload.lat,
        lng: payload.lng,
        heading: payload.heading ?? 0,
        vehicleType: payload.vehicleType,
      });
    });

    socket.on('trip:chat', (msg: { senderRole: string; text: string }) => {
      setMessages((prev) => [
        ...prev,
        { from: msg.senderRole === 'CUSTOMER' ? 'me' : 'partner', text: msg.text },
      ]);
    });

    return () => {
      socket.emit('trip:leave', rideId);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [ride?.id]);

  useEffect(() => {
    if (ride?.status !== 'SEARCHING') return;
    const timer = setInterval(() => {
      setSearchProgress((p) => (p >= 92 ? 25 : p + 9));
    }, 500);
    return () => clearInterval(timer);
  }, [ride?.status]);

  const handleCancelRide = async () => {
    if (!ride) {
      onNavigate('ChooseRide');
      return;
    }
    setCancelling(true);
    try {
      await apiRequest(`/api/v1/rides/${ride.id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Cancelled by customer' }),
      });
      onRideEnded();
      onNavigate('Home');
    } finally {
      setCancelling(false);
    }
  };

  const handleTriggerSos = async () => {
    await apiRequest('/api/v1/support/sos', {
      method: 'POST',
      body: JSON.stringify({
        rideId: ride?.id,
        lat: riderPos?.lat ?? ride?.pickupLat ?? 17.4435,
        lng: riderPos?.lng ?? ride?.pickupLng ?? 78.3772,
        address: ride?.pickupAddress,
        notes: 'Emergency SOS triggered from Customer App',
      }),
    });
    setSosSent(true);
    setTimeout(() => {
      setSosOpen(false);
      setSosSent(false);
    }, 1500);
  };

  const handleSubmitRating = async () => {
    if (!ride) {
      setRatingOpen(false);
      onRideEnded();
      onNavigate('Home');
      return;
    }
    setSubmittingRating(true);
    try {
      await apiRequest(`/api/v1/rides/${ride.id}/rate`, {
        method: 'POST',
        body: JSON.stringify({
          rating: ratingValue,
          feedback: ratingFeedback.trim() || undefined,
        }),
      });
    } catch {
      // ignore if already rated or closed
    } finally {
      setSubmittingRating(false);
      setRatingOpen(false);
      onRideEnded();
      onNavigate('Home');
    }
  };

  const isSearching = !ride || ride.status === 'SEARCHING';
  const otpDigits = (ride?.startOtp || '0000').split('');
  const statusLabel =
    ride?.status === 'ACCEPTED'
      ? 'Rider is on the way'
      : ride?.status === 'ARRIVED'
      ? 'Rider has arrived at pickup'
      : ride?.status === 'ON_TRIP'
      ? 'On Trip to Destination'
      : ride?.status === 'COMPLETED'
      ? 'Ride Completed'
      : 'Finding Your Ride';

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F9FAFB] relative">
      <div className="bg-gradient-to-b from-[#ffae2e] via-[#ffbe4d] to-[#ffb338] px-5 pt-7 pb-8 rounded-b-[32px] flex items-center justify-between shrink-0 shadow-md relative z-10">
        <button type="button" onClick={() => onNavigate('Home')} className="p-2.5 rounded-2xl bg-white/30 hover:bg-white/50 text-gray-900 cursor-pointer transition-colors shadow-2xs" aria-label="Back">
          <ArrowLeft size={24} weight="bold" />
        </button>
        <div className="flex flex-col items-center justify-center select-none">
          <BacrideDualScooterMark className="w-14 h-9 text-[#111318]" />
          <span className="font-display font-black text-base tracking-tight text-gray-900 leading-none mt-1">
            {statusLabel}
          </span>
        </div>
        <span className="w-11" />
      </div>

      <div className="h-56 w-full shrink-0">
        <MobileMap
          variant={isSearching ? 'searching' : 'route-live'}
          etaText={statusLabel}
          distText={
            ride?.status === 'ACCEPTED' && pickupEtaText
              ? pickupEtaText
              : ride
              ? `${ride.distanceKm} km • ₹${ride.estimatedFare}`
              : 'Live'
          }
          pickupCoords={
            ride
              ? ride.status === 'ACCEPTED' && riderPos
                ? { lat: riderPos.lat, lng: riderPos.lng }
                : { lat: ride.pickupLat, lng: ride.pickupLng }
              : undefined
          }
          dropCoords={
            ride
              ? ride.status === 'ACCEPTED'
                ? { lat: ride.pickupLat, lng: ride.pickupLng }
                : { lat: ride.dropLat, lng: ride.dropLng }
              : undefined
          }
          routePoints={routePoints}
          riderPosition={
            riderPos ?? (ride ? { lat: ride.pickupLat, lng: ride.pickupLng, heading: -28, vehicleType: ride.vehicleType } : null)
          }
        />
      </div>

      {isSearching ? (
        <div className="flex-1 min-h-0 p-4 pb-6 space-y-4 overflow-y-auto thin-scroll">
          <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-extrabold text-gray-900">Looking for nearby riders</div>
                <div className="text-xs text-gray-500 mt-0.5">
                  {ride ? `Booking #${ride.bookingCode} • ₹${ride.estimatedFare}` : 'Sending request to nearby partners...'}
                </div>
              </div>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                Live
              </span>
            </div>

            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#ffae2e] via-[#f59e0b] to-[#ffae2e] rounded-full transition-all duration-300"
                style={{ width: `${searchProgress}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-gray-500 font-medium">
              <span>Broadcasting via Redis GEO</span>
              <span>Waiting for partner acceptance...</span>
            </div>
          </div>

          <button
            type="button"
            disabled={cancelling}
            onClick={handleCancelRide}
            className="w-full py-3 rounded-full bg-white border border-gray-200 hover:bg-gray-50 text-gray-800 font-bold text-xs cursor-pointer transition-colors disabled:opacity-60"
          >
            {cancelling ? 'Cancelling...' : 'Cancel Search'}
          </button>
        </div>
      ) : (
        <div className="flex-1 min-h-0 p-4 pb-6 space-y-3 overflow-y-auto thin-scroll">
          <div className="bg-white rounded-2xl border border-gray-200 p-3.5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#ffae2e] text-[#111318] font-black text-lg flex items-center justify-center border border-amber-300">
                  {(ride?.rider?.name || 'R').charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="text-sm font-extrabold text-gray-900">{ride?.rider?.name || 'Bacride Partner'}</div>
                  <div className="flex items-center gap-1 text-xs text-gray-600">
                    <Star size={13} weight="fill" className="text-amber-400" />
                    <span className="font-bold text-gray-800">{ride?.rider?.riderProfile?.rating ?? 4.9}</span>
                    <span>• {ride?.bookingCode}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={ride?.rider?.phone ? `tel:${ride.rider.phone}` : '#'}
                  className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-gray-700 hover:bg-amber-50 cursor-pointer"
                  aria-label="Call partner"
                >
                  <Phone size={17} weight="duotone" />
                </a>
                <button type="button" onClick={() => setChatOpen(true)} className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-gray-700 hover:bg-amber-50 cursor-pointer" aria-label="Chat with partner">
                  <ChatCircleDots size={17} weight="duotone" />
                </button>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RealisticVehicleIcon
                  type={ride?.vehicleType.includes('AUTO') ? 'Auto' : ride?.vehicleType.includes('CAB') ? 'Sedan' : 'Bike'}
                  className="w-8 h-5"
                />
                <span className="text-xs font-bold text-gray-800">
                  {ride?.rider?.riderProfile?.vehicleModel || ride?.vehicleType}
                </span>
              </div>
              <span className="text-xs font-bold bg-gray-100 border border-gray-200 px-2.5 py-1 rounded-md text-gray-800">
                {ride?.rider?.riderProfile?.vehicleNumber || 'TS09-BACRIDE'}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-3.5 flex items-center justify-between">
            <div className="flex items-start gap-2.5">
              <ShieldCheck size={20} weight="duotone" className="text-amber-500 mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-bold text-gray-900">Ride OTP</div>
                <div className="text-[11px] text-gray-500 leading-tight max-w-[155px]">
                  Share this code with your driver to start the ride.
                </div>
              </div>
            </div>
            <div className="bg-gray-100 rounded-xl px-3.5 py-2 flex items-center gap-3 font-extrabold text-base text-gray-900 tracking-widest">
              {otpDigits.map((d, i) => (
                <span key={i}>{d}</span>
              ))}
            </div>
          </div>

          {shareMsg && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-3.5 py-2 rounded-xl text-center">
              Live trip link copied for sharing with family &amp; friends.
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setShareMsg(true);
                setTimeout(() => setShareMsg(false), 2500);
              }}
              className="py-3 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
            >
              <ShareNetwork size={14} weight="bold" />
              <span>Share</span>
            </button>
            <button
              type="button"
              disabled={cancelling || ride?.status === 'ON_TRIP'}
              onClick={handleCancelRide}
              className="py-3 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => setSosOpen(true)}
              className="py-3 rounded-full bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
            >
              <Siren size={14} weight="fill" />
              <span>SOS</span>
            </button>
          </div>
        </div>
      )}

      {chatOpen && (
        <div className="absolute inset-0 z-30 bg-black/40 flex items-end">
          <div className="w-full bg-white rounded-t-3xl p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-2">
              <div className="font-bold text-sm text-gray-900">Chat with {ride?.rider?.name || 'Partner'}</div>
              <button type="button" onClick={() => setChatOpen(false)} className="p-1 text-gray-500 cursor-pointer" aria-label="Close chat">
                <X size={18} weight="bold" />
              </button>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.from === 'me' ? 'justify-end' : 'justify-start'}`}>
                  <span className={`px-3 py-2 rounded-2xl text-xs max-w-[80%] ${m.from === 'me' ? 'bg-[#ffae2e] text-[#111318] font-semibold' : 'bg-gray-100 text-gray-800'}`}>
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
                  if (draft.trim() && ride) {
                    socketRef.current?.emit('trip:chat', { tripId: ride.id, text: draft.trim() });
                    setDraft('');
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-[#111318] text-white cursor-pointer"
                aria-label="Send message"
              >
                <PaperPlaneRight size={15} weight="fill" />
              </button>
            </div>
          </div>
        </div>
      )}

      {sosOpen && (
        <div className="absolute inset-0 z-30 bg-black/50 flex items-center justify-center p-5">
          <div className="w-full bg-white rounded-2xl p-5 space-y-3 shadow-2xl border border-red-200">
            <div className="flex items-center gap-2 text-red-600">
              <Siren size={22} weight="fill" />
              <h3 className="font-extrabold text-base text-gray-900">Emergency SOS</h3>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              {sosSent
                ? 'SOS Alert sent! Bacride Safety Team has received your live GPS coordinates.'
                : 'Triggering SOS immediately shares your live GPS coordinates with Bacride Safety Desk and Admin Ops.'}
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button type="button" onClick={() => setSosOpen(false)} className="py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 cursor-pointer">
                Cancel
              </button>
              <button type="button" onClick={handleTriggerSos} className="py-2.5 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer">
                Alert Safety Team
              </button>
            </div>
          </div>
        </div>
      )}

      {ratingOpen && (
        <div className="absolute inset-0 z-40 bg-black/50 flex items-center justify-center p-5">
          <div className="w-full bg-white rounded-3xl p-5 space-y-4 shadow-2xl border border-amber-200">
            <div className="text-center space-y-1">
              <div className="text-xs font-black uppercase tracking-wider text-amber-600">Ride Completed</div>
              <h3 className="text-lg font-black text-gray-900">
                Rate {ride?.rider?.name || 'your Partner'}
              </h3>
              <p className="text-xs text-gray-500">
                {ride ? `Booking #${ride.bookingCode} • ₹${ride.estimatedFare}` : 'Thank you for riding with Bacride!'}
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 py-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRatingValue(star)}
                  className="p-1 cursor-pointer transition-transform hover:scale-110"
                  aria-label={`Rate ${star} stars`}
                >
                  <Star
                    size={32}
                    weight={star <= ratingValue ? 'fill' : 'regular'}
                    className={star <= ratingValue ? 'text-[#FFAE2E]' : 'text-gray-300'}
                  />
                </button>
              ))}
            </div>

            <textarea
              rows={2}
              value={ratingFeedback}
              onChange={(e) => setRatingFeedback(e.target.value)}
              placeholder="Share feedback (optional)..."
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-amber-400 resize-none"
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setRatingOpen(false);
                  onRideEnded();
                  onNavigate('Home');
                }}
                className="py-2.5 rounded-full border border-gray-200 text-xs font-bold text-gray-700 cursor-pointer"
              >
                Skip
              </button>
              <button
                type="button"
                disabled={submittingRating}
                onClick={handleSubmitRating}
                className="py-2.5 rounded-full btn-glass-primary text-xs font-black text-gray-950 cursor-pointer disabled:opacity-60"
              >
                {submittingRating ? 'Submitting...' : 'Submit Rating'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
