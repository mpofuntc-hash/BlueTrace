import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { generateQRCode } from '@/lib/utils';

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ qrId: string }> }
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { qrId } = await params;
  const oldQR = await prisma.qRCode.findUnique({
    where: { id: qrId },
    include: { area: true },
  });

  if (!oldQR) return NextResponse.json({ error: 'QR code not found' }, { status: 404 });

  // Deactivate old
  await prisma.qRCode.update({
    where: { id: qrId },
    data: { active: false },
  });

  // Create new version
  const newQR = await prisma.qRCode.create({
    data: {
      code: generateQRCode(),
      label: oldQR.label,
      areaId: oldQR.areaId,
      siteId: oldQR.siteId,
      version: oldQR.version + 1,
    },
    include: { area: true, site: true },
  });

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: 'qr.regenerated',
      entity: 'QRCode',
      entityId: newQR.id,
      metadata: { oldCode: oldQR.code, newCode: newQR.code, area: oldQR.area.name },
    },
  });

  return NextResponse.json({ qrCode: JSON.parse(JSON.stringify(newQR)) });
}
