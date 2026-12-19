import { useCallback, useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { Spinner } from '../../components/ui/Spinner';
import { DashboardShell } from '../../layouts/DashboardShell';

type ReportType = 'sales' | 'orders' | 'inventory';

interface ReportTable {
  title: string;
  headers: string[];
  rows: (string | number)[][];
}

const todayISO = () => new Date().toISOString().slice(0, 10);
const daysAgoISO = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

export const ReportsPage = () => {
  const [type, setType] = useState<ReportType>('sales');
  const [from, setFrom] = useState(daysAgoISO(13));
  const [to, setTo] = useState(todayISO());
  const [report, setReport] = useState<ReportTable | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = type === 'inventory' ? {} : { from, to };
      const { data } = await api.get<ReportTable>(`/reports/${type}`, { params });
      setReport(data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [type, from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  const downloadFile = async (format: 'csv' | 'xlsx' | 'pdf') => {
    try {
      const params = type === 'inventory' ? { format } : { format, from, to };
      const res = await api.get(`/reports/${type}`, { params, responseType: 'blob' });
      const url = URL.createObjectURL(res.data as Blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dineflow-${type}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${format.toUpperCase()} report`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardShell title="Operational Reports" subtitle="Export real CSV, Excel (.xlsx), and PDF files">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-card">
          <div className="flex flex-wrap items-center gap-2">
            {(['sales', 'orders', 'inventory'] as ReportType[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setType(tab)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold capitalize transition ${
                  type === tab ? 'bg-brand-800 text-white' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {type !== 'inventory' && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-lg border border-stone-200 px-3 py-1.5" />
              <span className="text-stone-400">to</span>
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-lg border border-stone-200 px-3 py-1.5" />
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void downloadFile('csv')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-ink hover:bg-stone-50"
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={() => void downloadFile('xlsx')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-900 hover:bg-brand-100"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
            </button>
            <button
              type="button"
              onClick={() => void downloadFile('pdf')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-950"
            >
              <FileText className="h-3.5 w-3.5" /> PDF
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-stone-200/90 bg-white shadow-card">
          {loading || !report ? (
            <div className="flex h-48 items-center justify-center"><Spinner className="h-6 w-6 text-brand-700" /></div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  {report.headers.map((h) => (
                    <th key={h} className="px-5 py-3 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {report.rows.length === 0 ? (
                  <tr>
                    <td colSpan={report.headers.length} className="px-5 py-10 text-center text-sm text-stone-400">
                      No data found for this date range.
                    </td>
                  </tr>
                ) : (
                  report.rows.map((row, idx) => (
                    <tr key={idx}>
                      {row.map((cell, ci) => (
                        <td key={ci} className="px-5 py-3 tabular-nums text-stone-700">{cell}</td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </DashboardShell>
  );
};
