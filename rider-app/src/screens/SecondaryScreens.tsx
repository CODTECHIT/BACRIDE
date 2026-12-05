import React, { useEffect, useState } from 'react';
import { ArrowLeft, Headset, PaperPlaneRight, Siren } from '@phosphor-icons/react';
import { RiderBottomNav } from '../components/BottomNav';
import type { RiderRouteName } from '../navigation/types';
import { apiRequest } from '../services/api';

type TripFilter = 'All' | 'Completed' | 'Cancelled';

interface RiderTripItem {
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
}

interface SupportTicketItem {
  id: string;
  ticketCode: string;
  category: string;
  subject: string;
  status: string;
  createdAt: string;
}

export const RiderHistoryScreen: React.FC<{ onNavigate: (route: RiderRouteName) => void }> = ({ onNavigate }) => {
  const [filter, setFilter] = useState<TripFilter>('All');
  const [trips, setTrips] = useState<RiderTripItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<RiderTripItem[]>('/api/v1/rider/trips')
      .then((res) => setTrips(res || []))
      .catch(() => setTrips([]))
      .finally(() => setLoading(false));
  }, []);

  const filteredTrips = trips.filter((t) => {
    if (filter === 'Completed') return t.status === 'COMPLETED';
    if (filter === 'Cancelled') return t.status === 'CANCELLED';
    return true;
  });

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#16191F]">
      {/* Dark Header */}
      <div className="px-5 pt-6 pb-5 flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('Home')}
          className="p-2 -ml-2 rounded-xl text-white hover:bg-white/10 cursor-pointer transition-colors"
          aria-label="Back to Home"
        >
          <ArrowLeft size={22} weight="bold" />
        </button>
        <h1 className="font-display text-[19px] font-bold text-white tracking-tight">
          Trip History
        </h1>
      </div>

      {/* Main White Rounded Sheet */}
      <div className="flex-1 min-h-0 bg-white rounded-t-[28px] px-4 pt-5 pb-4 overflow-y-auto thin-scroll space-y-3.5">
        <div className="grid grid-cols-3 bg-gray-100 rounded-full p-1">
          {(['All', 'Completed', 'Cancelled'] as TripFilter[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`py-2 rounded-full text-xs font-extrabold cursor-pointer ${
                filter === tab ? 'bg-[#111318] text-white' : 'text-gray-600'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-8 text-xs text-gray-500">Loading trips...</div>
        ) : filteredTrips.length === 0 ? (
          <div className="bg-gray-50 rounded-2xl p-6 text-center text-xs text-gray-500">
            No trips found in this category yet.
          </div>
        ) : (
          filteredTrips.map((trip) => {
            const fare = Number(trip.finalFare ?? trip.estimatedFare);
            const isCompleted = trip.status === 'COMPLETED';
            return (
              <div
                key={trip.id}
                className="bg-white rounded-2xl border border-gray-200 p-4 space-y-2 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-gray-900">#{trip.bookingCode}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800">
                      {trip.vehicleType}
                    </span>
                  </div>
                  <span
                    className={`text-sm font-black ${
                      isCompleted ? 'text-emerald-600' : 'text-gray-500'
                    }`}
                  >
                    ₹{fare}
                  </span>
                </div>

                <div className="text-xs text-gray-700 space-y-1">
                  <div className="truncate">
                    <span className="font-bold text-emerald-700">From:</span> {trip.pickupAddress}
                  </div>
                  <div className="truncate">
                    <span className="font-bold text-red-600">To:</span> {trip.dropAddress}
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-gray-500 pt-1 border-t border-gray-100">
                  <span>{trip.distanceKm} km • {new Date(trip.createdAt).toLocaleDateString()}</span>
                  <span className="font-bold">{trip.status}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      <RiderBottomNav active="Trips" onNavigate={onNavigate} />
    </div>
  );
};

export const RiderSupportScreen: React.FC<{ onNavigate: (route: RiderRouteName) => void }> = ({ onNavigate }) => {
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sosSent, setSosSent] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const loadTickets = () => {
    apiRequest<SupportTicketItem[]>('/api/v1/support/tickets')
      .then((res) => setTickets(res || []))
      .catch(() => setTickets([]));
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (subject.trim().length < 3 || description.trim().length < 5) {
      setStatusMsg('Please enter a subject and description');
      return;
    }
    setSubmitting(true);
    setStatusMsg('');
    try {
      await apiRequest('/api/v1/support/tickets', {
        method: 'POST',
        body: JSON.stringify({
          category: 'RIDER_SUPPORT',
          subject: subject.trim(),
          description: description.trim(),
        }),
      });
      setSubject('');
      setDescription('');
      setStatusMsg('Support ticket submitted to Admin Desk.');
      loadTickets();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to submit ticket');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSos = async () => {
    try {
      await apiRequest('/api/v1/support/sos', {
        method: 'POST',
        body: JSON.stringify({
          lat: 17.4435,
          lng: 78.3772,
          notes: 'Emergency SOS triggered from Rider Partner App',
        }),
      });
      setSosSent(true);
      setTimeout(() => setSosSent(false), 3000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#16191F]">
      {/* Dark Header */}
      <div className="px-5 pt-6 pb-5 flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('Home')}
          className="p-2 -ml-2 rounded-xl text-white hover:bg-white/10 cursor-pointer transition-colors"
          aria-label="Back to Home"
        >
          <ArrowLeft size={22} weight="bold" />
        </button>
        <h1 className="font-display text-[19px] font-bold text-white tracking-tight">
          Partner Support &amp; SOS
        </h1>
      </div>

      {/* Main White Rounded Sheet */}
      <div className="flex-1 min-h-0 bg-white rounded-t-[28px] px-4 pt-5 pb-4 overflow-y-auto thin-scroll space-y-4">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Siren size={24} weight="fill" className="text-red-600 shrink-0" />
            <div>
              <div className="text-xs font-extrabold text-red-900">Emergency SOS</div>
              <div className="text-[11px] text-red-700">
                {sosSent ? 'SOS Alert sent to Safety Team!' : 'Alert Bacride 24x7 Safety Desk immediately'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSos}
            className="px-3.5 py-2 rounded-full bg-red-600 text-white text-xs font-extrabold cursor-pointer shrink-0"
          >
            Trigger SOS
          </button>
        </div>

        <form onSubmit={handleSubmitTicket} className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Headset size={18} weight="duotone" className="text-amber-600" />
            <h2 className="text-xs font-extrabold text-gray-900 uppercase tracking-wider">Raise Support Ticket</h2>
          </div>

          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Issue subject (e.g. Payout delay, KYC help)"
            className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-semibold focus:outline-none focus:border-amber-400"
          />

          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your issue..."
            className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-amber-400 resize-none"
          />

          {statusMsg && (
            <div className="text-xs font-semibold text-amber-800 bg-amber-50 rounded-xl px-3 py-2">{statusMsg}</div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-full bg-[#ffae2e] text-[#111318] font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <PaperPlaneRight size={14} weight="fill" />
            <span>{submitting ? 'Submitting...' : 'Submit Ticket'}</span>
          </button>
        </form>

        <div className="space-y-2">
          <div className="text-xs font-extrabold uppercase tracking-wider text-gray-400 px-1">
            My Tickets
          </div>
          {tickets.length === 0 ? (
            <div className="bg-gray-50 rounded-2xl p-4 text-center text-xs text-gray-500">
              No support tickets raised yet.
            </div>
          ) : (
            tickets.map((t) => (
              <div key={t.id} className="bg-white rounded-2xl border border-gray-200 p-3.5 flex items-center justify-between">
                <div className="min-w-0 pr-2">
                  <div className="text-xs font-bold text-gray-900 truncate">{t.subject}</div>
                  <div className="text-[11px] text-gray-500">#{t.ticketCode}</div>
                </div>
                <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 shrink-0">
                  {t.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      <RiderBottomNav active="Home" onNavigate={onNavigate} />
    </div>
  );
};
