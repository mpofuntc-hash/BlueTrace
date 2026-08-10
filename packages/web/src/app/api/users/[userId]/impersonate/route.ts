import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { userId } = await params;

  // Only SUPER_ADMIN can impersonate
  if (session.user.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Only Super Admins can impersonate' }, { status: 403 });
  }

  const targetUser = await prisma.user.findUnique({ where: { id: userId } });
  if (!targetUser) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  // Create impersonation session
  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 30); // 30 min

  await prisma.session.create({
    data: {
      userId: targetUser.id,
      token,
      impersonatorId: session.user.id,
      expiresAt,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: 'user.impersonation_started',
      entity: 'User',
      entityId: targetUser.id,
      metadata: { targetEmail: targetUser.email, targetName: targetUser.name },
    },
  });

  return NextResponse.json({ success: true, token, message: `Now impersonating ${targetUser.name}` });
}
