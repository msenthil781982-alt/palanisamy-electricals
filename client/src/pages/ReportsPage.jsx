import React, { useState, useEffect, useCallback } from 'react';
import {
  Download,
  Printer,
  BarChart3,
  Calendar,
  TrendingUp,
  Package,
  AlertTriangle,
  PackageX,
  ClipboardList,
  Wallet,
  Award,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import api, { formatINR, formatNumber } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { useToast } from '../hooks/useToast';
import { useTheme } from '../hooks/useTheme';

const REPORT_TYPES = [
  { id: 'daily-sales', label: 'Daily Sales', icon: TrendingUp },
  { id: 'monthly-sales', label: 'Monthly Sales', icon: Calendar },
  { id: 'product-stock', label: 'Product Stock', icon: Package },
  { id: 'low-stock', label: 'Low Stock', icon: AlertTriangle },
  { id: 'out-of-stock', label: 'Out of Stock', icon: PackageX },
  { id: 'purchases', label: 'Purchases', icon: ClipboardList },
  { id: 'inventory-valuation', label: 'Inventory Valuation', icon: Wallet },
  { id: 'best-selling', label: 'Best-Selling', icon: Award },
];

const SUPPORTS_DATES = new Set(['daily-sales', 'monthly-sales', 'purchases', 'best-selling']);

export function ReportsPage() {
  const [type, setType] = useState('daily-sales');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const toast = useToast();
  const { isDark } = useTheme();

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (SUPPORTS_DATES.has(type)) {
        if (startDate) params.set('startDate', startDate);
        if (endDate) params.set('endDate', endDate);
      }
      const q = params.toString() ? `?${params.toString()}` : '';
      const res = await api.get(`/reports/${type}${q}`);
      setReport(res.data.data);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to generate report.');
    } finally {
      setLoading(false);
    }
  }, [type, startDate, endDate, toast]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleExportCSV = async () => {
    setExporting(true);
    try {
      const params = new URLSearchParams({ format: 'csv' });
      if (SUPPORTS_DATES.has(type)) {
        if (startDate) params.set('startDate', startDate);
        if (endDate) params.set('endDate', endDate);
      }
      const res = await api.get(`/reports/${type}?${params.toString()}`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `palanisammy-${type}-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('CSV report downloaded.');
    } catch (err) {
      toast.error(err.friendlyMessage || 'CSV export failed.');
    } finally {
      setExporting(false);
    }
  };

  const formatSummaryVal = (key, val) => {
    if (/revenue|value|profit|spent/i.test(key)) return formatINR(val);
    return formatNumber(val);
  };

  const formatSummaryLabel = (key) =>
    key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase());

  const showChart =
    (type === 'daily-sales' || type === 'monthly-sales' || type === 'best-selling') &&
    (report?.rows || []).length > 0;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Report Type Selector Pills */}
      <div className="no-print flex flex-wrap gap-2">
        {REPORT_TYPES.map((r) => (
          <button
            key={r.id}
            onClick={() => setType(r.id)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
              type === r.id
                ? 'bg-cyan-400 text-navy-950 border-cyan-300 shadow-glow-cyan'
                : 'bg-white dark:bg-navy-850 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-navy-700 hover:border-cyan-400/40'
            }`}
          >
            <r.icon className="w-3.5 h-3.5" />
            {r.label}
          </button>
        ))}
      </div>

      {/* Filters & Export Toolbar */}
      <div className="no-print energy-card p-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-3">
          {SUPPORTS_DATES.has(type) ? (
            <>
              <div>
                <label className="field-label">From Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="field-input py-2"
                />
              </div>
              <div>
                <label className="field-label">To Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="field-input py-2"
                />
              </div>
              {(startDate || endDate) && (
                <button
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                  }}
                  className="btn-secondary py-2 text-xs"
                >
                  Clear Dates
                </button>
              )}
            </>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
              Showing real-time snapshot across active inventory.
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button onClick={handleExportCSV} disabled={exporting || loading} className="btn-amber py-2 text-xs">
            <Download className="w-4 h-4" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
          <button onClick={() => window.print()} className="btn-secondary py-2 text-xs">
            <Printer className="w-4 h-4" />
            Print Report
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Generating report from MongoDB..." />
      ) : !report ? null : (
        <div className="space-y-5 print-surface">
          {/* Print Header */}
          <div className="hidden print-only border-b-2 border-slate-900 pb-3 mb-4">
            <h1 className="font-display font-bold text-xl">PALANISAMMY ELECTRICALS</h1>
            <p className="text-sm">{report.title} — Generated {new Date(report.generatedAt).toLocaleString('en-IN')}</p>
          </div>

          {/* Summary KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {Object.entries(report.summary || {}).map(([key, val]) => (
              <div key={key} className="energy-card p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {formatSummaryLabel(key)}
                </p>
                <p className="font-display font-bold text-2xl text-cyan-600 dark:text-cyan-300 mt-1">
                  {formatSummaryVal(key, val)}
                </p>
              </div>
            ))}
          </div>

          {/* Visual Chart for Sales & Best-Selling */}
          {showChart && (
            <div className="energy-card p-5 no-print">
              <h3 className="font-display font-bold text-sm mb-4 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-cyan-400" />
                {report.title} Visualization
              </h3>
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={type === 'best-selling' ? report.rows.slice(0, 10) : [...report.rows].reverse()}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(56,189,248,0.08)' : 'rgba(15,23,42,0.08)'} />
                    <XAxis
                      dataKey={type === 'daily-sales' ? 'date' : type === 'monthly-sales' ? 'month' : 'sku'}
                      tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 11 }}
                    />
                    <YAxis
                      tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 11 }}
                      tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
                    />
                    <Tooltip
                      formatter={(v) => [formatINR(v), type === 'best-selling' ? 'Revenue' : 'Net Sales']}
                      contentStyle={{
                        backgroundColor: isDark ? '#0a132a' : '#fff',
                        borderColor: isDark ? 'rgba(34,211,238,0.3)' : '#cbd5e1',
                        borderRadius: '12px',
                      }}
                    />
                    <Bar
                      dataKey={type === 'best-selling' ? 'totalRevenue' : 'revenue'}
                      fill="#22d3ee"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Data Table */}
          <div className="energy-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-navy-700 flex items-center justify-between">
              <h3 className="font-display font-bold text-sm">{report.title}</h3>
              <span className="text-xs text-slate-500">{report.rows.length} row(s)</span>
            </div>
            {report.rows.length === 0 ? (
              <EmptyState title="No data in selected range" description="Try widening your date filter or choosing another report." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50/80 dark:bg-navy-900/60 border-b border-slate-200 dark:border-navy-700 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {report.headers.map((h) => (
                        <th key={h.key} className="py-3 px-4 whitespace-nowrap">{h.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-navy-700/60">
                    {report.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-navy-800/40">
                        {report.headers.map((h) => {
                          const val = row[h.key];
                          const isMoney = /\(INR\)/i.test(h.label);
                          return (
                            <td key={h.key} className="py-3 px-4 whitespace-nowrap text-xs sm:text-sm">
                              {isMoney ? formatINR(val) : val}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ReportsPage;

