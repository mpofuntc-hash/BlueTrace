import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { userId } = await params;
  const body = await req.json();

  // Check if already assigned
  const existing = await prisma.siteAssignment.findUnique({
    where: { userId_siteId: { userId: userId, siteId: body.siteId } },
  });

  if (existing) {
    return NextResponse.json({ error: 'Already assigned to this site' }, { status: 409 });
  }

  // Check if user has any assignments (first one becomes primary)
  const count = await prisma.siteAssignment.count({ where: { userId: userId } });

  const assignment = await prisma.siteAssignment.create({
    data: {
      userId: userId,
      siteId: body.siteId,
      isPrimary: count === 0,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: 'user.site_assigned',
      entity: 'User',
      entityId: userId,
      metadata: { siteId: body.siteId },
    },
  });

  return NextResponse.json({ assignment }, { status: 201 });
}
