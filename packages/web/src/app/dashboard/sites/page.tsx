import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { formatDate } from '@/lib/utils';
import Link from 'next/link';
import { Building2, Plus, MapPin, QrCode, Users } from 'lucide-react';
import SitesClient from './SitesClient';

export default async function SitesPage() {
  const session = await auth();
  if (!session?.user) return null;

  const orgId = session.user.organizationId;

  const sites = await prisma.site.findMany({
    where: { organizationId: orgId },
    include: {
      _count: {
        select: {
          areas: true,
          qrCodes: true,
          userAssignments: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const mcsTemplates = await prisma.mCSTemplate.findMany({
    where: { organizationId: orgId },
    include: { _count: { select: { items: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Sites</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage cleaning contracts, plant areas, and MCS scope per site
          </p>
        </div>
      </div>

      <SitesClient sites={JSON.parse(JSON.stringify(sites))} mcsTemplates={JSON.parse(JSON.stringify(mcsTemplates))} />
    </div>
  );
}
