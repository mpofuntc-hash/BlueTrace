import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { UserRole, UserPlatform } from '@bluetrace/shared';

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const users = await prisma.user.findMany({
    where: { organizationId: session.user.organizationId },
    include: { siteAssignments: { include: { site: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ users });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const passwordHash = await bcrypt.hash(body.password, 12);

  const user = await prisma.user.create({
    data: {
      email: body.email,
      name: body.name,
      phone: body.phone || null,
      role: body.role as UserRole,
      platform: body.platform as UserPlatform,
      passwordHash,
      organizationId: session.user.organizationId,
    },
  });

  if (body.siteId) {
    await prisma.siteAssignment.create({
      data: { userId: user.id, siteId: body.siteId, isPrimary: true },
    });
  }

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: 'user.created',
      entity: 'User',
      entityId: user.id,
      metadata: { email: user.email, name: user.name, role: user.role },
    },
  });

  return NextResponse.json({ user }, { status: 201 });
}
