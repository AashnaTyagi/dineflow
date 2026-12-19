import { useCallback, useEffect, useState } from 'react';
import { CalendarClock, ExternalLink, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { Spinner } from '../../components/ui/Spinner';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { DashboardShell } from '../../layouts/DashboardShell';
import type { ReservationDTO, ReservationStatus, TableItem } from '../../types/models';

export const ReservationsPage = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [reservations, setReservations] = useState<ReservationDTO[]>([]);
  const [tables, setTables] = useState<TableItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTables, setSelectedTables] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      const [rRes, tRes] = await Promise.all([
        api.get<{ reservations: ReservationDTO[] }>('/reservations'),
        api.get<{ tables: TableItem[] }>('/tables'),
      ]);
      setReservations(rRes.data.reservations);
      setTables(tRes.data.tables);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => void load();
    socket.on('reservation:created', refresh);
    socket.on('reservation:updated', refresh);
    socket.on('table:updated', refresh);
    return () => {
      socket.off('reservation:created', refresh);
      socket.off('reservation:updated', refresh);
      socket.off('table:updated', refresh);
    };
  }, [socket, load]);

  const setStatus = async (id: string, status: ReservationStatus) => {
    try {
      await api.patch(`/reservations/${id}/status`, { status });
      toast.success(`Marked ${status.replace('_', ' ')}`);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const seatNow = async (id: string) => {
    const vacant = tables.filter((t) => t.status === 'vacant');
    const tableId = selectedTables[id] || vacant[0]?._id;
    if (!tableId) {
      toast.error('No vacant table available');
      return;
    }
    try {
      await api.post(`/reservations/${id}/seat`, { tableId });
      toast.success('Guest seated & table marked occupied');
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const vacantTables = tables.filter((t) => t.status === 'vacant');

  return (
    <DashboardShell
      title="Reservations"
      subtitle="Manage bookings and seat parties live"
      headerRight={
        user && (
          <a
            href={`/reserve/${user.restaurant.slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-900 hover:bg-brand-100"
          >
            Public Booking Form <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )
      }
    >
      {loading ? (
        <div className="flex h-48 items-center justify-center"><Spinner className="h-6 w-6 text-brand-700" /></div>
      ) : reservations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center text-sm text-stone-500">
          No reservations yet.
        </div>
      ) : (
        <div className="space-y-3">
          {reservations.map((r) => (
            <div key={r._id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-card">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <h3 className="font-display text-base font-bold text-ink">{r.guestName}</h3>
                  <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-stone-700">
                    {r.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="flex flex-wrap items-center gap-3 text-xs text-stone-500">
                  <span className="inline-flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" /> {new Date(r.dateTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
                  <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {r.partySize} guests</span>
                  <span>{r.phone}</span>
                  {r.table && <span className="font-semibold text-brand-800">{r.table.label}</span>}
                </p>
                {r.notes && <p className="text-xs italic text-stone-500">&ldquo;{r.notes}&rdquo;</p>}
              </div>

              {['pending', 'confirmed'].includes(r.status) && (
                <div className="flex flex-wrap items-center gap-2">
                  {r.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => void setStatus(r._id, 'confirmed')}
                      className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-900 hover:bg-brand-100"
                    >
                      Confirm
                    </button>
                  )}
                  {vacantTables.length > 0 && (
                    <select
                      value={selectedTables[r._id] || vacantTables[0]._id}
                      onChange={(e) => setSelectedTables((prev) => ({ ...prev, [r._id]: e.target.value }))}
                      className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs"
                    >
                      {vacantTables.map((t) => (
                        <option key={t._id} value={t._id}>{t.label} ({t.seats})</option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() => void seatNow(r._id)}
                    className="rounded-lg bg-brand-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-900"
                  >
                    Seat Now
                  </button>
                  <button
                    type="button"
                    onClick={() => void setStatus(r._id, 'no_show')}
                    className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-50"
                  >
                    No-Show
                  </button>
                  <button
                    type="button"
                    onClick={() => void setStatus(r._id, 'cancelled')}
                    className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
};
