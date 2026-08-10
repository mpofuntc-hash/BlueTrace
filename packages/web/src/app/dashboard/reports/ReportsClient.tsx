'use client';

import { useState } from 'react';
import { Download, TrendingUp, CheckCircle2, AlertTriangle, FileSpreadsheet, Calendar } from 'lucide-react';

interface SiteData {
  id: string;
  name: string;
}

interface Stats {
  totalHandovers: number;
  signedOffHandovers: number;
  totalNCRs: number;
  closedNCRs: number;
  totalIINMs: number;
  resolvedIINMs: number;
  totalRemedials: number;
  resolvedRemedials: number;
  totalCCV: number;
  passedCCV: number;
  totalHygiene: number;
  passedHygiene: number;
  totalPPE: number;
  ppeDiscrepancies: number;
}

function rate(numerator: number, denominator: number): number {
  if (denominator === 0) return 0;
  return Math.round((numerator / denominator) * 100);
}

const EXPORT_MODULES = [
  { key: 'remedials', label: 'Remedials', icon: '🔧' },
  { key: 'ncrs', label: 'NCRs', icon: '⚠️' },
  { key: 'handovers', label: 'Handovers', icon: '📋' },
  { key: 'ccv', label: 'CCV Records', icon: '🧪' },
  { key: 'hygiene', label: 'Hygiene Checks', icon: '✨' },
  { key: 'iinm', label: 'IINM Reports', icon: '🚨' },
  { key: 'ppe', label: 'PPE Recon', icon: '🦺' },
  { key: 'qr_scans', label: 'QR Scans', icon: '📷' },
];

export default function ReportsClient({ sites, stats }: { sites: SiteData[]; stats: Stats }) {
  const [siteId, setSiteId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [exporting, setExporting] = useState<string | null>(null);

  const reportCards = [
    {
      title: 'Handover Completion',
      icon: CheckCircle2,
      value: `${rate(stats.signedOffHandovers, stats.totalHandovers)}%`,
      detail: `${stats.signedOffHandovers} / ${stats.totalHandovers} signed off`,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      title: 'NCR Closure Rate',
      icon: AlertTriangle,
      value: `${rate(stats.closedNCRs, stats.totalNCRs)}%`,
      detail: `${stats.closedNCRs} / ${stats.totalNCRs} closed`,
      color: 'text-red-600',
      bg: 'bg-red-50',
    },
    {
      title: 'IINM Resolution',
      icon: AlertTriangle,
      value: `${rate(stats.resolvedIINMs, stats.totalIINMs)}%`,
      detail: `${stats.resolvedIINMs} / ${stats.totalIINMs} resolved`,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      title: 'Remedial Resolution',
      icon: TrendingUp,
      value: `${rate(stats.resolvedRemedials, stats.totalRemedials)}%`,
      detail: `${stats.resolvedRemedials} / ${stats.totalRemedials} resolved`,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      title: 'CCV Pass Rate',
      icon: CheckCircle2,
      value: `${rate(stats.passedCCV, stats.totalCCV)}%`,
      detail: `${stats.passedCCV} / ${stats.totalCCV} passed`,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      title: 'Hygiene Compliance',
      icon: CheckCircle2,
      value: `${rate(stats.passedHygiene, stats.totalHygiene)}%`,
      detail: `${stats.passedHygiene} / ${stats.totalHygiene} passed`,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      title: 'PPE Discrepancies',
      icon: AlertTriangle,
      value: String(stats.ppeDiscrepancies),
      detail: `Out of ${stats.totalPPE} reconciliations`,
      color: 'text-red-600',
      bg: 'bg-red-50',
    },
  ];

  function buildExportUrl(module: string): string {
    const params = new URLSearchParams();
    params.set('module', module);
    if (siteId) params.set('siteId', siteId);
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    return `/api/export?${params.toString()}`;
  }

  async function handleExport(module: string) {
    setExporting(module);
    try {
      const url = buildExportUrl(module);
      const res = await fetch(url);
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `bluetrace-${module}${from || to ? `_${from || 'start'}_to_${to || 'end'}` : ''}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      alert('Export failed: ' + String(err));
    }
    setExporting(null);
  }

  return (
    <>
      {/* Filters bar */}
      <div className="card mb-6 p-4">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="label"><Calendar className="mr-1 inline h-3 w-3" />From Date</label>
            <input type="date" className="input" value={from} onChange={e => setFrom(e.target.value)} />
          </div>
          <div>
            <label className="label"><Calendar className="mr-1 inline h-3 w-3" />To Date</label>
            <input type="date" className="input" value={to} onChange={e => setTo(e.target.value)} />
          </div>
          <div>
            <label className="label">Site</label>
            <select className="input" value={siteId} onChange={e => setSiteId(e.target.value)}>
              <option value="">All Sites</option>
              {sites.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <button
            onClick={() => handleExport('summary')}
            disabled={exporting === 'summary'}
            className="btn-primary"
          >
            <FileSpreadsheet className="h-4 w-4" />
            {exporting === 'summary' ? 'Exporting...' : 'Export Summary Report'}
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {reportCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">{card.title}</p>
                  <p className={`mt-1 text-3xl font-bold ${card.color}`}>{card.value}</p>
                  <p className="mt-1 text-xs text-slate-500">{card.detail}</p>
                </div>
                <div className={`flex h-14 w-14 items-center justify-center rounded-xl ${card.bg}`}>
                  <Icon className={`h-7 w-7 ${card.color}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Export buttons per module */}
      <div className="card mt-6 p-6">
        <h2 className="mb-1 text-lg font-semibold text-slate-900">Export Detailed Reports</h2>
        <p className="mb-4 text-sm text-slate-500">Download full records as Excel (.xlsx) files. Filters above apply to all exports.</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {EXPORT_MODULES.map(mod => (
            <button
              key={mod.key}
              onClick={() => handleExport(mod.key)}
              disabled={exporting === mod.key}
              className="flex items-center gap-3 rounded-lg border border-slate-200 p-4 text-left transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
            >
              <span className="text-2xl">{mod.icon}</span>
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-900">{mod.label}</p>
                <p className="text-xs text-slate-500">
                  {exporting === mod.key ? 'Exporting...' : 'Download .xlsx'}
                </p>
              </div>
              <Download className="h-4 w-4 text-slate-400" />
            </button>
          ))}
        </div>
      </div>

      {/* Sites list */}
      <div className="card mt-6 p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Active Sites</h2>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {sites.map(site => (
            <div key={site.id} className="rounded-lg border border-slate-200 p-4">
              <p className="font-medium text-slate-900">{site.name}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
