import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/auth';
import * as XLSX from 'xlsx';

// GET /api/export?module=remedials&siteId=xxx&from=2024-01-01&to=2024-12-31
// Exports capture data as Excel (.xlsx) file
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const module = searchParams.get('module') || 'remedials';
  const siteId = searchParams.get('siteId');
  const from = searchParams.get('from');
  const to = searchParams.get('to');

  const orgId = session.user.organizationId;

  // Build date filter
  const dateFilter: Record<string, unknown> = {};
  if (from || to) {
    dateFilter.remedialDate = {};
    if (from) (dateFilter.remedialDate as any).gte = new Date(from);
    if (to) (dateFilter.remedialDate as any).lte = new Date(to + 'T23:59:59');
  }

  const siteFilter = siteId ? { siteId } : {};
  const orgSiteFilter = {
    site: { organizationId: orgId },
    ...siteFilter,
  };

  let data: Record<string, unknown>[] = [];
  let sheetName = 'Export';
  let fileName = 'export';

  switch (module) {
    case 'remedials': {
      const records = await prisma.remedial.findMany({
        where: { ...orgSiteFilter, ...(Object.keys(dateFilter).length > 0 ? dateFilter : {}) },
        include: { site: { select: { name: true } }, user: { select: { name: true } } },
        orderBy: { remedialDate: 'desc' },
      });
      data = records.map((r, i) => ({
        '#': i + 1,
        'Date': r.remedialDate.toLocaleDateString(),
        'Site': r.site.name,
        'Area': r.area || '',
        'Issue': r.issue,
        'Corrective Action': r.action || '',
        'Priority': r.priority,
        'Status': r.status,
        'Created By': r.user?.name || '',
      }));
      sheetName = 'Remedials';
      fileName = 'remedials';
      break;
    }

    case 'ncrs': {
      const records = await prisma.nCR.findMany({
        where: { ...orgSiteFilter, ...(from || to ? {
          ncrDate: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(to + 'T23:59:59') } : {}),
          },
        } : {}) },
        include: { site: { select: { name: true } }, user: { select: { name: true } } },
        orderBy: { ncrDate: 'desc' },
      });
      data = records.map((r, i) => ({
        '#': i + 1,
        'NCR #': r.ncrNumber || '',
        'Date': r.ncrDate.toLocaleDateString(),
        'Site': r.site.name,
        'Area': r.area || '',
        'Non-Conformance': r.nonConformance,
        'Severity': r.severity,
        'Root Cause': r.rootCause || '',
        'Corrective Action': r.correctiveAction || '',
        'Status': r.status,
        'Created By': r.user?.name || '',
      }));
      sheetName = 'NCRs';
      fileName = 'ncrs';
      break;
    }

    case 'handovers': {
      const records = await prisma.handover.findMany({
        where: { ...orgSiteFilter, ...(from || to ? {
          handoverDate: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(to + 'T23:59:59') } : {}),
          },
        } : {}) },
        include: { site: { select: { name: true } }, user: { select: { name: true } } },
        orderBy: { handoverDate: 'desc' },
      });
      data = records.map((r, i) => ({
        '#': i + 1,
        'Date': r.handoverDate.toLocaleDateString(),
        'Site': r.site.name,
        'Shift': r.shift,
        'Tasks Total': r.tasksTotal,
        'Tasks Completed': r.tasksCompleted,
        'Completion %': r.tasksTotal > 0 ? Math.round((r.tasksCompleted / r.tasksTotal) * 100) : 0,
        'Client Sign-off': r.clientName || 'No',
        'Status': r.status,
        'Notes': r.notes || '',
        'Created By': r.user?.name || '',
      }));
      sheetName = 'Handovers';
      fileName = 'handovers';
      break;
    }

    case 'ccv': {
      const records = await prisma.cCVRecord.findMany({
        where: { ...orgSiteFilter, ...(from || to ? {
          checkDate: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(to + 'T23:59:59') } : {}),
          },
        } : {}) },
        include: { site: { select: { name: true } }, user: { select: { name: true } } },
        orderBy: { checkDate: 'desc' },
      });
      data = records.map((r, i) => ({
        '#': i + 1,
        'Date': r.checkDate.toLocaleDateString(),
        'Site': r.site.name,
        'Area': r.area || '',
        'Chemical': r.chemical,
        'Method': r.method,
        'Expected PPM': r.expectedPpm ?? '',
        'Actual PPM': r.actualPpm ?? '',
        'Pass/Fail': r.passed === null ? 'N/A' : r.passed ? 'PASS' : 'FAIL',
        'Notes': r.notes || '',
        'Created By': r.user?.name || '',
      }));
      sheetName = 'CCV Records';
      fileName = 'ccv-records';
      break;
    }

    case 'hygiene': {
      const records = await prisma.dailyHygieneCheck.findMany({
        where: { ...orgSiteFilter, ...(from || to ? {
          checkDate: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(to + 'T23:59:59') } : {}),
          },
        } : {}) },
        include: { site: { select: { name: true } }, area: { select: { name: true } }, user: { select: { name: true } } },
        orderBy: { checkDate: 'desc' },
      });
      data = records.map((r, i) => ({
        '#': i + 1,
        'Date': r.checkDate.toLocaleDateString(),
        'Site': r.site.name,
        'Area': r.area?.name || '',
        'Score %': r.scorePercent,
        'Overall Pass': r.overallPassed ? 'PASS' : 'FAIL',
        'Notes': r.notes || '',
        'Created By': r.user?.name || '',
      }));
      sheetName = 'Hygiene Checks';
      fileName = 'hygiene-checks';
      break;
    }

    case 'iinm': {
      const records = await prisma.iINM.findMany({
        where: { ...orgSiteFilter, ...(from || to ? {
          reportDate: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(to + 'T23:59:59') } : {}),
          },
        } : {}) },
        include: { site: { select: { name: true } }, user: { select: { name: true } } },
        orderBy: { reportDate: 'desc' },
      });
      data = records.map((r, i) => ({
        '#': i + 1,
        'Date': r.reportDate.toLocaleDateString(),
        'Site': r.site.name,
        'Type': r.type.replace(/_/g, ' '),
        'Severity': r.severity,
        'Location': r.location,
        'Description': r.description,
        'Persons Involved': r.personsInvolved || '',
        'Immediate Action': r.immediateAction || '',
        'Root Cause': r.rootCause || '',
        'Reported To': r.reportedTo || '',
        'Status': r.status,
        'Created By': r.user?.name || '',
      }));
      sheetName = 'IINM Reports';
      fileName = 'iinm-reports';
      break;
    }

    case 'ppe': {
      const records = await prisma.pPEReconciliation.findMany({
        where: { ...orgSiteFilter, ...(from || to ? {
          reconDate: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(to + 'T23:59:59') } : {}),
          },
        } : {}) },
        include: { site: { select: { name: true } }, user: { select: { name: true } } },
        orderBy: { reconDate: 'desc' },
      });
      data = records.map((r, i) => ({
        '#': i + 1,
        'Date': r.reconDate.toLocaleDateString(),
        'Site': r.site.name,
        'All Returned': r.allReturned ? 'Yes' : 'No',
        'Discrepancies': r.discrepancies || '',
        'Created By': r.user?.name || '',
      }));
      sheetName = 'PPE Recon';
      fileName = 'ppe-recon';
      break;
    }

    case 'qr_scans': {
      const records = await prisma.qRScan.findMany({
        where: {
          qrCode: { site: { organizationId: orgId, ...(siteId ? { siteId } : {}) } },
          ...(from || to ? {
            scannedAt: {
              ...(from ? { gte: new Date(from) } : {}),
              ...(to ? { lte: new Date(to + 'T23:59:59') } : {}),
            },
          } : {}),
        },
        include: {
          qrCode: { include: { site: { select: { name: true } }, area: { select: { name: true } } } },
          user: { select: { name: true } },
        },
        orderBy: { scannedAt: 'desc' },
      });
      data = records.map((r, i) => ({
        '#': i + 1,
        'Date/Time': r.scannedAt.toLocaleString(),
        'Site': r.qrCode.site.name,
        'Area': r.qrCode.area.name,
        'Motion Verified': r.motionVerified ? 'Yes' : 'No',
        'GPS Lat': r.gpsLat || '',
        'GPS Lng': r.gpsLng || '',
        'Offline': r.offline ? 'Yes' : 'No',
        'User': r.user?.name || '',
      }));
      sheetName = 'QR Scans';
      fileName = 'qr-scans';
      break;
    }

    case 'all':
    case 'summary': {
      // Combined summary report
      const [remedials, ncrs, handovers, ccv, hygiene, iinm] = await Promise.all([
        prisma.remedial.count({ where: orgSiteFilter }),
        prisma.nCR.count({ where: orgSiteFilter }),
        prisma.handover.count({ where: orgSiteFilter }),
        prisma.cCVRecord.count({ where: orgSiteFilter }),
        prisma.dailyHygieneCheck.count({ where: orgSiteFilter }),
        prisma.iINM.count({ where: orgSiteFilter }),
      ]);

      const [openRemedials, openNcrs, openIinm] = await Promise.all([
        prisma.remedial.count({ where: { ...orgSiteFilter, status: 'OPEN' } }),
        prisma.nCR.count({ where: { ...orgSiteFilter, status: 'OPEN' } }),
        prisma.iINM.count({ where: { ...orgSiteFilter, status: 'REPORTED' } }),
      ]);

      const ccvRecords = await prisma.cCVRecord.findMany({ where: orgSiteFilter, select: { passed: true } });
      const ccvPassRate = ccvRecords.length > 0
        ? Math.round((ccvRecords.filter(r => r.passed).length / ccvRecords.length) * 100)
        : 0;

      const hygieneRecords = await prisma.dailyHygieneCheck.findMany({ where: orgSiteFilter, select: { overallPassed: true } });
      const hygienePassRate = hygieneRecords.length > 0
        ? Math.round((hygieneRecords.filter(r => r.overallPassed).length / hygieneRecords.length) * 100)
        : 0;

      const sites = await prisma.site.findMany({
        where: { organizationId: orgId, active: true },
        select: { id: true, name: true, clientName: true },
      });

      // Summary sheet
      data = [
        { Metric: 'Active Sites', Value: sites.length },
        { Metric: 'Total Handovers', Value: handovers },
        { Metric: 'Total Remedials', Value: remedials },
        { Metric: 'Open Remedials', Value: openRemedials },
        { Metric: 'Total NCRs', Value: ncrs },
        { Metric: 'Open NCRs', Value: openNcrs },
        { Metric: 'Total CCV Records', Value: ccv },
        { Metric: 'CCV Pass Rate %', Value: ccvPassRate },
        { Metric: 'Total Hygiene Checks', Value: hygiene },
        { Metric: 'Hygiene Pass Rate %', Value: hygienePassRate },
        { Metric: 'Total IINM Reports', Value: iinm },
        { Metric: 'Open IINM Reports', Value: openIinm },
      ];

      // Create workbook with multiple sheets
      const wb = XLSX.utils.book_new();
      const summaryWs = XLSX.utils.json_to_sheet(data);
      XLSX.utils.book_append_sheet(wb, summaryWs, 'Summary');

      // Sites sheet
      const sitesData = sites.map((s, i) => ({
        '#': i + 1,
        'Site Name': s.name,
        'Client': s.clientName,
      }));
      const sitesWs = XLSX.utils.json_to_sheet(sitesData);
      XLSX.utils.book_append_sheet(wb, sitesWs, 'Sites');

      const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      await prisma.auditLog.create({
        data: {
          userId: session.user.id,
          action: 'report.export',
          entity: 'Report',
          metadata: { module: 'summary', siteId, from, to },
        },
      });

      return new NextResponse(buf, {
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': `attachment; filename="bluetrace-summary-report.xlsx"`,
        },
      });
    }

    default:
      return NextResponse.json({ error: `Unknown module: ${module}` }, { status: 400 });
  }

  if (data.length === 0) {
    data = [{ 'Info': 'No records found for the selected filters' }];
  }

  // Generate Excel
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: 'report.export',
      entity: 'Report',
      metadata: { module, siteId, from, to, recordCount: data.length },
    },
  });

  const dateSuffix = from || to ? `_${from || 'start'}_to_${to || 'end'}` : '';
  return new NextResponse(buf, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="bluetrace-${fileName}${dateSuffix}.xlsx"`,
    },
  });
}
