'use client';

import { useState } from 'react';
import { MODULE_LABELS, MODULE_ICONS, CaptureModule } from '@bluetrace/shared';
import { formatDateTime, timeAgo } from '@/lib/utils';
import { WifiOff, CheckCircle2, AlertCircle, Clock } from 'lucide-react';

type AnyRecord = Record<string, unknown> & {
  id: string;
  offline?: boolean;
  syncedAt?: string | null;
  createdAt: string;
  site?: { name: string };
  user?: { name: string };
  area?: { name: string } | null;
};

interface Props {
  handovers: AnyRecord[];
  ppeRecons: AnyRecord[];
  remedials: AnyRecord[];
  ccvRecords: AnyRecord[];
  hygieneChecks: AnyRecord[];
  ncrs: AnyRecord[];
  iinms: AnyRecord[];
  syncRecords: AnyRecord[];
}

const tabs = [
  { key: CaptureModule.HANDOVER, label: MODULE_LABELS[CaptureModule.HANDOVER], icon: MODULE_ICONS[CaptureModule.HANDOVER] },
  { key: CaptureModule.PPE, label: MODULE_LABELS[CaptureModule.PPE], icon: MODULE_ICONS[CaptureModule.PPE] },
  { key: CaptureModule.REMEDIAL, label: MODULE_LABELS[CaptureModule.REMEDIAL], icon: MODULE_ICONS[CaptureModule.REMEDIAL] },
  { key: CaptureModule.CCV, label: MODULE_LABELS[CaptureModule.CCV], icon: MODULE_ICONS[CaptureModule.CCV] },
  { key: CaptureModule.HYGIENE, label: MODULE_LABELS[CaptureModule.HYGIENE], icon: MODULE_ICONS[CaptureModule.HYGIENE] },
  { key: CaptureModule.NCR, label: MODULE_LABELS[CaptureModule.NCR], icon: MODULE_ICONS[CaptureModule.NCR] },
  { key: CaptureModule.IINM, label: MODULE_LABELS[CaptureModule.IINM], icon: MODULE_ICONS[CaptureModule.IINM] },
  { key: 'sync', label: 'Sync Queue', icon: '🔄' },
];

export default function CaptureClient(props: Props) {
  const [activeTab, setActiveTab] = useState<string>(CaptureModule.HANDOVER);

  const dataMap: Record<string, AnyRecord[]> = {
    [CaptureModule.HANDOVER]: props.handovers,
    [CaptureModule.PPE]: props.ppeRecons,
    [CaptureModule.REMEDIAL]: props.remedials,
    [CaptureModule.CCV]: props.ccvRecords,
    [CaptureModule.HYGIENE]: props.hygieneChecks,
    [CaptureModule.NCR]: props.ncrs,
    [CaptureModule.IINM]: props.iinms,
    sync: props.syncRecords,
  };

  const records = dataMap[activeTab] || [];

  return (
    <>
      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={
              activeTab === tab.key
                ? 'btn-primary text-xs'
                : 'btn-secondary text-xs'
            }
          >
            <span>{tab.icon}</span> {tab.label}
            <span className="ml-1 rounded-full bg-black/10 px-1.5 text-xs">
              {(dataMap[tab.key] || []).length}
            </span>
          </button>
        ))}
      </div>

      {/* Records */}
      <div className="card overflow-hidden">
        {records.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-slate-500">No records in this module yet.</p>
            <p className="mt-1 text-sm text-slate-400">Data will appear here once captured from the mobile app.</p>
          </div>
        ) : activeTab === 'sync' ? (
          <SyncTable records={records} />
        ) : (
          <RecordTable records={records} module={activeTab} />
        )}
      </div>
    </>
  );
}

function SyncTable({ records }: { records: AnyRecord[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b border-slate-200 bg-slate-50">
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-slate-600">Module</th>
            <th className="px-4 py-3 text-left font-semibold text-slate-600">User</th>
            <th className="px-4 py-3 text-left font-semibold text-slate-600">Status</th>
            <th className="px-4 py-3 text-left font-semibold text-slate-600">Attempts</th>
            <th className="px-4 py-3 text-left font-semibold text-slate-600">Created</th>
            <th className="px-4 py-3 text-left font-semibold text-slate-600">Synced</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {records.map((r) => (
            <tr key={r.id} className="hover:bg-slate-50">
              <td className="px-4 py-3 font-medium">{r.module as string}</td>
              <td className="px-4 py-3">{(r.user as any)?.name || '—'}</td>
              <td className="px-4 py-3">
                <span className={
                  r.status === 'SYNCED' ? 'badge-green' :
                  r.status === 'FAILED' || r.status === 'CONFLICT' ? 'badge-red' :
                  r.status === 'SYNCING' ? 'badge-blue' : 'badge-amber'
                }>
                  {r.status as string}
                </span>
              </td>
              <td className="px-4 py-3 text-slate-600">{r.attempts as number}</td>
              <td className="px-4 py-3 text-xs text-slate-500">{timeAgo(r.createdAt)}</td>
              <td className="px-4 py-3 text-xs text-slate-500">{r.syncedAt ? timeAgo(r.syncedAt as string) : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RecordTable({ records, module }: { records: AnyRecord[]; module: string }) {
  const columns = getColumns(module);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b border-slate-200 bg-slate-50">
          <tr>
            {columns.map(col => (
              <th key={col.key} className="px-4 py-3 text-left font-semibold text-slate-600">{col.label}</th>
            ))}
            <th className="px-4 py-3 text-left font-semibold text-slate-600">Sync</th>
            <th className="px-4 py-3 text-left font-semibold text-slate-600">Date</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {records.map((r) => (
            <tr key={r.id} className="hover:bg-slate-50">
              {columns.map(col => (
                <td key={col.key} className="px-4 py-3">
                  {col.render ? col.render(r) : String(r[col.key] ?? '—')}
                </td>
              ))}
              <td className="px-4 py-3">
                {r.offline ? (
                  r.syncedAt ? (
                    <span className="badge-green"><CheckCircle2 className="mr-1 h-3 w-3" /> Synced</span>
                  ) : (
                    <span className="badge-amber"><WifiOff className="mr-1 h-3 w-3" /> Pending</span>
                  )
                ) : (
                  <span className="badge-slate">Online</span>
                )}
              </td>
              <td className="px-4 py-3 text-xs text-slate-500">{timeAgo(r.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function getColumns(module: string): { key: string; label: string; render?: (r: any) => React.ReactNode }[] {
  switch (module) {
    case CaptureModule.HANDOVER:
      return [
        { key: 'site', label: 'Site', render: r => r.site?.name },
        { key: 'area', label: 'Area', render: r => r.area?.name || 'All' },
        { key: 'user', label: 'User', render: r => r.user?.name },
        { key: 'shift', label: 'Shift' },
        { key: 'status', label: 'Status', render: r => <span className="badge-slate">{r.status?.replace(/_/g, ' ')}</span> },
        { key: 'tasksCompleted', label: 'Tasks', render: r => `${r.tasksCompleted}/${r.tasksTotal}` },
      ];
    case CaptureModule.PPE:
      return [
        { key: 'site', label: 'Site', render: r => r.site?.name },
        { key: 'user', label: 'User', render: r => r.user?.name },
        { key: 'allReturned', label: 'All Returned', render: r => r.allReturned ? <span className="badge-green">Yes</span> : <span className="badge-red">No</span> },
        { key: 'discrepancies', label: 'Discrepancies' },
      ];
    case CaptureModule.REMEDIAL:
      return [
        { key: 'site', label: 'Site', render: r => r.site?.name },
        { key: 'area', label: 'Area' },
        { key: 'issue', label: 'Issue' },
        { key: 'priority', label: 'Priority', render: r => <span className={r.priority === 'High' ? 'badge-red' : r.priority === 'Medium' ? 'badge-amber' : 'badge-green'}>{r.priority}</span> },
        { key: 'status', label: 'Status', render: r => <span className="badge-slate">{r.status?.replace(/_/g, ' ')}</span> },
      ];
    case CaptureModule.CCV:
      return [
        { key: 'site', label: 'Site', render: r => r.site?.name },
        { key: 'area', label: 'Area' },
        { key: 'chemical', label: 'Chemical' },
        { key: 'method', label: 'Method' },
        { key: 'actualPpm', label: 'Actual PPM' },
        { key: 'passed', label: 'Result', render: r => r.passed === true ? <span className="badge-green">Pass</span> : r.passed === false ? <span className="badge-red">Fail</span> : '—' },
      ];
    case CaptureModule.HYGIENE:
      return [
        { key: 'site', label: 'Site', render: r => r.site?.name },
        { key: 'area', label: 'Area', render: r => r.area?.name || '—' },
        { key: 'user', label: 'User', render: r => r.user?.name },
        { key: 'overallPassed', label: 'Passed', render: r => r.overallPassed ? <span className="badge-green">Yes</span> : <span className="badge-red">No</span> },
        { key: 'scorePercent', label: 'Score', render: r => r.scorePercent ? `${r.scorePercent}%` : '—' },
      ];
    case CaptureModule.NCR:
      return [
        { key: 'site', label: 'Site', render: r => r.site?.name },
        { key: 'ncrNumber', label: 'NCR #' },
        { key: 'area', label: 'Area' },
        { key: 'nonConformance', label: 'Non-Conformance' },
        { key: 'severity', label: 'Severity', render: r => <span className={r.severity === 'High' ? 'badge-red' : r.severity === 'Medium' ? 'badge-amber' : 'badge-green'}>{r.severity}</span> },
        { key: 'status', label: 'Status', render: r => <span className="badge-slate">{r.status?.replace(/_/g, ' ')}</span> },
      ];
    case CaptureModule.IINM:
      return [
        { key: 'site', label: 'Site', render: r => r.site?.name },
        { key: 'type', label: 'Type', render: r => <span className="badge-red">{r.type?.replace(/_/g, ' ')}</span> },
        { key: 'location', label: 'Location' },
        { key: 'description', label: 'Description' },
        { key: 'severity', label: 'Severity', render: r => <span className={r.severity === 'High' ? 'badge-red' : r.severity === 'Medium' ? 'badge-amber' : 'badge-green'}>{r.severity}</span> },
        { key: 'status', label: 'Status', render: r => <span className="badge-slate">{r.status?.replace(/_/g, ' ')}</span> },
      ];
    default:
      return [];
  }
}
