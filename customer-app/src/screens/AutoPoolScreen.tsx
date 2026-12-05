import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CaretLeft,
  CheckCircle,
  Clock,
  ShieldCheck,
  UsersThree,
} from '@phosphor-icons/react';
import { apiRequest } from '../services/api';
import { getAsset } from '../utils/assets';
import type { CustomerRouteName } from '../navigation/types';

interface CorridorItem {
  id: string;
  name: string;
  pickupArea: string;
  dropArea: string;
  pricePerSeat: number | string;
  frequencyMinutes: number;
}

interface AutoPoolBooking {
  id: string;
  bookingCode: string;
  pickupArea: string;
  dropArea: string;
  seats: number;
  pricePerSeat: number | string;
  totalFare: number | string;
  paymentMethod: string;
  status: string;
}

export const AutoPoolScreen: React.FC<{
  onNavigate: (route: CustomerRouteName) => void;
}> = ({ onNavigate }) => {
  const [corridors, setCorridors] = useState<CorridorItem[]>([]);
  const [selectedCorridorId, setSelectedCorridorId] = useState<string>('');
  const [pickup, setPickup] = useState('Madhapur Metro Station');
  const [drop, setDrop] = useState('Gachibowli Circle (DLF Cybercity)');
  const [pricePerSeat, setPricePerSeat] = useState(35);
  const [frequencyMinutes, setFrequencyMinutes] = useState(5);
  const [seats, setSeats] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<'WALLET' | 'CASH' | 'UPI'>('WALLET');
  const [activeBooking, setActiveBooking] = useState<AutoPoolBooking | null>(null);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<CorridorItem[]>('/api/v1/autopool/corridors')
      .then((list) => {
        if (list && list.length > 0) {
          setCorridors(list);
          const first = list[0];
          setSelectedCorridorId(first.id);
          setPickup(first.pickupArea);
          setDrop(first.dropArea);
          setPricePerSeat(Number(first.pricePerSeat));
          setFrequencyMinutes(first.frequencyMinutes);
        }
      })
      .catch(() => setCorridors([]));

    apiRequest<AutoPoolBooking[]>('/api/v1/autopool/bookings')
      .then((bookings) => {
        const current = (bookings || []).find((b) => b.status === 'SEARCHING' || b.status === 'MATCHED');
        if (current) setActiveBooking(current);
      })
      .catch(() => undefined);
  }, []);

  const handleSelectCorridor = (c: CorridorItem) => {
    setSelectedCorridorId(c.id);
    setPickup(c.pickupArea);
    setDrop(c.dropArea);
    setPricePerSeat(Number(c.pricePerSeat));
    setFrequencyMinutes(c.frequencyMinutes);
  };

  const handleJoinPool = async () => {
    setError('');
    if (pickup.trim().length < 2 || drop.trim().length < 2) {
      setError('Please enter valid pickup and drop areas');
      return;
    }
    setBookingLoading(true);
    try {
      const booking = await apiRequest<AutoPoolBooking>('/api/v1/autopool/book', {
        method: 'POST',
        body: JSON.stringify({
          corridorId: selectedCorridorId || undefined,
          pickupArea: pickup.trim(),
          dropArea: drop.trim(),
          seats,
          paymentMethod,
        }),
      });
      setActiveBooking(booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to join Auto Pool');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!activeBooking) return;
    setCancelling(true);
    setError('');
    try {
      await apiRequest(`/api/v1/autopool/bookings/${activeBooking.id}/cancel`, {
        method: 'POST',
      });
      setActiveBooking(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel booking');
    } finally {
      setCancelling(false);
    }
  };

  const totalPrice = pricePerSeat * seats;

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F9FAFB] relative overflow-hidden select-none">
      {/* Header */}
      <div className="bg-gradient-to-b from-[#FFAE2E] via-[#FFB800] to-[#FFAE2E] px-4 pt-6 pb-6 rounded-b-[28px] shrink-0 shadow-md relative z-10">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('Home')}
            className="w-9 h-9 rounded-full bg-white/30 hover:bg-white/50 text-gray-950 flex items-center justify-center cursor-pointer transition-colors shadow-2xs"
            aria-label="Back"
          >
            <CaretLeft size={20} weight="bold" />
          </button>
          <div className="flex items-center gap-2">
            <UsersThree size={24} weight="fill" className="text-gray-950" />
            <h1 className="text-lg font-black tracking-tight text-gray-950">Auto Pool (Shared)</h1>
          </div>
          <div className="w-9" />
        </div>

        <p className="text-xs text-gray-900/80 font-bold text-center mt-2">
          Save up to 60% by sharing your auto ride along popular routes
        </p>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-4 space-y-4">
        {!activeBooking ? (
          <>
            {corridors.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-black uppercase text-gray-400 tracking-wider px-1">
                  Popular Corridors
                </span>
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {corridors.map((c) => {
                    const active = c.id === selectedCorridorId;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleSelectCorridor(c)}
                        className={`shrink-0 px-3 py-2 rounded-2xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-[#FFF8DC] border-[#F59E0B] shadow-2xs'
                            : 'bg-white border-gray-200 hover:border-amber-300'
                        }`}
                      >
                        <div className="text-xs font-black text-gray-900">{c.name}</div>
                        <div className="text-[10px] font-bold text-amber-800 mt-0.5">
                          ₹{Number(c.pricePerSeat)} / seat • every {c.frequencyMinutes}m
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Route Input Card */}
            <div className="bg-white rounded-2xl p-4 border border-gray-200/90 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase text-gray-400 tracking-wider">
                  Shared Corridor Route
                </span>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Fast Matching
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2.5 bg-gray-50 rounded-xl p-2.5 border border-gray-200">
                  <div className="w-3 h-3 rounded-full bg-emerald-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] uppercase font-bold text-gray-400 block">Pickup</span>
                    <input
                      type="text"
                      value={pickup}
                      onChange={(e) => setPickup(e.target.value)}
                      className="w-full text-xs font-bold text-gray-800 bg-transparent focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2.5 bg-gray-50 rounded-xl p-2.5 border border-gray-200">
                  <div className="w-3 h-3 rounded-full bg-red-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] uppercase font-bold text-gray-400 block">Drop</span>
                    <input
                      type="text"
                      value={drop}
                      onChange={(e) => setDrop(e.target.value)}
                      className="w-full text-xs font-bold text-gray-800 bg-transparent focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Vehicle & Seat Selector */}
            <div className="bg-[#FFF9EB] border border-[#FFE8B3] rounded-3xl p-4 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={getAsset('assets/auto_for_3people.png')}
                    alt="Shared Auto"
                    className="w-20 h-16 object-contain drop-shadow-sm"
                  />
                  <div>
                    <h3 className="text-sm font-black text-gray-900">Bajaj RE Shared Auto</h3>
                    <p className="text-[11px] text-gray-600 font-medium">3 Passenger Capacity • Fixed Corridor</p>
                    <div className="flex items-center gap-1 text-[11px] font-bold text-amber-800 mt-1">
                      <Clock size={13} weight="bold" />
                      <span>Departing every {frequencyMinutes} min</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Seats Selector */}
              <div className="border-t border-amber-200/80 pt-3 flex items-center justify-between">
                <div>
                  <span className="text-xs font-extrabold text-gray-900 block">Select Seats Needed</span>
                  <span className="text-[11px] text-gray-500">₹{pricePerSeat} per passenger</span>
                </div>
                <div className="flex items-center gap-2">
                  {[1, 2, 3].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setSeats(num)}
                      className={`w-9 h-9 rounded-xl font-black text-xs transition-all cursor-pointer ${
                        seats === num
                          ? 'bg-[#111318] text-white shadow-xs scale-105'
                          : 'bg-white border border-amber-300 text-gray-800 hover:bg-amber-100'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-amber-200/80 pt-3 flex items-center justify-between">
                <span className="text-xs font-extrabold text-gray-900">Payment Mode</span>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as 'WALLET' | 'CASH' | 'UPI')}
                  className="text-xs font-bold text-gray-900 bg-white border border-amber-300 rounded-xl px-2.5 py-1.5 focus:outline-none cursor-pointer"
                >
                  <option value="WALLET">Bacride Wallet</option>
                  <option value="UPI">UPI</option>
                  <option value="CASH">Cash</option>
                </select>
              </div>
            </div>

            {/* Safety badge */}
            <div className="flex items-center gap-2 p-3 bg-gray-100 rounded-2xl text-xs text-gray-600">
              <ShieldCheck size={20} weight="fill" className="text-emerald-600 shrink-0" />
              <span>Verified Bacride Driver with Government KYC ID. 24x7 SOS enabled.</span>
            </div>

            {error && (
              <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {error}
              </div>
            )}

            {/* CTA */}
            <div className="pt-2">
              <button
                type="button"
                disabled={bookingLoading}
                onClick={handleJoinPool}
                className="w-full py-4 rounded-full btn-glass-primary font-black text-base flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-98 transition-all disabled:opacity-60"
              >
                <span>{bookingLoading ? 'Joining Auto Pool...' : `Join Auto Pool • ₹${totalPrice}`}</span>
                <ArrowRight size={18} weight="bold" />
              </button>
            </div>
          </>
        ) : (
          /* Booked State */
          <div className="space-y-4 pt-2 animate-fade-in">
            <div className="bg-emerald-500 text-white rounded-3xl p-5 shadow-lg text-center space-y-1">
              <CheckCircle size={44} weight="fill" className="mx-auto text-emerald-100" />
              <h2 className="text-xl font-black">Auto Pool Seat Requested!</h2>
              <p className="text-xs text-emerald-100">
                Booking #{activeBooking.bookingCode} • Status: {activeBooking.status}
              </p>
            </div>

            <div className="bg-white rounded-3xl p-5 border border-gray-200 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400">Pickup Area</span>
                  <div className="text-xs font-black text-gray-900">{activeBooking.pickupArea}</div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-gray-400">Seats</span>
                  <div className="text-base font-black text-[#FFAE2E]">{activeBooking.seats}</div>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-3 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Drop Area</span>
                  <div className="font-bold text-gray-800">{activeBooking.dropArea}</div>
                </div>
                <div className="text-right">
                  <div className="text-base font-black text-gray-900">₹{Number(activeBooking.totalFare)}</div>
                  <div className="text-emerald-600 font-bold text-[10px]">{activeBooking.paymentMethod}</div>
                </div>
              </div>
            </div>

            {error && (
              <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {error}
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={cancelling}
                onClick={handleCancelBooking}
                className="flex-1 py-3.5 rounded-full border border-red-200 bg-red-50 text-xs font-bold text-red-700 hover:bg-red-100 cursor-pointer text-center disabled:opacity-60"
              >
                {cancelling ? 'Cancelling...' : 'Cancel Pool'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('Home')}
                className="flex-1 py-3.5 rounded-full btn-glass-primary text-xs font-black text-gray-950 flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
              >
                <span>Back to Home</span>
                <ArrowRight size={15} weight="bold" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
