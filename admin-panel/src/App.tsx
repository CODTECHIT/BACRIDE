import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import {
  ArrowClockwise,
  Broadcast,
  CarProfile,
  Check,
  CurrencyInr,
  Eye,
  Headset,
  List,
  MagnifyingGlass,
  NavigationArrow,
  ShieldCheck,
  SignOut,
  Siren,
  SquaresFour,
  UserCheck,
  Users,
  Wallet,
  X,
} from '@phosphor-icons/react';
import { AdminLoginScreen } from './components/AdminLoginScreen';
import { AdminCityMap } from './components/AdminCityMap';
import { BacrideBadgeLogo } from './components/BacrideIcons';
import {
  API_BASE_URL,
  apiRequest,
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  type AdminUser,
} from './services/api';

type AdminSectionId =
  | 'dashboard'
  | 'users'
  | 'partners'
  | 'kyc'
  | 'rides'
  | 'tracking'
  | 'finance'
  | 'support'
  | 'sos';

interface DashboardStats {
  totalUsers: number;
  totalRiders: number;
  totalRides: number;
  activeRides: number;
  cancelledRides: number;
  revenue: number;
}

interface AdminCustomerItem {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  status: string;
  createdAt: string;
  wallet?: { balance: number | string } | null;
  _count?: { customerRides: number; customerParcels: number };
}

interface AdminRideItem {
  id: string;
  bookingCode: string;
  vehicleType: string;
  status: string;
  pickupAddress: string;
  dropAddress: string;
  distanceKm: number;
  estimatedFare: number | string;
  finalFare?: number | string | null;
  createdAt: string;
  customer?: { id: string; name: string | null; email: string | null; phone: string | null } | null;
  rider?: { id: string; name: string | null; phone: string | null } | null;
}

interface KycDocumentItem {
  id: string;
  docType: string;
  s3Key: string;
  status: string;
  imageUrl?: string | null;
}

interface RiderKycProfile {
  id: string;
  userId: string;
  vehicleType: string;
  vehicleNumber: string | null;
  vehicleModel: string | null;
  kycStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  isOnline: boolean;
  rating: number;
  totalTrips: number;
  ifscCode?: string | null;
  bankName?: string | null;
  branchName?: string | null;
  bankAccount?: string | null;
  accountHolderName?: string | null;
  nomineeName?: string | null;
  nomineeRelation?: string | null;
  nomineePhone?: string | null;
  onboardingSubmitted?: boolean;
  user: {
    id: string;
    name: string | null;
    phone: string | null;
    email: string | null;
    createdAt?: string;
  };
  documents: KycDocumentItem[];
}

interface AdminPayoutItem {
  id: string;
  amount: number | string;
  method: string;
  destination: string;
  status: 'PENDING' | 'PROCESSED' | 'FAILED';
  createdAt: string;
  riderProfile?: {
    user?: { id: string; name: string | null; phone: string | null };
  };
}

interface AdminTicketItem {
  id: string;
  ticketCode: string;
  category: string;
  subject: string;
  description: string;
  status: string;
  createdAt: string;
  user?: { name: string | null; email: string | null; phone: string | null; role: string };
}

interface AdminSosItem {
  id: string;
  status: string;
  notes?: string | null;
  lat: number;
  lng: number;
  createdAt: string;
  user?: { name: string | null; phone: string | null; email: string | null };
  ride?: { bookingCode: string; pickupAddress: string; dropAddress: string } | null;
}

const SIDEBAR_ITEMS: { id: AdminSectionId; label: string; icon: React.ElementType }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: SquaresFour },
  { id: 'kyc', label: 'Rider KYC & Profiles', icon: ShieldCheck },
  { id: 'partners', label: 'All Riders', icon: UserCheck },
  { id: 'users', label: 'Customer Users', icon: Users },
  { id: 'rides', label: 'Rides & Status', icon: CarProfile },
  { id: 'tracking', label: 'Live Map', icon: NavigationArrow },
  { id: 'finance', label: 'Payouts', icon: Wallet },
  { id: 'support', label: 'Support Tickets', icon: Headset },
  { id: 'sos', label: 'SOS Alerts', icon: Siren },
];

export function App() {
  const [adminUser, setAdminUser] = useState<AdminUser | null>(() => getStoredUser());
  const [section, setSection] = useState<AdminSectionId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [users, setUsers] = useState<AdminCustomerItem[]>([]);
  const [rides, setRides] = useState<AdminRideItem[]>([]);
  const [kycProfiles, setKycProfiles] = useState<RiderKycProfile[]>([]);
  const [payouts, setPayouts] = useState<AdminPayoutItem[]>([]);
  const [tickets, setTickets] = useState<AdminTicketItem[]>([]);
  const [sosAlerts, setSosAlerts] = useState<AdminSosItem[]>([]);

  const [kycTab, setKycTab] = useState<'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');
  const [selectedRider, setSelectedRider] = useState<RiderKycProfile | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [previewImage, setPreviewImage] = useState<{ label: string; url: string } | null>(null);

  const loadAllAdminData = useCallback(async () => {
    if (!getStoredToken()) return;
    setLoading(true);
    try {
      const [dash, userList, rideList, kycList, payoutList, ticketList, sosList] =
        await Promise.all([
          apiRequest<DashboardStats>('/api/v1/admin/dashboard'),
          apiRequest<AdminCustomerItem[]>('/api/v1/admin/users'),
          apiRequest<AdminRideItem[]>('/api/v1/admin/rides'),
          apiRequest<RiderKycProfile[]>('/api/v1/admin/kyc'),
          apiRequest<AdminPayoutItem[]>('/api/v1/admin/payouts'),
          apiRequest<AdminTicketItem[]>('/api/v1/admin/tickets'),
          apiRequest<AdminSosItem[]>('/api/v1/admin/sos'),
        ]);
      setStats(dash);
      setUsers(userList || []);
      setRides(rideList || []);
      setKycProfiles(kycList || []);
      setPayouts(payoutList || []);
      setTickets(ticketList || []);
      setSosAlerts(sosList || []);
    } catch {
      // ignore if token expired
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (adminUser && getStoredToken()) {
      void loadAllAdminData();
    }
  }, [adminUser?.id, loadAllAdminData]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token || !adminUser) return;
    const socket = io(API_BASE_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    const refresh = () => void loadAllAdminData();
    socket.on('ride:new', refresh);
    socket.on('ride:updated', refresh);
    socket.on('ride:completed', refresh);
    socket.on('ride:cancelled', refresh);
    socket.on('kyc:submitted', refresh);
    socket.on('payout:requested', refresh);
    socket.on('sos:alert', refresh);

    return () => {
      socket.disconnect();
    };
  }, [adminUser?.id, loadAllAdminData]);

  const handleLogout = () => {
    clearAuthSession();
    setAdminUser(null);
  };

  const handleKycDecision = async (profileId: string, status: 'APPROVED' | 'REJECTED') => {
    setActionLoading(true);
    try {
      await apiRequest(`/api/v1/admin/kyc/${profileId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadAllAdminData();
      setSelectedRider(null);
    } finally {
      setActionLoading(false);
    }
  };

  const handlePayoutDecision = async (id: string, status: 'PROCESSED' | 'FAILED') => {
    await apiRequest(`/api/v1/admin/payouts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadAllAdminData();
  };

  const handleResolveTicket = async (id: string) => {
    await apiRequest(`/api/v1/admin/tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'RESOLVED' }),
    });
    await loadAllAdminData();
  };

  const handleResolveSos = async (id: string) => {
    await apiRequest(`/api/v1/admin/sos/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'RESOLVED' }),
    });
    await loadAllAdminData();
  };

  const q = searchQuery.trim().toLowerCase();

  const filteredKyc = useMemo(
    () =>
      kycProfiles.filter((p) => {
        const matchTab = p.kycStatus === kycTab;
        const matchQ =
          !q ||
          (p.user.name || '').toLowerCase().includes(q) ||
          (p.user.email || '').toLowerCase().includes(q) ||
          (p.vehicleNumber || '').toLowerCase().includes(q);
        return matchTab && matchQ;
      }),
    [kycProfiles, kycTab, q]
  );

  const filteredUsers = useMemo(
    () =>
      users.filter(
        (u) =>
          !q ||
          (u.name || '').toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q) ||
          (u.phone || '').toLowerCase().includes(q)
      ),
    [users, q]
  );

  const filteredRides = useMemo(
    () =>
      rides.filter(
        (r) =>
          !q ||
          r.bookingCode.toLowerCase().includes(q) ||
          (r.customer?.name || '').toLowerCase().includes(q) ||
          (r.rider?.name || '').toLowerCase().includes(q) ||
          r.status.toLowerCase().includes(q)
      ),
    [rides, q]
  );

  if (!adminUser || !getStoredToken()) {
    return <AdminLoginScreen onLoginSuccess={(u) => setAdminUser(u)} />;
  }

  const pendingKycCount = kycProfiles.filter((p) => p.kycStatus === 'PENDING').length;
  const openSosCount = sosAlerts.filter((s) => s.status !== 'RESOLVED').length;

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex text-[#111318]">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#111318] text-white flex flex-col justify-between transition-transform lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <BacrideBadgeLogo className="w-9 h-7" />
              <div>
                <div className="font-display font-black text-lg text-[#ffae2e] leading-none">
                  Bacride
                </div>
                <div className="text-[10px] text-gray-400 font-semibold mt-0.5">
                  Admin Control Desk
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1 text-gray-400 hover:text-white"
            >
              <X size={18} />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              const badge =
                item.id === 'kyc' && pendingKycCount > 0
                  ? pendingKycCount
                  : item.id === 'sos' && openSosCount > 0
                  ? openSosCount
                  : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-[#ffae2e] text-[#111318]'
                      : 'text-gray-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon size={18} weight={active ? 'fill' : 'duotone'} />
                    <span>{item.label}</span>
                  </span>
                  {badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        active ? 'bg-[#111318] text-white' : 'bg-red-500 text-white'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-2">
          <div className="text-xs font-bold text-gray-300 truncate">{adminUser.name || adminUser.email}</div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2 rounded-xl bg-white/10 hover:bg-red-500/20 text-red-300 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <SignOut size={15} weight="bold" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="bg-white border-b border-gray-200 px-5 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-gray-100 text-gray-700"
            >
              <List size={20} weight="bold" />
            </button>
            <h1 className="font-display text-lg font-extrabold text-gray-900">
              {SIDEBAR_ITEMS.find((i) => i.id === section)?.label || 'Dashboard'}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full border border-gray-200 bg-gray-50 w-64">
              <MagnifyingGlass size={15} className="text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search rider, user, booking..."
                className="flex-1 bg-transparent text-xs font-medium focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => void loadAllAdminData()}
              disabled={loading}
              className="px-3 py-1.5 rounded-full bg-gray-100 hover:bg-gray-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowClockwise size={14} weight="bold" className={loading ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="p-5 space-y-5 flex-1 overflow-y-auto">
          {section === 'dashboard' && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
                {[
                  { label: 'Total Users', value: stats?.totalUsers ?? 0, icon: Users },
                  { label: 'Total Riders', value: stats?.totalRiders ?? 0, icon: UserCheck },
                  { label: 'Total Rides', value: stats?.totalRides ?? 0, icon: CarProfile },
                  { label: 'Active Rides', value: stats?.activeRides ?? 0, icon: Broadcast },
                  { label: 'Pending KYC', value: pendingKycCount, icon: ShieldCheck },
                  { label: 'Revenue', value: `₹${(stats?.revenue ?? 0).toLocaleString('en-IN')}`, icon: CurrencyInr },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div
                      key={kpi.label}
                      className="bg-white rounded-2xl border border-gray-200 p-4 shadow-2xs"
                    >
                      <div className="flex items-center justify-between text-gray-500">
                        <span className="text-[11px] font-bold">{kpi.label}</span>
                        <Icon size={17} weight="duotone" className="text-amber-600" />
                      </div>
                      <div className="font-display text-2xl font-black text-gray-900 mt-1.5">
                        {kpi.value}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-extrabold text-gray-900">
                    Pending Rider KYC Approvals ({pendingKycCount})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSection('kyc')}
                    className="text-xs font-bold text-amber-700 hover:underline cursor-pointer"
                  >
                    View All KYC →
                  </button>
                </div>
                {kycProfiles.filter((p) => p.kycStatus === 'PENDING').length === 0 ? (
                  <div className="text-xs text-gray-500 py-4">No pending rider KYC applications.</div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {kycProfiles
                      .filter((p) => p.kycStatus === 'PENDING')
                      .slice(0, 5)
                      .map((p) => (
                        <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                          <div>
                            <div className="text-xs font-bold text-gray-900">
                              {p.user.name || p.user.email} • {p.vehicleType}
                            </div>
                            <div className="text-[11px] text-gray-500">
                              Plate: {p.vehicleNumber || 'Not set'} • Docs: {p.documents.length} uploaded
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedRider(p)}
                            className="px-3 py-1.5 rounded-full bg-[#ffae2e] text-[#111318] text-xs font-extrabold cursor-pointer"
                          >
                            Review Docs
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
                <h2 className="font-display text-sm font-extrabold text-gray-900">Recent Rides</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 text-gray-500">
                        <th className="py-2 pr-3">Code</th>
                        <th className="py-2 pr-3">Customer</th>
                        <th className="py-2 pr-3">Rider</th>
                        <th className="py-2 pr-3">Vehicle</th>
                        <th className="py-2 pr-3">Fare</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {rides.slice(0, 10).map((r) => (
                        <tr key={r.id}>
                          <td className="py-2.5 pr-3 font-bold">{r.bookingCode}</td>
                          <td className="py-2.5 pr-3">{r.customer?.name || r.customer?.email || '-'}</td>
                          <td className="py-2.5 pr-3">{r.rider?.name || 'Unassigned'}</td>
                          <td className="py-2.5 pr-3">{r.vehicleType}</td>
                          <td className="py-2.5 pr-3 font-bold">₹{Number(r.finalFare ?? r.estimatedFare)}</td>
                          <td className="py-2.5">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800">
                              {r.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {(section === 'kyc' || section === 'partners') && (
            <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-2">
                  {(['PENDING', 'APPROVED', 'REJECTED'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setKycTab(tab)}
                      className={`px-4 py-2 rounded-full text-xs font-extrabold cursor-pointer ${
                        kycTab === tab ? 'bg-[#111318] text-white' : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {tab} ({kycProfiles.filter((p) => p.kycStatus === tab).length})
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-500">
                      <th className="py-2.5 pr-3">Rider</th>
                      <th className="py-2.5 pr-3">Vehicle &amp; Plate</th>
                      <th className="py-2.5 pr-3">Bank / IFSC</th>
                      <th className="py-2.5 pr-3">S3 Docs</th>
                      <th className="py-2.5 pr-3">Status</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredKyc.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 pr-3">
                          <div className="font-bold text-gray-900">{p.user.name || 'Unnamed'}</div>
                          <div className="text-[11px] text-gray-500">{p.user.email || p.user.phone}</div>
                        </td>
                        <td className="py-3 pr-3">
                          <div className="font-bold">{p.vehicleType} • {p.vehicleModel || '-'}</div>
                          <div className="text-[11px] text-gray-500">{p.vehicleNumber || 'No plate'}</div>
                        </td>
                        <td className="py-3 pr-3">
                          <div>{p.bankName || '-'}</div>
                          <div className="text-[11px] text-gray-500">{p.ifscCode || '-'}</div>
                        </td>
                        <td className="py-3 pr-3 font-bold">{p.documents.length} files</td>
                        <td className="py-3 pr-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                              p.kycStatus === 'APPROVED'
                                ? 'bg-emerald-50 text-emerald-700'
                                : p.kycStatus === 'REJECTED'
                                ? 'bg-red-50 text-red-700'
                                : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {p.kycStatus}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedRider(p)}
                            className="px-3 py-1.5 rounded-full bg-[#ffae2e] text-[#111318] font-extrabold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye size={13} weight="bold" />
                            <span>Review</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredKyc.length === 0 && (
                  <div className="text-center py-8 text-xs text-gray-500">
                    No rider profiles in {kycTab} status.
                  </div>
                )}
              </div>
            </div>
          )}

          {section === 'users' && (
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-500">
                      <th className="py-2.5 pr-3">Customer</th>
                      <th className="py-2.5 pr-3">Contact</th>
                      <th className="py-2.5 pr-3">Wallet</th>
                      <th className="py-2.5 pr-3">Rides / Parcels</th>
                      <th className="py-2.5 pr-3">Status</th>
                      <th className="py-2.5">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredUsers.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 pr-3 font-bold text-gray-900">{u.name || 'Customer'}</td>
                        <td className="py-3 pr-3 text-gray-600">{u.email || u.phone || '-'}</td>
                        <td className="py-3 pr-3 font-bold">₹{Number(u.wallet?.balance ?? 0)}</td>
                        <td className="py-3 pr-3">
                          {u._count?.customerRides ?? 0} rides • {u._count?.customerParcels ?? 0} parcels
                        </td>
                        <td className="py-3 pr-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                            {u.status}
                          </span>
                        </td>
                        <td className="py-3 text-gray-500">{new Date(u.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'rides' && (
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-500">
                      <th className="py-2.5 pr-3">Booking</th>
                      <th className="py-2.5 pr-3">Customer</th>
                      <th className="py-2.5 pr-3">Rider</th>
                      <th className="py-2.5 pr-3">Route</th>
                      <th className="py-2.5 pr-3">Distance / Fare</th>
                      <th className="py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredRides.map((r) => (
                      <tr key={r.id}>
                        <td className="py-3 pr-3 font-bold">#{r.bookingCode}</td>
                        <td className="py-3 pr-3">{r.customer?.name || r.customer?.email || '-'}</td>
                        <td className="py-3 pr-3">{r.rider?.name || 'Searching'}</td>
                        <td className="py-3 pr-3 max-w-xs truncate">
                          {r.pickupAddress} → {r.dropAddress}
                        </td>
                        <td className="py-3 pr-3 font-bold">
                          {r.distanceKm} km • ₹{Number(r.finalFare ?? r.estimatedFare)}
                        </td>
                        <td className="py-3">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 text-amber-800">
                            {r.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'tracking' && (
            <div className="bg-white rounded-2xl border border-gray-200 p-4 h-[540px]">
              <AdminCityMap />
            </div>
          )}

          {section === 'finance' && (
            <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
              <h2 className="font-display text-sm font-extrabold text-gray-900">Rider Payout Requests</h2>
              <div className="divide-y divide-gray-100">
                {payouts.length === 0 ? (
                  <div className="text-xs text-gray-500 py-6 text-center">No payout requests yet.</div>
                ) : (
                  payouts.map((p) => (
                    <div key={p.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-bold text-gray-900">
                          {p.riderProfile?.user?.name || 'Partner'} • ₹{Number(p.amount)}
                        </div>
                        <div className="text-[11px] text-gray-500">
                          {p.method} • {p.destination} • {p.status}
                        </div>
                      </div>
                      {p.status === 'PENDING' && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => void handlePayoutDecision(p.id, 'PROCESSED')}
                            className="px-3 py-1.5 rounded-full bg-emerald-600 text-white font-bold cursor-pointer"
                          >
                            Mark Paid
                          </button>
                          <button
                            type="button"
                            onClick={() => void handlePayoutDecision(p.id, 'FAILED')}
                            className="px-3 py-1.5 rounded-full bg-red-50 text-red-700 font-bold cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {section === 'support' && (
            <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
              <h2 className="font-display text-sm font-extrabold text-gray-900">Support Tickets</h2>
              <div className="divide-y divide-gray-100">
                {tickets.length === 0 ? (
                  <div className="text-xs text-gray-500 py-6 text-center">No support tickets.</div>
                ) : (
                  tickets.map((t) => (
                    <div key={t.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-bold text-gray-900">
                          #{t.ticketCode} • {t.subject}
                        </div>
                        <div className="text-[11px] text-gray-600">{t.description}</div>
                        <div className="text-[10px] text-gray-400">
                          {t.user?.name || t.user?.email} ({t.user?.role}) • {t.status}
                        </div>
                      </div>
                      {t.status !== 'RESOLVED' && (
                        <button
                          type="button"
                          onClick={() => void handleResolveTicket(t.id)}
                          className="px-3 py-1.5 rounded-full bg-[#111318] text-white font-bold cursor-pointer shrink-0"
                        >
                          Resolve
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {section === 'sos' && (
            <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
              <h2 className="font-display text-sm font-extrabold text-red-700">Emergency SOS Alerts</h2>
              <div className="divide-y divide-gray-100">
                {sosAlerts.length === 0 ? (
                  <div className="text-xs text-gray-500 py-6 text-center">No SOS alerts.</div>
                ) : (
                  sosAlerts.map((s) => (
                    <div key={s.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-bold text-gray-900">
                          {s.user?.name || s.user?.email || 'User'} • {s.status}
                        </div>
                        <div className="text-[11px] text-gray-600">{s.notes || 'Emergency triggered'}</div>
                        <div className="text-[10px] text-gray-400">
                          GPS: {s.lat}, {s.lng} {s.ride ? `• Ride #${s.ride.bookingCode}` : ''}
                        </div>
                      </div>
                      {s.status !== 'RESOLVED' && (
                        <button
                          type="button"
                          onClick={() => void handleResolveSos(s.id)}
                          className="px-3 py-1.5 rounded-full bg-red-600 text-white font-bold cursor-pointer shrink-0"
                        >
                          Resolve SOS
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Rider KYC & Profile Review Modal */}
      {selectedRider && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="font-display text-lg font-black text-gray-900">
                  Review Rider: {selectedRider.user.name || selectedRider.user.email}
                </h3>
                <p className="text-xs text-gray-500">
                  {selectedRider.user.email} • {selectedRider.user.phone || 'No phone'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRider(null)}
                className="p-1.5 rounded-full bg-gray-100 text-gray-600 cursor-pointer"
              >
                <X size={18} weight="bold" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div className="bg-gray-50 rounded-2xl p-4 space-y-1.5 border border-gray-200">
                <div className="font-extrabold uppercase text-[10px] text-gray-400">Vehicle Details</div>
                <div><span className="text-gray-500">Category:</span> <b>{selectedRider.vehicleType}</b></div>
                <div><span className="text-gray-500">Model:</span> <b>{selectedRider.vehicleModel || '-'}</b></div>
                <div><span className="text-gray-500">License Plate:</span> <b>{selectedRider.vehicleNumber || '-'}</b></div>
                <div><span className="text-gray-500">KYC Status:</span> <b>{selectedRider.kycStatus}</b></div>
              </div>

              <div className="bg-gray-50 rounded-2xl p-4 space-y-1.5 border border-gray-200">
                <div className="font-extrabold uppercase text-[10px] text-gray-400">Bank &amp; Nominee</div>
                <div><span className="text-gray-500">IFSC:</span> <b>{selectedRider.ifscCode || '-'}</b></div>
                <div><span className="text-gray-500">Bank:</span> <b>{selectedRider.bankName || '-'} ({selectedRider.branchName || '-'})</b></div>
                <div><span className="text-gray-500">Account:</span> <b>{selectedRider.bankAccount || '-'}</b> ({selectedRider.accountHolderName || '-'})</div>
                <div><span className="text-gray-500">Nominee:</span> <b>{selectedRider.nomineeName || '-'} ({selectedRider.nomineeRelation || '-'}) • {selectedRider.nomineePhone || '-'}</b></div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-extrabold uppercase text-gray-500">
                Uploaded S3 KYC Documents ({selectedRider.documents.length})
              </div>
              {selectedRider.documents.length === 0 ? (
                <div className="text-xs text-red-600 bg-red-50 rounded-xl p-3">
                  No documents uploaded to S3 yet.
                </div>
              ) : (
                <div className="grid sm:grid-cols-3 gap-3">
                  {selectedRider.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="rounded-2xl border border-gray-200 overflow-hidden bg-gray-50 flex flex-col"
                    >
                      {doc.imageUrl ? (
                        <button
                          type="button"
                          onClick={() => setPreviewImage({ label: doc.docType, url: doc.imageUrl! })}
                          className="h-36 w-full overflow-hidden bg-gray-200 cursor-pointer"
                        >
                          <img
                            src={doc.imageUrl}
                            alt={doc.docType}
                            className="w-full h-full object-cover hover:scale-105 transition-transform"
                          />
                        </button>
                      ) : (
                        <div className="h-36 flex items-center justify-center text-xs text-gray-400">
                          Unavailable
                        </div>
                      )}
                      <div className="p-2.5 flex items-center justify-between text-[11px]">
                        <span className="font-bold text-gray-900">{doc.docType}</span>
                        <span className="text-gray-500">{doc.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-2 border-t border-gray-100">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => void handleKycDecision(selectedRider.id, 'REJECTED')}
                className="flex-1 py-3 rounded-full bg-red-50 hover:bg-red-100 text-red-700 font-extrabold text-xs cursor-pointer disabled:opacity-60"
              >
                Reject Profile
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => void handleKycDecision(selectedRider.id, 'APPROVED')}
                className="flex-[2] py-3 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Check size={16} weight="bold" />
                <span>{actionLoading ? 'Updating...' : 'Approve Rider Profile'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen S3 Document Preview */}
      {previewImage && (
        <div
          className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-6"
          onClick={() => setPreviewImage(null)}
        >
          <div className="max-w-3xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
              <span className="text-xs font-black text-gray-900">{previewImage.label} (S3 Presigned)</span>
              <button type="button" onClick={() => setPreviewImage(null)} className="p-1 text-gray-500 cursor-pointer">
                <X size={18} weight="bold" />
              </button>
            </div>
            <img src={previewImage.url} alt={previewImage.label} className="w-full max-h-[75vh] object-contain bg-gray-900" />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
