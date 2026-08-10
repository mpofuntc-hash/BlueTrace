import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import QRCodesClient from './QRCodesClient';

export default async function QRCodesPage() {
  const session = await auth();
  if (!session?.user) return null;

  const orgId = session.user.organizationId;

  const sites = await prisma.site.findMany({
    where: { organizationId: orgId, active: true },
    select: { id: true, name: true },
  });

  const qrCodes = await prisma.qRCode.findMany({
    where: { site: { organizationId: orgId } },
    include: { area: true, site: true },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">QR Codes</h1>
        <p className="mt-1 text-sm text-slate-500">
          Generate and manage QR codes for proof-of-presence at cleaning areas
        </p>
      </div>

      <QRCodesClient
        sites={JSON.parse(JSON.stringify(sites))}
        qrCodes={JSON.parse(JSON.stringify(qrCodes))}
      />
    </div>
  );
}
