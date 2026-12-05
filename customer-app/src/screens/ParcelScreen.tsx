import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CaretRight,
  Check,
  CheckCircle,
  MagnifyingGlass,
  MapPin,
  Package,
  Scales,
  User,
} from '@phosphor-icons/react';
import { apiRequest } from '../services/api';
import { getAsset } from '../utils/assets';
import type { CustomerRouteName } from '../navigation/types';

interface ParcelRateItem {
  vehicleType: 'BIKE' | 'AUTO' | 'CAB';
  baseFare: number;
  perKmRate: number;
  minFare: number;
}

interface ParcelEstimate {
  vehicleType: 'BIKE' | 'AUTO' | 'CAB';
  distanceKm: number;
  estimatedFare: number;
}

interface BookedParcel {
  id: string;
  bookingCode: string;
  deliveryOtp: string;
  estimatedFare: number;
  distanceKm: number;
  vehicleType: string;
  dropAddress: string;
}

interface PlacePrediction {
  placeId: string;
  title: string;
  subtitle: string;
  description: string;
  lat?: number;
  lng?: number;
}

export const ParcelScreen: React.FC<{
  onNavigate: (route: CustomerRouteName) => void;
  parcelVehicle: 'Bike' | 'Auto' | 'Cab';
  setParcelVehicle: (v: 'Bike' | 'Auto' | 'Cab') => void;
  pickup: string;
  drop: string;
  pickupCoords: { lat: number; lng: number };
  dropCoords: { lat: number; lng: number };
  setDrop: (val: string) => void;
  setDropCoords: (coords: { lat: number; lng: number }) => void;
  userName?: string;
  userPhone?: string;
  onParcelBooked?: () => void;
}> = ({
  onNavigate,
  parcelVehicle,
  setParcelVehicle,
  pickup,
  drop,
  pickupCoords,
  dropCoords,
  setDrop,
  setDropCoords,
  userName = '',
  userPhone = '',
  onParcelBooked,
}) => {
  const [parcelType, setParcelType] = useState('Documents');
  const [parcelWeight, setParcelWeight] = useState('1 - 2 kg');
  const [senderName, setSenderName] = useState(userName);
  const [senderPhone, setSenderPhone] = useState(userPhone);
  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'WALLET' | 'CASH' | 'UPI'>('WALLET');
  const [rates, setRates] = useState<ParcelRateItem[]>([]);
  const [estimate, setEstimate] = useState<ParcelEstimate | null>(null);
  const [estimating, setEstimating] = useState(false);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState<BookedParcel | null>(null);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [predictions, setPredictions] = useState<PlacePrediction[]>([]);
  const [searchingPlaces, setSearchingPlaces] = useState(false);

  const apiVehicle = parcelVehicle.toUpperCase() as 'BIKE' | 'AUTO' | 'CAB';

  useEffect(() => {
    if (userName && !senderName) setSenderName(userName);
    if (userPhone && !senderPhone) setSenderPhone(userPhone);
  }, [userName, userPhone, senderName, senderPhone]);

  useEffect(() => {
    apiRequest<ParcelRateItem[]>('/api/v1/parcels/rates')
      .then((res) => setRates(res || []))
      .catch(() => setRates([]));
  }, []);

  useEffect(() => {
    let active = true;
    setEstimating(true);
    apiRequest<ParcelEstimate>('/api/v1/parcels/estimate', {
      method: 'POST',
      body: JSON.stringify({
        vehicleType: apiVehicle,
        weightBand: parcelWeight,
        pickupLat: pickupCoords.lat,
        pickupLng: pickupCoords.lng,
        dropLat: dropCoords.lat,
        dropLng: dropCoords.lng,
      }),
    })
      .then((res) => {
        if (active) setEstimate(res);
      })
      .catch(() => {
        if (active) setEstimate(null);
      })
      .finally(() => {
        if (active) setEstimating(false);
      });
    return () => {
      active = false;
    };
  }, [apiVehicle, parcelWeight, pickupCoords.lat, pickupCoords.lng, dropCoords.lat, dropCoords.lng]);

  useEffect(() => {
    if (!searchOpen || searchQuery.trim().length < 2) {
      setPredictions([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingPlaces(true);
      try {
        const results = await apiRequest<PlacePrediction[]>(
          `/api/v1/places/autocomplete?q=${encodeURIComponent(searchQuery.trim())}&lat=${pickupCoords.lat}&lng=${pickupCoords.lng}`
        );
        setPredictions(results || []);
      } catch {
        setPredictions([]);
      } finally {
        setSearchingPlaces(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchOpen, searchQuery, pickupCoords.lat, pickupCoords.lng]);

  const handlePickDrop = async (item: PlacePrediction) => {
    setDrop(item.description || item.title);
    if (typeof item.lat === 'number' && typeof item.lng === 'number') {
      setDropCoords({ lat: item.lat, lng: item.lng });
      setSearchOpen(false);
      return;
    }
    try {
      const details = await apiRequest<{ lat: number; lng: number; address: string }>(
        `/api/v1/places/details?placeId=${encodeURIComponent(item.placeId)}`
      );
      setDropCoords({ lat: details.lat, lng: details.lng });
      if (details.address) setDrop(details.address);
    } catch {
      // keep existing coords
    }
    setSearchOpen(false);
  };

  const handleBookParcel = async () => {
    setError('');
    if (senderName.trim().length < 2) {
      setError('Please enter sender name');
      return;
    }
    if (receiverName.trim().length < 2) {
      setError('Please enter receiver name');
      return;
    }
    setBooking(true);
    try {
      const created = await apiRequest<BookedParcel>('/api/v1/parcels', {
        method: 'POST',
        body: JSON.stringify({
          vehicleType: apiVehicle,
          weightBand: parcelWeight,
          parcelType,
          senderName: senderName.trim(),
          senderPhone: senderPhone.trim() || undefined,
          receiverName: receiverName.trim(),
          receiverPhone: receiverPhone.trim() || undefined,
          pickupAddress: pickup,
          pickupLat: pickupCoords.lat,
          pickupLng: pickupCoords.lng,
          dropAddress: drop,
          dropLat: dropCoords.lat,
          dropLng: dropCoords.lng,
          paymentMethod,
        }),
      });
      setBookedParcel(created);
      onParcelBooked?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to book parcel');
    } finally {
      setBooking(false);
    }
  };

  const getVehicleStartPrice = (v: 'BIKE' | 'AUTO' | 'CAB') => {
    const found = rates.find((r) => r.vehicleType === v);
    return found ? `From ₹${found.minFare}` : '';
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F9FAFB] relative">
      <div className="bg-gradient-to-b from-[#ffae2e] via-[#ffbe4d] to-[#ffa826] px-5 pt-6 pb-8 rounded-b-[32px] shrink-0 shadow-md relative z-10">
        <button
          type="button"
          onClick={() => onNavigate('Home')}
          className="p-2.5 rounded-2xl bg-white/30 hover:bg-white/50 text-gray-900 cursor-pointer transition-colors shadow-2xs"
          aria-label="Back"
        >
          <ArrowLeft size={24} weight="bold" />
        </button>
        <div className="flex items-center justify-between mt-3.5">
          <div className="max-w-[64%]">
            <div className="flex items-center gap-2.5">
              <Package size={28} weight="duotone" className="text-amber-900" />
              <h2 className="font-black text-2xl text-gray-900 tracking-tight">Parcel Delivery</h2>
            </div>
            <p className="text-xs text-gray-800 mt-1.5 leading-snug font-medium">
              Send &amp; deliver your parcels safely and quickly with Bacride.
            </p>
          </div>
          <div className="w-24 h-20 shrink-0 -mr-1 flex items-center justify-center">
            <img src={getAsset('assets/parcel.png')} alt="Parcel" className="max-h-20 max-w-full object-contain drop-shadow-md" />
          </div>
        </div>
      </div>

      {bookedParcel ? (
        <div className="flex-1 min-h-0 p-4 space-y-4 overflow-y-auto thin-scroll">
          <div className="bg-emerald-500 text-white rounded-3xl p-5 shadow-lg text-center space-y-1.5">
            <CheckCircle size={44} weight="fill" className="mx-auto text-emerald-100" />
            <h3 className="text-xl font-black">Parcel Order Confirmed!</h3>
            <p className="text-xs text-emerald-100">
              Booking #{bookedParcel.bookingCode} • {bookedParcel.distanceKm} km
            </p>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-gray-200 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-gray-400">Delivery OTP</span>
                <div className="text-2xl font-black text-[#FFAE2E] tracking-widest">{bookedParcel.deliveryOtp}</div>
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-gray-400">Estimated Fare</span>
                <div className="text-xl font-black text-gray-900">₹{bookedParcel.estimatedFare}</div>
              </div>
            </div>
            <div className="border-t border-gray-100 pt-2.5 text-xs text-gray-600">
              <span className="font-bold text-gray-900">Drop:</span> {bookedParcel.dropAddress}
            </div>
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                setBookedParcel(null);
                onNavigate('Home');
              }}
              className="flex-1 py-3.5 rounded-full border border-gray-300 text-xs font-bold text-gray-800 hover:bg-gray-100 cursor-pointer"
            >
              Back to Home
            </button>
            <button
              type="button"
              onClick={() => {
                setBookedParcel(null);
                onNavigate('History');
              }}
              className="flex-1 py-3.5 rounded-full btn-glass-primary text-xs font-black text-gray-950 cursor-pointer"
            >
              View History
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 px-4 pb-6 pt-3 space-y-3 overflow-y-auto thin-scroll flex flex-col justify-between">
          <div className="space-y-3">
            <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <MapPin size={17} weight="fill" className="text-emerald-600 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] text-gray-400">Pickup Location</div>
                    <div className="text-xs font-semibold text-gray-900 truncate">{pickup}</div>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="w-full text-left px-3.5 py-2.5 flex items-center justify-between hover:bg-amber-50/40 cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <MapPin size={17} weight="fill" className="text-red-500 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] text-gray-400">Drop Location (tap to change)</div>
                    <div className="text-xs font-semibold text-gray-900 truncate">{drop}</div>
                  </div>
                </div>
                <CaretRight size={14} weight="bold" className="text-gray-400 shrink-0" />
              </button>
            </div>

            <div>
              <div className="text-xs font-bold text-gray-800 mb-1.5">Sender &amp; Receiver</div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-white rounded-xl border border-gray-200 p-2.5 flex items-start gap-2">
                  <span className="w-6 h-6 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center shrink-0 mt-0.5">
                    <User size={13} weight="fill" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <span className="text-[10px] text-gray-400 block">Sender</span>
                    <input
                      type="text"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="Sender name"
                      className="w-full text-xs font-bold text-gray-900 focus:outline-none"
                    />
                    <input
                      type="tel"
                      value={senderPhone}
                      onChange={(e) => setSenderPhone(e.target.value)}
                      placeholder="Phone (optional)"
                      className="w-full text-[10px] text-gray-600 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-gray-200 p-2.5 flex items-start gap-2">
                  <span className="w-6 h-6 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center shrink-0 mt-0.5">
                    <User size={13} weight="fill" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <span className="text-[10px] text-gray-400 block">Receiver</span>
                    <input
                      type="text"
                      value={receiverName}
                      onChange={(e) => setReceiverName(e.target.value)}
                      placeholder="Receiver name"
                      className="w-full text-xs font-bold text-gray-900 focus:outline-none"
                    />
                    <input
                      type="tel"
                      value={receiverPhone}
                      onChange={(e) => setReceiverPhone(e.target.value)}
                      placeholder="Receiver phone"
                      className="w-full text-[10px] text-gray-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="bg-white rounded-xl border border-gray-200 p-2.5 flex items-center gap-2">
                <Package size={18} weight="duotone" className="text-amber-700 shrink-0" />
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] text-gray-400 block">Parcel Type</span>
                  <select
                    value={parcelType}
                    onChange={(e) => setParcelType(e.target.value)}
                    className="w-full text-xs font-bold text-gray-900 bg-transparent focus:outline-none cursor-pointer"
                  >
                    <option>Documents</option>
                    <option>Electronics</option>
                    <option>Clothes</option>
                    <option>Fragile</option>
                  </select>
                </div>
              </label>
              <label className="bg-white rounded-xl border border-gray-200 p-2.5 flex items-center gap-2">
                <Scales size={18} weight="duotone" className="text-gray-600 shrink-0" />
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] text-gray-400 block">Weight (Approx.)</span>
                  <select
                    value={parcelWeight}
                    onChange={(e) => setParcelWeight(e.target.value)}
                    className="w-full text-xs font-bold text-gray-900 bg-transparent focus:outline-none cursor-pointer"
                  >
                    <option>Up to 1 kg</option>
                    <option>1 - 2 kg</option>
                    <option>2 - 5 kg</option>
                    <option>5 - 10 kg</option>
                    <option>10+ kg</option>
                  </select>
                </div>
              </label>
            </div>

            <div>
              <div className="text-xs font-bold text-gray-800 mb-1.5">Delivery Vehicle</div>
              <div className="grid grid-cols-3 gap-2.5">
                {([
                  { id: 'Bike' as const, apiId: 'BIKE' as const, cap: 'Up to 5 kg' },
                  { id: 'Auto' as const, apiId: 'AUTO' as const, cap: 'Up to 20 kg' },
                  { id: 'Cab' as const, apiId: 'CAB' as const, cap: 'Up to 50 kg' },
                ]).map((v) => {
                  const active = parcelVehicle === v.id;
                  const priceHint = getVehicleStartPrice(v.apiId);
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setParcelVehicle(v.id)}
                      className={`relative rounded-xl border p-2.5 text-center cursor-pointer ${
                        active ? 'bg-[#FFF8DC] border-[#F59E0B]' : 'bg-white border-gray-200'
                      }`}
                    >
                      {active && (
                        <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#ffae2e] text-[#111318] flex items-center justify-center">
                          <Check size={10} weight="bold" />
                        </span>
                      )}
                      <div className="h-10 flex items-center justify-center mb-1">
                        <img
                          src={getAsset(v.id === 'Bike' ? 'assets/bike.png' : v.id === 'Auto' ? 'assets/auto.png' : 'assets/car.png')}
                          alt={v.id}
                          className="max-h-10 max-w-full object-contain"
                        />
                      </div>
                      <div className="text-xs font-bold text-gray-900">{v.id}</div>
                      <div className="text-[10px] text-gray-500">{priceHint || v.cap}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between bg-white rounded-xl border border-gray-200 px-3.5 py-2.5">
              <div>
                <div className="text-[10px] text-gray-400">Payment Mode</div>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as 'WALLET' | 'CASH' | 'UPI')}
                  className="text-xs font-bold text-gray-900 bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="WALLET">Bacride Wallet</option>
                  <option value="UPI">UPI</option>
                  <option value="CASH">Cash</option>
                </select>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-gray-400">
                  {estimate ? `${estimate.distanceKm} km route` : 'Estimated Fare'}
                </div>
                <div className="text-base font-black text-gray-900">
                  {estimating ? '...' : estimate ? `₹${estimate.estimatedFare}` : '--'}
                </div>
              </div>
            </div>

            {error && (
              <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {error}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={booking}
            onClick={handleBookParcel}
            className="w-full py-3.5 rounded-full btn-glass-primary font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
          >
            <span>
              {booking
                ? 'Booking Parcel...'
                : estimate
                ? `Book Parcel • ₹${estimate.estimatedFare}`
                : 'Book Parcel'}
            </span>
            <ArrowRight size={15} weight="bold" />
          </button>
        </div>
      )}

      {searchOpen && (
        <div className="absolute inset-0 z-50 bg-white flex flex-col">
          <div className="bg-gradient-to-b from-[#ffae2e] to-[#ffbe4d] px-4 pt-6 pb-4 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="px-3 py-1.5 rounded-full bg-white/70 text-xs font-bold text-gray-900 cursor-pointer"
              >
                Close
              </button>
              <span className="text-sm font-black text-gray-900">Select Parcel Drop</span>
              <span className="w-12" />
            </div>
            <div className="bg-white rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 border border-amber-300 shadow-xs">
              <MagnifyingGlass size={18} weight="bold" className="text-amber-600 shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search drop location..."
                className="flex-1 text-xs font-semibold text-gray-900 focus:outline-none"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            {searchingPlaces && <div className="text-xs text-gray-500 text-center py-4">Searching places...</div>}
            {!searchingPlaces && predictions.length === 0 && searchQuery.trim().length >= 2 && (
              <div className="text-xs text-gray-500 text-center py-4">No matching places found</div>
            )}
            {predictions.map((item) => (
              <button
                key={item.placeId}
                type="button"
                onClick={() => handlePickDrop(item)}
                className="w-full text-left p-3 rounded-xl border border-gray-200 hover:bg-amber-50/50 flex items-start gap-2.5 cursor-pointer"
              >
                <MapPin size={17} weight="fill" className="text-amber-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-gray-900 truncate">{item.title}</div>
                  <div className="text-[11px] text-gray-500 truncate">{item.subtitle}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
