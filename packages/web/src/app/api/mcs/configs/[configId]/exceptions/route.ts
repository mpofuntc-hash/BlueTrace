import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ configId: string }> }
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { configId } = await params;
  const body = await req.json();

  const exception = await prisma.mCSException.create({
    data: {
      siteConfigId: configId,
      mcsItemId: body.mcsItemId || null,
      type: body.type,
      reason: body.reason || null,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: 'mcs.exception_added',
      entity: 'MCSException',
      entityId: exception.id,
      metadata: { type: body.type, reason: body.reason },
    },
  });

  return NextResponse.json({ exception }, { status: 201 });
}
