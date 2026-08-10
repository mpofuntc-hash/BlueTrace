import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/auth';
import * as XLSX from 'xlsx';

// GET /api/mcs/export?templateId=xxx
// Exports an MCS template and its items as an Excel file
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const templateId = searchParams.get('templateId');

  if (!templateId) {
    return NextResponse.json({ error: 'templateId required' }, { status: 400 });
  }

  const template = await prisma.mCSTemplate.findFirst({
    where: {
      id: templateId,
      organizationId: session.user.organizationId,
    },
    include: {
      items: { orderBy: { sortOrder: 'asc' } },
      siteConfigs: {
        include: {
          site: { select: { name: true } },
          exceptions: { include: { mcsItem: true } },
        },
      },
    },
  });

  if (!template) {
    return NextResponse.json({ error: 'Template not found' }, { status: 404 });
  }

  // Build items sheet
  const itemsData = template.items.map((item, i) => ({
    '#': i + 1,
    'Category': item.category,
    'Name': item.name,
    'Unit': item.unit || '',
    'Frequency': item.frequency || '',
    'Default': item.isDefault ? 'Yes' : 'No',
  }));

  // Build exceptions sheet (if any)
  const exceptionsData: Record<string, unknown>[] = [];
  for (const config of template.siteConfigs) {
    for (const exc of config.exceptions) {
      exceptionsData.push({
        'Site': config.site.name,
        'Exception Type': exc.type,
        'Item': exc.mcsItem?.name || 'Custom',
        'Reason': exc.reason || '',
      });
    }
  }

  const wb = XLSX.utils.book_new();

  // Items sheet
  const itemsWs = XLSX.utils.json_to_sheet(itemsData);
  XLSX.utils.book_append_sheet(wb, itemsWs, 'MCS Items');

  // Exceptions sheet (if any)
  if (exceptionsData.length > 0) {
    const excWs = XLSX.utils.json_to_sheet(exceptionsData);
    XLSX.utils.book_append_sheet(wb, excWs, 'Exceptions');
  }

  // Applied sites sheet
  const sitesData = template.siteConfigs.map((c, i) => ({
    '#': i + 1,
    'Site': c.site.name,
    'Exceptions Count': c.exceptions.length,
  }));
  if (sitesData.length > 0) {
    const sitesWs = XLSX.utils.json_to_sheet(sitesData);
    XLSX.utils.book_append_sheet(wb, sitesWs, 'Applied Sites');
  }

  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: 'mcs.export',
      entity: 'MCSTemplate',
      entityId: template.id,
      metadata: { templateName: template.name, itemCount: template.items.length },
    },
  });

  const safeName = template.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  return new NextResponse(buf, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="mcs-${safeName}.xlsx"`,
    },
  });
}
