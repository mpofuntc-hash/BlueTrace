import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const sites = await prisma.site.findMany({
    where: { organizationId: session.user.organizationId },
    include: { _count: { select: { areas: true, qrCodes: true, userAssignments: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ sites });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();

  const site = await prisma.site.create({
    data: {
      name: body.name,
      clientName: body.clientName,
      shiftPattern: body.shiftPattern || null,
      address: body.address || null,
      contactName: body.contactName || null,
      contactPhone: body.contactPhone || null,
      contactEmail: body.contactEmail || null,
      organizationId: session.user.organizationId,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: 'site.created',
      entity: 'Site',
      entityId: site.id,
      metadata: { name: site.name, clientName: site.clientName },
    },
  });

  return NextResponse.json({ site }, { status: 201 });
}
