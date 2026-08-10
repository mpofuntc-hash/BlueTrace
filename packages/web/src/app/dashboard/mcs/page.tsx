import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import MCSClient from './MCSClient';

export default async function MCSPage() {
  const session = await auth();
  if (!session?.user) return null;

  const orgId = session.user.organizationId;

  const templates = await prisma.mCSTemplate.findMany({
    where: { organizationId: orgId },
    include: {
      items: { orderBy: { sortOrder: 'asc' } },
      siteConfigs: { include: { site: true, exceptions: { include: { mcsItem: true } } } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const sites = await prisma.site.findMany({
    where: { organizationId: orgId, active: true },
    select: { id: true, name: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">MCS Configuration</h1>
        <p className="mt-1 text-sm text-slate-500">
          Define Method Cleaning Specifications — the platform adheres to this scope per site.
          Add exceptions for rare activities (e.g. water conductivity at a dry plant).
        </p>
      </div>

      <MCSClient
        templates={JSON.parse(JSON.stringify(templates))}
        sites={JSON.parse(JSON.stringify(sites))}
      />
    </div>
  );
}
