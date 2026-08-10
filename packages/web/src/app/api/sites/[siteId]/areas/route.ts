import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { generateQRCode } from '@/lib/utils';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ siteId: string }> }
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { siteId } = await params;
  const areas = await prisma.area.findMany({
    where: { siteId: siteId },
    include: { qrCode: true },
    orderBy: { name: 'asc' },
  });

  return NextResponse.json({ areas });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ siteId: string }> }
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { siteId } = await params;
  const body = await req.json();

  // Create area
  const area = await prisma.area.create({
    data: {
      name: body.name,
      code: body.code,
      zone: body.zone || null,
      description: body.description || null,
      siteId: siteId,
    },
  });

  // Auto-generate QR code for this area
  const qrCode = await prisma.qRCode.create({
    data: {
      code: generateQRCode(),
      label: `${body.name} (${body.code})`,
      areaId: area.id,
      siteId: siteId,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: 'area.created_with_qr',
      entity: 'Area',
      entityId: area.id,
      metadata: { name: area.name, qrCode: qrCode.code },
    },
  });

  return NextResponse.json({ area, qrCode }, { status: 201 });
}
