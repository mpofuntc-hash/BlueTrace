import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import CaptureClient from './CaptureClient';

export default async function CapturePage() {
  const session = await auth();
  if (!session?.user) return null;

  const orgId = session.user.organizationId;

  const [handovers, ppeRecons, remedials, ccvRecords, hygieneChecks, ncrs, iinms, syncRecords] = await Promise.all([
    prisma.handover.findMany({
      where: { site: { organizationId: orgId } },
      include: { site: true, user: true, area: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    prisma.pPEReconciliation.findMany({
      where: { site: { organizationId: orgId } },
      include: { site: true, user: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    prisma.remedial.findMany({
      where: { site: { organizationId: orgId } },
      include: { site: true, user: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    prisma.cCVRecord.findMany({
      where: { site: { organizationId: orgId } },
      include: { site: true, user: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    prisma.dailyHygieneCheck.findMany({
      where: { site: { organizationId: orgId } },
      include: { site: true, user: true, area: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    prisma.nCR.findMany({
      where: { site: { organizationId: orgId } },
      include: { site: true, user: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    prisma.iINM.findMany({
      where: { site: { organizationId: orgId } },
      include: { site: true, user: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    prisma.syncRecord.findMany({
      where: { user: { organizationId: orgId } },
      include: { user: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Capture Data</h1>
        <p className="mt-1 text-sm text-slate-500">
          View data captured from the BlueTrace mobile app across all modules
        </p>
      </div>

      <CaptureClient
        handovers={JSON.parse(JSON.stringify(handovers))}
        ppeRecons={JSON.parse(JSON.stringify(ppeRecons))}
        remedials={JSON.parse(JSON.stringify(remedials))}
        ccvRecords={JSON.parse(JSON.stringify(ccvRecords))}
        hygieneChecks={JSON.parse(JSON.stringify(hygieneChecks))}
        ncrs={JSON.parse(JSON.stringify(ncrs))}
        iinms={JSON.parse(JSON.stringify(iinms))}
        syncRecords={JSON.parse(JSON.stringify(syncRecords))}
      />
    </div>
  );
}
