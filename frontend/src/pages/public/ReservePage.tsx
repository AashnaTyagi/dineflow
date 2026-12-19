import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { BrandLogo } from '../../components/BrandLogo';
import { Spinner } from '../../components/ui/Spinner';

export const ReservePage = () => {
  const { restaurantSlug } = useParams<{ restaurantSlug: string }>();
  const [restaurantName, setRestaurantName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [guestName, setGuestName] = useState('');
  const [phone, setPhone] = useState('');
  const [partySize, setPartySize] = useState(2);
  const [dateTime, setDateTime] = useState(() => {
    const d = new Date(Date.now() + 2 * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (!restaurantSlug) return;
    api
      .get<{ restaurant: { name: string } }>(`/public/reservations/${restaurantSlug}`)
      .then((res) => setRestaurantName(res.data.restaurant.name))
      .catch((err) => setError(getErrorMessage(err, 'Restaurant not found')))
      .finally(() => setLoading(false));
  }, [restaurantSlug]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!restaurantSlug) return;
    setSubmitting(true);
    try {
      await api.post(`/public/reservations/${restaurantSlug}`, {
        guestName: guestName.trim(),
        phone: phone.trim(),
        partySize: Number(partySize),
        dateTime,
        notes: notes.trim(),
      });
      setConfirmed(true);
      toast.success('Reservation request received!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <Spinner className="h-7 w-7 text-brand-700" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Link to="/"><BrandLogo /></Link>
        </div>

        <div className="rounded-3xl border border-stone-200/90 bg-white p-7 shadow-card">
          {error ? (
            <p className="text-center text-sm text-stone-600">{error}</p>
          ) : confirmed ? (
            <div className="space-y-3 py-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-brand-600" />
              <h1 className="font-display text-2xl font-extrabold text-ink">Table Request Sent</h1>
              <p className="text-sm text-stone-500">
                {restaurantName} has received your booking for {partySize} guest(s). We&apos;ll confirm shortly!
              </p>
              <button
                type="button"
                onClick={() => setConfirmed(false)}
                className="mt-4 rounded-xl bg-stone-100 px-4 py-2 text-xs font-semibold text-ink hover:bg-stone-200"
              >
                Book another table
              </button>
            </div>
          ) : (
            <>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
                Reserve at {restaurantName}
              </h1>
              <p className="mt-1 text-sm text-stone-500">
                Book your table online in seconds — instant confirmation via the host desk.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">Full Name</label>
                  <input required value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Your name" className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-brand-600" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">Phone</label>
                    <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-brand-600" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">Party Size</label>
                    <input required type="number" min={1} max={20} value={partySize} onChange={(e) => setPartySize(Number(e.target.value))} className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-brand-600" />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">Date &amp; Time</label>
                  <input required type="datetime-local" value={dateTime} onChange={(e) => setDateTime(e.target.value)} className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-brand-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">Notes (optional)</label>
                  <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Window seat, birthday, allergies..." className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2 text-sm outline-none focus:border-brand-600" />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center rounded-xl bg-brand-800 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-900 disabled:opacity-60"
                >
                  {submitting ? <Spinner className="h-4 w-4 text-white" /> : 'Request Reservation'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
