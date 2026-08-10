import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { DashboardMetrics } from '@bluetrace/shared';
import { Building2, AlertTriangle, ClipboardCheck, QrCode, Users, Activity, WifiOff, CheckCircle2 } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import Link from 'next/link';

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) return null;

  const orgId = session.user.organizationId;

  const [sites, users, areas, qrCodes, syncPending] = await Promise.all([
    prisma.site.count({ where: { organizationId: orgId, active: true } }),
    prisma.user.count({ where: { organizationId: orgId, active: true } }),
    prisma.area.count({
      where: { site: { organizationId: orgId }, active: true },
    }),
    prisma.qRCode.count({ where: { site: { organizationId: orgId }, active: true } }),
    prisma.syncRecord.count({ where: { status: 'PENDING' } }),
  ]);

  const recentHandovers = await prisma.handover.findMany({
    where: { site: { organizationId: orgId } },
    include: { site: true, user: true, area: true },
    orderBy: { createdAt: 'desc' },
    take: 5,
  });

  const recentIncidents = await prisma.iINM.findMany({
    where: { site: { organizationId: orgId } },
    include: { site: true, user: true },
    orderBy: { createdAt: 'desc' },
    take: 5,
  });

  const openNCRs = await prisma.nCR.count({
    where: { site: { organizationId: orgId }, status: { not: 'CLOSED' } },
  });

  const openRemedials = await prisma.remedial.count({
    where: { site: { organizationId: orgId }, status: { in: ['OPEN', 'IN_PROGRESS'] } },
  });

  const metrics: DashboardMetrics = {
    activeSites: sites,
    totalAreas: areas,
    openIncidents: recentIncidents.length,
    pendingHandovers: recentHandovers.filter(h => h.status === 'PENDING' || h.status === 'IN_PROGRESS').length,
    blockedAreas: 0,
    readyAreas: 0,
    complianceScore: 0,
    syncPending,
  };

  const stats = [
    { label: 'Active Sites', value: sites, icon: Building2, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Total Users', value: users, icon: Users, color: 'text-bluetrace-600', bg: 'bg-bluetrace-50' },
    { label: 'Areas Tracked', value: areas, icon: QrCode, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Active QR Codes', value: qrCodes, icon: QrCode, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Open NCRs', value: openNCRs, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
    { label: 'Open Remedials', value: openRemedials, icon: Activity, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Pending Syncs', value: syncPending, icon: WifiOff, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'Compliance Score', value: '—', icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          {session.user.organizationName} — overview of all sites and operations
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">{stat.label}</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">{stat.value}</p>
                </div>
                <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${stat.bg}`}>
                  <Icon className={`h-6 w-6 ${stat.color}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Handovers */}
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Recent Handovers</h2>
            <Link href="/dashboard/capture" className="text-sm font-medium text-bluetrace-600 hover:text-bluetrace-700">
              View all
            </Link>
          </div>
          {recentHandovers.length === 0 ? (
            <p className="text-sm text-slate-500">No handovers recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {recentHandovers.map((h) => (
                <div key={h.id} className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {h.site.name} — {h.area?.name || 'All Areas'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {h.user.name} · {formatDate(h.handoverDate)} · {h.shift} shift
                    </p>
                  </div>
                  <span className={
                    h.status === 'SIGNED_OFF' ? 'badge-green' :
                    h.status === 'BLOCKED' ? 'badge-red' :
                    h.status === 'READY' ? 'badge-blue' : 'badge-amber'
                  }>
                    {h.status.replace(/_/g, ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Incidents */}
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Recent IINM Reports</h2>
            <Link href="/dashboard/capture" className="text-sm font-medium text-bluetrace-600 hover:text-bluetrace-700">
              View all
            </Link>
          </div>
          {recentIncidents.length === 0 ? (
            <p className="text-sm text-slate-500">No incidents reported.</p>
          ) : (
            <div className="space-y-3">
              {recentIncidents.map((i) => (
                <div key={i.id} className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {i.type.replace(/_/g, ' ')} — {i.location}
                    </p>
                    <p className="text-xs text-slate-500">
                      {i.site.name} · {i.user.name} · {formatDate(i.reportDate)}
                    </p>
                  </div>
                  <span className={
                    i.status === 'RESOLVED' ? 'badge-green' :
                    i.status === 'ESCALATED' ? 'badge-red' : 'badge-amber'
                  }>
                    {i.status.replace(/_/g, ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Quick Actions</h2>
        <div className="flex flex-wrap gap-3">
          <Link href="/dashboard/sites" className="btn-primary">
            <Building2 className="h-4 w-4" /> Manage Sites
          </Link>
          <Link href="/dashboard/users" className="btn-secondary">
            <Users className="h-4 w-4" /> Manage Users
          </Link>
          <Link href="/dashboard/qr-codes" className="btn-secondary">
            <QrCode className="h-4 w-4" /> Generate QR Codes
          </Link>
          <Link href="/dashboard/mcs" className="btn-secondary">
            <ClipboardCheck className="h-4 w-4" /> Configure MCS
          </Link>
          <Link href="/dashboard/reports" className="btn-secondary">
            <Activity className="h-4 w-4" /> View Reports
          </Link>
        </div>
      </div>
    </div>
  );
}
