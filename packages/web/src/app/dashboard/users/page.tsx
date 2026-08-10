import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import UsersClient from './UsersClient';

export default async function UsersPage() {
  const session = await auth();
  if (!session?.user) return null;

  const orgId = session.user.organizationId;

  const users = await prisma.user.findMany({
    where: { organizationId: orgId },
    include: {
      siteAssignments: { include: { site: true } },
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
        <h1 className="text-2xl font-bold text-slate-900">Users</h1>
        <p className="mt-1 text-sm text-slate-500">
          Add users, assign to sites, set passwords, send reset emails, and impersonate sessions
        </p>
      </div>

      <UsersClient
        users={JSON.parse(JSON.stringify(users))}
        sites={JSON.parse(JSON.stringify(sites))}
        currentUserId={session.user.id}
      />
    </div>
  );
}
