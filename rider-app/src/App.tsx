import React, { useState } from 'react';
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
import { INITIAL_WALLET_TRANSACTIONS, WalletScreen, type WalletTransaction } from './screens/WalletScreen';

export function App() {
  const [route, setRoute] = useState<RiderRouteName>('Splash');
  const [walletBalance, setWalletBalance] = useState(2480);
  const [transactions, setTransactions] = useState<WalletTransaction[]>(INITIAL_WALLET_TRANSACTIONS);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleWithdraw = (amt: number) => {
    setWalletBalance((b) => Math.max(0, b - amt));
    const now = new Date();
    const formattedTime = now.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }) + ' • ' + now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    setTransactions((prev) => [
      {
        id: `tx-${Date.now()}`,
        title: 'Bank Withdrawal',
        timestamp: formattedTime,
        amount: amt,
        type: 'debit',
        category: 'withdraw',
      },
      ...prev,
    ]);
  };

  return (
    <MobileAppShell>
      {route === 'Splash' && <SplashScreen onNavigate={setRoute} />}
      {route === 'Login' && <LoginScreen onNavigate={setRoute} />}
      {route === 'Kyc' && <KycScreen onNavigate={setRoute} />}
      {route === 'Home' && (
        <HomeScreen
          onNavigate={setRoute}
          onOpenMenu={() => setDrawerOpen(true)}
          walletBalance={walletBalance}
        />
      )}
      {route === 'SelectTripType' && <SelectTripTypeScreen onNavigate={setRoute} />}
      {route === 'IncomingRequest' && <IncomingRequestScreen onNavigate={setRoute} />}
      {route === 'OnTrip' && <OnTripScreen onNavigate={setRoute} />}
      {route === 'Earnings' && (
        <EarningsScreen
          onNavigate={setRoute}
          walletBalance={walletBalance}
          onWithdraw={handleWithdraw}
        />
      )}
      {route === 'Wallet' && (
        <WalletScreen
          onNavigate={setRoute}
          walletBalance={walletBalance}
          transactions={transactions}
          onWithdraw={handleWithdraw}
        />
      )}
      {route === 'History' && <RiderHistoryScreen onNavigate={setRoute} />}
      {route === 'Support' && <RiderSupportScreen onNavigate={setRoute} />}

      <RiderDrawer
        open={drawerOpen}
        activeRoute={route}
        walletBalance={walletBalance}
        onClose={() => setDrawerOpen(false)}
        onNavigate={setRoute}
      />
    </MobileAppShell>
  );
}

export default App;
