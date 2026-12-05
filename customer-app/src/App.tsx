import React, { useCallback, useEffect, useState } from 'react';
import { CustomerBottomNav, type CustomerNavTab } from './components/BottomNav';
import { CustomerDrawer } from './components/CustomerDrawer';
import { MobileAppShell } from './components/MobileAppShell';
import type { CustomerRouteName } from './navigation/types';
import { AccountScreen } from './screens/AccountScreen';
import { AutoPoolScreen } from './screens/AutoPoolScreen';
import { ChooseRideScreen, type ActiveRideData } from './screens/ChooseRideScreen';
import { HomeScreen } from './screens/HomeScreen';
import { LoginScreen } from './screens/LoginScreen';
import { ParcelScreen } from './screens/ParcelScreen';
import { HistoryScreen, NotificationsScreen, SavedPlacesScreen, SupportScreen } from './screens/SecondaryScreens';
import { SplashScreen } from './screens/SplashScreen';
import { TrackingScreen } from './screens/TrackingScreen';
import { WalletScreen, type WalletTransaction } from './screens/WalletScreen';
import {
  apiRequest,
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  updateStoredUser,
  type CustomerUser,
} from './services/api';

export interface RideHistoryItem {
  id: string;
  bookingCode: string;
  vehicleType: string;
  pickupAddress: string;
  dropAddress: string;
  estimatedFare: number;
  status: string;
  createdAt: string;
}

export interface ParcelHistoryItem {
  id: string;
  trackingCode: string;
  parcelType: string;
  weightBand: string;
  pickupAddress: string;
  dropAddress: string;
  fare: number;
  status: string;
  createdAt: string;
}

export interface SavedPlaceItem {
  id: string;
  label: string;
  address: string;
  lat: number;
  lng: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  body?: string | null;
  isUnread: boolean;
  createdAt: string;
}

export function App() {
  const [user, setUser] = useState<CustomerUser | null>(() => getStoredUser());
  const [route, setRoute] = useState<CustomerRouteName>(() =>
    getStoredToken() && getStoredUser() ? 'Home' : 'Splash'
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedRide, setSelectedRide] = useState('bike');
  const [selectedCategory, setSelectedCategory] = useState<'Bike' | 'Auto' | 'Cab'>('Bike');
  const [parcelVehicle, setParcelVehicle] = useState<'Bike' | 'Auto' | 'Cab'>('Bike');
  const [pickup, setPickup] = useState('Madhapur, Hyderabad');
  const [drop, setDrop] = useState('Gachibowli Circle, Hyderabad');
  const [pickupCoords, setPickupCoords] = useState({ lat: 17.4435, lng: 78.3772 });
  const [dropCoords, setDropCoords] = useState({ lat: 17.4401, lng: 78.3489 });
  const [walletBalance, setWalletBalance] = useState(0);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [rides, setRides] = useState<RideHistoryItem[]>([]);
  const [parcels, setParcels] = useState<ParcelHistoryItem[]>([]);
  const [savedPlaces, setSavedPlaces] = useState<SavedPlaceItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [activeRide, setActiveRide] = useState<ActiveRideData | null>(null);

  const hydrateUserData = useCallback(async () => {
    if (!getStoredToken()) return;
    try {
      const [me, wallet, rideHist, parcelHist, places, notifs, currentActiveRide] = await Promise.all([
        apiRequest<CustomerUser>('/api/v1/auth/me'),
        apiRequest<{
          balance: number;
          transactions: {
            id: string;
            title: string;
            subtitle: string;
            amount: number;
            type: 'CREDIT' | 'DEBIT';
            createdAt: string;
          }[];
        }>('/api/v1/wallet'),
        apiRequest<RideHistoryItem[]>('/api/v1/rides/history'),
        apiRequest<ParcelHistoryItem[]>('/api/v1/parcels/history'),
        apiRequest<SavedPlaceItem[]>('/api/v1/places/saved'),
        apiRequest<{ unreadCount: number; items: NotificationItem[] }>('/api/v1/notifications'),
        apiRequest<ActiveRideData | null>('/api/v1/rides/active'),
      ]);

      setUser(me);
      updateStoredUser(me);
      setWalletBalance(wallet.balance);
      setTransactions(
        wallet.transactions.map((t) => ({
          id: t.id,
          title: t.title,
          subtitle: t.subtitle,
          amount: t.amount,
          type: t.type === 'CREDIT' ? 'credit' : 'debit',
          date: new Date(t.createdAt).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
          }),
        }))
      );
      setRides(rideHist);
      setParcels(parcelHist);
      setSavedPlaces(places);
      setNotifications(notifs.items);
      setActiveRide(currentActiveRide);
    } catch {
      // Token expired or invalid
      clearAuthSession();
      setUser(null);
      setRoute('Login');
    }
  }, []);

  useEffect(() => {
    if (getStoredToken()) {
      void hydrateUserData();
    }
  }, [hydrateUserData]);

  const getActiveTab = (currentRoute: CustomerRouteName): CustomerNavTab => {
    if (currentRoute === 'Parcel') return 'Parcel';
    if (currentRoute === 'AutoPool') return 'AutoPool';
    if (
      currentRoute === 'Account' ||
      currentRoute === 'History' ||
      currentRoute === 'SavedPlaces' ||
      currentRoute === 'Support' ||
      currentRoute === 'Wallet'
    ) {
      return 'Profile';
    }
    return 'Ride';
  };

  const activeNavTab = getActiveTab(route);

  const navigate = (next: CustomerRouteName) => {
    setRoute(next);
  };

  const handleBottomTab = (_tab: CustomerNavTab, targetRoute: CustomerRouteName) => {
    setRoute(targetRoute);
  };

  const handleAuthSuccess = async (authedUser: CustomerUser) => {
    setUser(authedUser);
    setRoute('Home');
    await hydrateUserData();
  };

  const handleLogout = async () => {
    try {
      await apiRequest('/api/v1/auth/logout', { method: 'POST' });
    } catch {
      // ignore network error on logout
    }
    clearAuthSession();
    setUser(null);
    setWalletBalance(0);
    setTransactions([]);
    setRides([]);
    setParcels([]);
    setSavedPlaces([]);
    setNotifications([]);
    setRoute('Login');
  };

  const handleUpdateProfile = async (updates: { name: string; phone?: string }) => {
    const updated = await apiRequest<CustomerUser>('/api/v1/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    setUser((prev) => {
      const merged = { ...(prev || {}), ...updated };
      updateStoredUser(merged);
      return merged;
    });
  };

  const handleAddMoney = async (amount: number, method: 'UPI' | 'CARD' | 'NETBANKING' = 'UPI') => {
    try {
      const res = await apiRequest<{
        balance: number;
        transaction: { id: string; title: string; subtitle: string; amount: number; type: 'CREDIT' | 'DEBIT'; createdAt: string };
      }>('/api/v1/wallet/topup', {
        method: 'POST',
        body: JSON.stringify({ amount, method }),
      });
      setWalletBalance(res.balance);
      setTransactions((prev) => [
        {
          id: res.transaction.id,
          title: res.transaction.title,
          subtitle: res.transaction.subtitle,
          amount: res.transaction.amount,
          type: 'credit',
          date: 'Just now',
        },
        ...prev,
      ]);
    } catch {
      // fallback ignored
    }
  };

  const handleAddSavedPlace = async (address: string) => {
    const created = await apiRequest<SavedPlaceItem>('/api/v1/places/saved', {
      method: 'POST',
      body: JSON.stringify({
        label: 'Favourite',
        address,
        lat: 17.4435,
        lng: 78.3772,
      }),
    });
    setSavedPlaces((prev) => [...prev, created]);
  };

  const swapLocations = () => {
    const prevPickup = pickup;
    const prevPickupCoords = pickupCoords;
    setPickup(drop);
    setPickupCoords(dropCoords);
    setDrop(prevPickup);
    setDropCoords(prevPickupCoords);
  };

  const showBottomNav = route !== 'Splash' && route !== 'Login';

  return (
    <MobileAppShell>
      {route === 'Splash' && <SplashScreen onNavigate={navigate} />}
      {route === 'Login' && (
        <LoginScreen onNavigate={navigate} onAuthSuccess={handleAuthSuccess} />
      )}
      {route === 'Home' && (
        <HomeScreen
          onNavigate={navigate}
          onOpenMenu={() => setDrawerOpen(true)}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          pickup={pickup}
          setPickup={setPickup}
          drop={drop}
          setDrop={setDrop}
          pickupCoords={pickupCoords}
          setPickupCoords={setPickupCoords}
          setDropCoords={setDropCoords}
          isFirstRide={rides.length === 0}
          userName={user?.name || undefined}
        />
      )}
      {route === 'ChooseRide' && (
        <ChooseRideScreen
          onNavigate={navigate}
          selectedRide={selectedRide}
          setSelectedRide={setSelectedRide}
          pickup={pickup}
          drop={drop}
          pickupCoords={pickupCoords}
          dropCoords={dropCoords}
          onSwapLocations={swapLocations}
          onRideBooked={(ride) => setActiveRide(ride)}
        />
      )}
      {route === 'Parcel' && (
        <ParcelScreen
          onNavigate={navigate}
          parcelVehicle={parcelVehicle}
          setParcelVehicle={setParcelVehicle}
          pickup={pickup}
          drop={drop}
          pickupCoords={pickupCoords}
          dropCoords={dropCoords}
          setDrop={setDrop}
          setDropCoords={setDropCoords}
          userName={user?.name || undefined}
          userPhone={user?.phone || undefined}
          onParcelBooked={() => void hydrateUserData()}
        />
      )}
      {route === 'AutoPool' && <AutoPoolScreen onNavigate={navigate} />}
      {route === 'Tracking' && (
        <TrackingScreen
          onNavigate={navigate}
          activeRide={activeRide}
          onRideEnded={() => {
            setActiveRide(null);
            void hydrateUserData();
          }}
        />
      )}
      {route === 'Wallet' && (
        <WalletScreen
          onNavigate={navigate}
          walletBalance={walletBalance}
          transactions={transactions}
          onAddMoney={(amt, m) => handleAddMoney(amt, (m as 'UPI' | 'CARD' | 'NETBANKING') || 'UPI')}
        />
      )}
      {route === 'Account' && (
        <AccountScreen
          onNavigate={navigate}
          user={user}
          walletBalance={walletBalance}
          onAddMoney={(amt) => handleAddMoney(amt, 'UPI')}
          onUpdateProfile={handleUpdateProfile}
          onLogout={handleLogout}
        />
      )}
      {route === 'History' && (
        <HistoryScreen onNavigate={navigate} rides={rides} parcels={parcels} />
      )}
      {route === 'SavedPlaces' && (
        <SavedPlacesScreen
          onNavigate={navigate}
          places={savedPlaces}
          onAddPlace={handleAddSavedPlace}
        />
      )}
      {route === 'Support' && <SupportScreen onNavigate={navigate} />}
      {route === 'Notifications' && (
        <NotificationsScreen onNavigate={navigate} notifications={notifications} />
      )}

      {showBottomNav && <CustomerBottomNav activeTab={activeNavTab} onSelectTab={handleBottomTab} />}

      <CustomerDrawer
        open={drawerOpen}
        activeRoute={route}
        user={user}
        walletBalance={walletBalance}
        onClose={() => setDrawerOpen(false)}
        onNavigate={navigate}
        onLogout={handleLogout}
      />
    </MobileAppShell>
  );
}

export default App;
