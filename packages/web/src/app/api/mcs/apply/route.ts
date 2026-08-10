import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();

  // Check if site already has a config
  const existing = await prisma.siteMCSConfig.findUnique({
    where: { siteId: body.siteId },
  });

  if (existing) {
    // Update template reference
    const updated = await prisma.siteMCSConfig.update({
      where: { siteId: body.siteId },
      data: { templateId: body.templateId },
    });
    return NextResponse.json({ config: updated });
  }

  const config = await prisma.siteMCSConfig.create({
    data: {
      siteId: body.siteId,
      templateId: body.templateId,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: 'mcs.applied_to_site',
      entity: 'SiteMCSConfig',
      entityId: config.id,
      metadata: { siteId: body.siteId, templateId: body.templateId },
    },
  });

  return NextResponse.json({ config }, { status: 201 });
}
