import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { userId } = await params;
  const body = await req.json();

  const user = await prisma.user.update({
    where: { id: userId },
    data: { active: body.active },
  });

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: body.active ? 'user.activated' : 'user.deactivated',
      entity: 'User',
      entityId: user.id,
      metadata: { email: user.email },
    },
  });

  return NextResponse.json({ user });
}
