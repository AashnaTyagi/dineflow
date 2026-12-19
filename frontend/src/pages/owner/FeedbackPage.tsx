import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { Spinner } from '../../components/ui/Spinner';
import { DashboardShell } from '../../layouts/DashboardShell';
import type { FeedbackDTO } from '../../types/models';
import { getTableLabel } from '../../utils/format';

export const FeedbackPage = () => {
  const [summary, setSummary] = useState({ avgFood: 0, avgService: 0, total: 0 });
  const [reviews, setReviews] = useState<FeedbackDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ summary: typeof summary; reviews: FeedbackDTO[] }>('/feedback')
      .then((res) => {
        setSummary(res.data.summary);
        setReviews(res.data.reviews);
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell title="Guest Feedback" subtitle="Average food & service ratings collected from QR menus">
      {loading ? (
        <div className="flex h-48 items-center justify-center"><Spinner className="h-6 w-6 text-brand-700" /></div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { label: 'Food Rating', value: summary.avgFood ? `${summary.avgFood}/5` : '—' },
              { label: 'Service Rating', value: summary.avgService ? `${summary.avgService}/5` : '—' },
              { label: 'Total Reviews', value: String(summary.total) },
            ].map((card) => (
              <div key={card.label} className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-card">
                <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{card.label}</p>
                <p className="mt-2 font-display text-3xl font-extrabold text-brand-900 tabular-nums">{card.value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {reviews.map((r) => (
              <article key={r._id} className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-card">
                <div className="flex items-center justify-between text-xs text-stone-500">
                  <span className="font-bold text-ink">{getTableLabel(r.table)}</span>
                  <span>{new Date(r.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="mt-2 flex items-center gap-4 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1 text-brand-800">
                    <Star className="h-3.5 w-3.5 fill-brand-500 text-brand-500" /> Food: {r.foodRating}/5
                  </span>
                  <span className="inline-flex items-center gap-1 text-amber-800">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> Service: {r.serviceRating}/5
                  </span>
                </div>
                {r.comment && <p className="mt-3 text-sm text-stone-700">{r.comment}</p>}
              </article>
            ))}
          </div>
        </div>
      )}
    </DashboardShell>
  );
};
