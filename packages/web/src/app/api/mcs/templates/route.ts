import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();

  const template = await prisma.mCSTemplate.create({
    data: {
      name: body.name,
      description: body.description || null,
      organizationId: session.user.organizationId,
    },
  });

  return NextResponse.json({ template }, { status: 201 });
}
