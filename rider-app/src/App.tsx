import React, { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { MobileAppShell } from './components/MobileAppShell';
import { RiderDrawer } from './components/RiderDrawer';
import type { RiderRouteName } from './navigation/types';
import { EarningsScreen } from './screens/EarningsScreen';
import { HomeScreen } from './screens/HomeScreen';
import { IncomingRequestScreen } from './screens/IncomingRequestScreen';
import { KycScreen } from './screens/KycScreen';
import { LoginScreen } from './screens/LoginScreen';
import { OnTripScreen } from './screens/OnTripScreen';
import { RiderHistoryScreen, RiderSupportScreen } from './screens/SecondaryScreens';
import { SelectTripTypeScreen } from './screens/SelectTripTypeScreen';
import { SplashScreen } from './screens/SplashScreen';
import { WalletScreen, type WalletTransaction } from './screens/WalletScreen';
import {
  API_BASE_URL,
  apiRequest,
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  updateStoredUser,
  type RiderUser,
} from './services/api';
import type {
  ActiveRiderTrip,
  DailyEarningsSummary,
  RiderProfileData,
  TripOfferData,
} from './types/rider';

interface WalletApiResponse {
  balance: number;
  companyDebt?: number;
  transactions: {
    id: string;
    title: string;
    subtitle: string;
    amount: number;
    type: 'CREDIT' | 'DEBIT';
    category: string;
    createdAt: string;
  }[];
}

function mapTxCategory(cat: string): WalletTransaction['category'] {
  const c = (cat || '').toUpperCase();
  if (c === 'PARCEL') return 'parcel';
  if (c === 'WITHDRAWAL') return 'withdraw';
  if (c === 'BONUS') return 'bonus';
  return 'ride';
}

export function App() {
  const [route, setRoute] = useState<RiderRouteName>('Splash');
  const [user, setUser] = useState<RiderUser | null>(() => getStoredUser());
  const [profile, setProfile] = useState<RiderProfileData | null>(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const [companyDebt, setCompanyDebt] = useState(0);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [todayEarnings, setTodayEarnings] = useState<DailyEarningsSummary | null>(null);
  const [offers, setOffers] = useState<TripOfferData[]>([]);
  const [declinedIds, setDeclinedIds] = useState<string[]>([]);
  const [activeTrip, setActiveTrip] = useState<ActiveRiderTrip | null>(null);
  const [riderCoords, setRiderCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [togglingOnline, setTogglingOnline] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  const hydrateRiderData = useCallback(async () => {
    if (!getStoredToken()) return;
    try {
      const [me, prof, wallet, earnings, active] = await Promise.all([
        apiRequest<RiderUser>('/api/v1/auth/me'),
        apiRequest<RiderProfileData>('/api/v1/rider/profile'),
        apiRequest<WalletApiResponse>('/api/v1/wallet'),
        apiRequest<DailyEarningsSummary>('/api/v1/rider/earnings?period=Daily'),
        apiRequest<ActiveRiderTrip | null>('/api/v1/rider/trips/active'),
      ]);

      setUser(me);
      updateStoredUser(me);
      setProfile(prof);
      setWalletBalance(wallet.balance);
      setCompanyDebt(Number(wallet.companyDebt ?? 0));
      setTransactions(
        (wallet.transactions || []).map((tx) => ({
          id: tx.id,
          title: tx.title,
          timestamp: new Date(tx.createdAt).toLocaleString(),
          amount: Number(tx.amount),
          type: tx.type === 'CREDIT' ? 'credit' : 'debit',
          category: mapTxCategory(tx.category),
        }))
      );
      setTodayEarnings(earnings);
      if (active) setActiveTrip(active);
    } catch {
      clearAuthSession();
      setUser(null);
      setRoute('Login');
    }
  }, []);

  useEffect(() => {
    if (getStoredToken()) {
      void hydrateRiderData();
    }
  }, [hydrateRiderData]);

  // Browser GPS tracking for rider position
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setRiderCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setRiderCoords({ lat: 17.4435, lng: 78.3772 });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setRiderCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => undefined,
      { enableHighAccuracy: true, maximumAge: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // Periodic GPS broadcast when online or on an active trip
  useEffect(() => {
    if (!getStoredToken() || !riderCoords) return;
    if (!profile?.isOnline && !activeTrip) return;

    const sendLocation = () => {
      apiRequest('/api/v1/rider/location', {
        method: 'POST',
        body: JSON.stringify({
          lat: riderCoords.lat,
          lng: riderCoords.lng,
          heading: 0,
          activeRideId: activeTrip?.id,
        }),
      }).catch(() => undefined);
    };

    sendLocation();
    const timer = window.setInterval(sendLocation, activeTrip ? 4000 : 8000);
    return () => window.clearInterval(timer);
  }, [profile?.isOnline, activeTrip?.id, riderCoords?.lat, riderCoords?.lng]);

  // Socket.IO connection for live trip offers
  useEffect(() => {
    const token = getStoredToken();
    if (!token || !user?.id) return;

    const socket = io(API_BASE_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('trip:offer', (offer: TripOfferData) => {
      if (declinedIds.includes(offer.rideId)) return;
      setOffers((prev) => {
        if (prev.some((o) => o.rideId === offer.rideId)) return prev;
        return [offer, ...prev];
      });
      setRoute((curr) => (curr === 'OnTrip' ? curr : 'IncomingRequest'));
    });

    socket.on('ride:status', (payload: { rideId: string; status: string }) => {
      if (payload.status !== 'SEARCHING') {
        setOffers((prev) => prev.filter((o) => o.rideId !== payload.rideId));
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user?.id, declinedIds]);

  // Auto-poll nearby SEARCHING rides when Online so incoming rides pop up instantly
  useEffect(() => {
    if (!getStoredToken() || !profile?.isOnline || activeTrip) return;

    const checkNearby = async () => {
      try {
        const res = await apiRequest<{
          rides: {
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
          }[];
        }>('/api/v1/rider/requests/nearby');

        const fresh: TripOfferData[] = (res.rides || [])
          .filter((r) => !declinedIds.includes(r.id))
          .map((r) => ({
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

        setOffers(fresh);
        if (fresh.length > 0) {
          setRoute((curr) => (curr === 'Home' ? 'IncomingRequest' : curr));
        }
      } catch {
        // ignore transient poll error
      }
    };

    void checkNearby();
    const timer = window.setInterval(() => void checkNearby(), 4000);
    return () => window.clearInterval(timer);
  }, [profile?.isOnline, activeTrip?.id, declinedIds]);

  const handleAuthSuccess = async (authedUser: RiderUser, isNewRegistration?: boolean) => {
    setUser(authedUser);
    setRoute(isNewRegistration ? 'Kyc' : 'Home');
    await hydrateRiderData();
  };

  const handleDismissApprovalBanner = async () => {
    setProfile((prev) => (prev ? { ...prev, approvalBannerDismissed: true } : prev));
    try {
      const updated = await apiRequest<RiderProfileData>('/api/v1/rider/approval-banner/dismiss', {
        method: 'POST',
      });
      setProfile(updated);
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    try {
      await apiRequest('/api/v1/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    clearAuthSession();
    setUser(null);
    setProfile(null);
    setWalletBalance(0);
    setTransactions([]);
    setOffers([]);
    setActiveTrip(null);
    setRoute('Login');
  };

  const handleToggleOnline = async (nextOnline: boolean) => {
    setTogglingOnline(true);
    try {
      const updated = await apiRequest<RiderProfileData>('/api/v1/rider/availability', {
        method: 'PATCH',
        body: JSON.stringify({
          isOnline: nextOnline,
          lat: riderCoords?.lat ?? 17.4435,
          lng: riderCoords?.lng ?? 78.3772,
        }),
      });
      setProfile(updated);
    } finally {
      setTogglingOnline(false);
    }
  };

  const handleWithdraw = async (
    amount: number,
    method: 'UPI' | 'BANK',
    destination: string
  ) => {
    await apiRequest('/api/v1/rider/payouts/request', {
      method: 'POST',
      body: JSON.stringify({ amount, method, destination }),
    });
    await hydrateRiderData();
  };

  return (
    <MobileAppShell>
      {route === 'Splash' && <SplashScreen onNavigate={setRoute} />}
      {route === 'Login' && (
        <LoginScreen onNavigate={setRoute} onAuthSuccess={handleAuthSuccess} />
      )}
      {route === 'Kyc' && (
        <KycScreen
          onNavigate={setRoute}
          user={user}
          profile={profile}
          onProfileUpdated={setProfile}
          onUserUpdated={(u) => {
            setUser(u);
            updateStoredUser(u);
          }}
          onLogout={handleLogout}
        />
      )}
      {route === 'Home' && (
        <HomeScreen
          onNavigate={setRoute}
          onOpenMenu={() => setDrawerOpen(true)}
          walletBalance={walletBalance}
          companyDebt={companyDebt}
          userName={user?.name || undefined}
          profile={profile}
          todayEarnings={todayEarnings}
          pendingOffersCount={offers.length}
          hasActiveTrip={Boolean(activeTrip)}
          onToggleOnline={handleToggleOnline}
          onDismissApprovalBanner={handleDismissApprovalBanner}
          togglingOnline={togglingOnline}
          riderCoords={riderCoords}
        />
      )}
      {route === 'SelectTripType' && (
        <SelectTripTypeScreen
          onNavigate={setRoute}
          profile={profile}
          onProfileUpdated={setProfile}
        />
      )}
      {route === 'IncomingRequest' && (
        <IncomingRequestScreen
          onNavigate={setRoute}
          offers={offers}
          riderCoords={riderCoords}
          onSyncOffers={setOffers}
          onDeclineOffer={(rideId) => {
            setDeclinedIds((prev) => (prev.includes(rideId) ? prev : [...prev, rideId]));
            setOffers((prev) => prev.filter((o) => o.rideId !== rideId));
          }}
          onTripAccepted={(trip) => {
            setOffers((prev) => prev.filter((o) => o.rideId !== trip.id));
            setActiveTrip(trip);
          }}
        />
      )}
      {route === 'OnTrip' && (
        <OnTripScreen
          onNavigate={setRoute}
          activeTrip={activeTrip}
          riderCoords={riderCoords}
          vehicleType={profile?.vehicleType}
          onTripUpdated={setActiveTrip}
          onTripCompleted={() => {
            setActiveTrip(null);
            void hydrateRiderData();
          }}
        />
      )}
      {route === 'Earnings' && (
        <EarningsScreen
          onNavigate={setRoute}
          walletBalance={walletBalance}
          transactions={transactions}
          onWithdraw={handleWithdraw}
        />
      )}
      {route === 'Wallet' && (
        <WalletScreen
          onNavigate={setRoute}
          walletBalance={walletBalance}
          companyDebt={companyDebt}
          transactions={transactions}
          defaultUpiId={profile?.upiId || ''}
          onWithdraw={handleWithdraw}
        />
      )}
      {route === 'History' && <RiderHistoryScreen onNavigate={setRoute} />}
      {route === 'Support' && <RiderSupportScreen onNavigate={setRoute} />}

      <RiderDrawer
        open={drawerOpen}
        activeRoute={route}
        walletBalance={walletBalance}
        userName={user?.name || undefined}
        vehicleNumber={profile?.vehicleNumber || undefined}
        rating={profile?.rating ?? 5.0}
        kycStatus={profile?.kycStatus || 'PENDING'}
        onClose={() => setDrawerOpen(false)}
        onNavigate={setRoute}
        onLogout={handleLogout}
      />
    </MobileAppShell>
  );
}

export default App;
