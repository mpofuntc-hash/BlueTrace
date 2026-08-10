import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import ReportsClient from './ReportsClient';

export default async function ReportsPage() {
  const session = await auth();
  if (!session?.user) return null;

  const orgId = session.user.organizationId;

  const sites = await prisma.site.findMany({
    where: { organizationId: orgId, active: true },
    select: { id: true, name: true },
  });

  // Aggregate stats
  const [
    totalHandovers,
    signedOffHandovers,
    totalNCRs,
    closedNCRs,
    totalIINMs,
    resolvedIINMs,
    totalRemedials,
    resolvedRemedials,
    totalCCV,
    passedCCV,
    totalHygiene,
    passedHygiene,
    totalPPE,
    ppeDiscrepancies,
  ] = await Promise.all([
    prisma.handover.count({ where: { site: { organizationId: orgId } } }),
    prisma.handover.count({ where: { site: { organizationId: orgId }, status: 'SIGNED_OFF' } }),
    prisma.nCR.count({ where: { site: { organizationId: orgId } } }),
    prisma.nCR.count({ where: { site: { organizationId: orgId }, status: 'CLOSED' } }),
    prisma.iINM.count({ where: { site: { organizationId: orgId } } }),
    prisma.iINM.count({ where: { site: { organizationId: orgId }, status: 'RESOLVED' } }),
    prisma.remedial.count({ where: { site: { organizationId: orgId } } }),
    prisma.remedial.count({ where: { site: { organizationId: orgId }, status: 'RESOLVED' } }),
    prisma.cCVRecord.count({ where: { site: { organizationId: orgId } } }),
    prisma.cCVRecord.count({ where: { site: { organizationId: orgId }, passed: true } }),
    prisma.dailyHygieneCheck.count({ where: { site: { organizationId: orgId } } }),
    prisma.dailyHygieneCheck.count({ where: { site: { organizationId: orgId }, overallPassed: true } }),
    prisma.pPEReconciliation.count({ where: { site: { organizationId: orgId } } }),
    prisma.pPEReconciliation.count({ where: { site: { organizationId: orgId }, allReturned: false } }),
  ]);

  const stats = {
    totalHandovers,
    signedOffHandovers,
    totalNCRs,
    closedNCRs,
    totalIINMs,
    resolvedIINMs,
    totalRemedials,
    resolvedRemedials,
    totalCCV,
    passedCCV,
    totalHygiene,
    passedHygiene,
    totalPPE,
    ppeDiscrepancies,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
        <p className="mt-1 text-sm text-slate-500">
          Compliance metrics, resolution rates, and audit-ready proof reports
        </p>
      </div>

      <ReportsClient
        sites={JSON.parse(JSON.stringify(sites))}
        stats={stats}
      />
    </div>
  );
}
