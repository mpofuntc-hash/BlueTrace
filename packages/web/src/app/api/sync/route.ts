import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { CaptureModule, SyncStatus } from '@bluetrace/shared';

// POST /api/sync — Mobile app pushes queued records
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  const token = authHeader?.replace('Bearer ', '');

  if (!token) {
    return NextResponse.json({ error: 'Missing auth token' }, { status: 401 });
  }

  // Find session by token
  const session = await prisma.session.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!session || !session.user.active || session.expiresAt < new Date()) {
    return NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 });
  }

  const body = await req.json();
  const { records }: { records: Array<{ clientId: string; module: string; data: Record<string, unknown>; photos?: string[]; createdAt: string }> } = body;

  const results: Array<{ clientId: string; serverId: string; status: 'synced' | 'failed' }> = [];

  for (const record of records) {
    try {
      // Create sync record
      const syncRecord = await prisma.syncRecord.create({
        data: {
          userId: session.user.id,
          module: record.module,
          payload: record.data as any,
          deviceId: body.deviceId || null,
          status: 'SYNCING',
        },
      });

      // Insert into the appropriate module table
      let serverId: string | null = null;
      const data = record.data;
      const siteId = data.siteId as string;

      switch (record.module as CaptureModule) {
        case CaptureModule.HANDOVER:
          const handover = await prisma.handover.create({
            data: {
              siteId,
              userId: session.user.id,
              areaId: (data.areaId as string) || null,
              shift: data.shift as string,
              handoverDate: new Date(data.handoverDate as string),
              status: (data.status as any) || 'PENDING',
              tasksTotal: (data.tasksTotal as number) || 0,
              tasksCompleted: (data.tasksCompleted as number) || 0,
              evidencePhotoUrls: data.evidencePhotoUrls as any,
              supervisorVerified: (data.supervisorVerified as boolean) || false,
              clientSignedOff: (data.clientSignedOff as boolean) || false,
              clientName: data.clientName as string | null,
              notes: data.notes as string | null,
              offline: true,
              syncedAt: new Date(),
            },
          });
          serverId = handover.id;
          break;

        case CaptureModule.PPE:
          const ppe = await prisma.pPEReconciliation.create({
            data: {
              siteId,
              userId: session.user.id,
              reconDate: new Date(data.reconDate as string),
              items: data.items as any,
              allReturned: (data.allReturned as boolean) ?? true,
              discrepancies: data.discrepancies as string | null,
              evidencePhotoUrls: data.evidencePhotoUrls as any,
              offline: true,
              syncedAt: new Date(),
            },
          });
          serverId = ppe.id;
          break;

        case CaptureModule.REMEDIAL:
          const remedial = await prisma.remedial.create({
            data: {
              siteId,
              userId: session.user.id,
              remedialDate: new Date(data.remedialDate as string),
              area: data.area as string,
              issue: data.issue as string,
              action: data.action as string,
              status: (data.status as any) || 'OPEN',
              priority: (data.priority as string) || 'Medium',
              evidencePhotoUrls: data.evidencePhotoUrls as any,
              offline: true,
              syncedAt: new Date(),
            },
          });
          serverId = remedial.id;
          break;

        case CaptureModule.CCV:
          const ccv = await prisma.cCVRecord.create({
            data: {
              siteId,
              userId: session.user.id,
              checkDate: new Date(data.checkDate as string),
              area: data.area as string,
              chemical: data.chemical as string,
              method: data.method as string,
              expectedPpm: (data.expectedPpm as number) || null,
              actualPpm: (data.actualPpm as number) || null,
              passed: (data.passed as boolean) || null,
              testStripPhotoUrl: data.testStripPhotoUrl as string | null,
              notes: data.notes as string | null,
              offline: true,
              syncedAt: new Date(),
            },
          });
          serverId = ccv.id;
          break;

        case CaptureModule.HYGIENE:
          const hygiene = await prisma.dailyHygieneCheck.create({
            data: {
              siteId,
              userId: session.user.id,
              areaId: (data.areaId as string) || null,
              checkDate: new Date(data.checkDate as string),
              checklist: data.checklist as any,
              overallPassed: (data.overallPassed as boolean) || false,
              scorePercent: (data.scorePercent as number) || null,
              notes: data.notes as string | null,
              offline: true,
              syncedAt: new Date(),
            },
          });
          serverId = hygiene.id;
          break;

        case CaptureModule.NCR:
          const ncr = await prisma.nCR.create({
            data: {
              siteId,
              userId: session.user.id,
              ncrDate: new Date(data.ncrDate as string),
              ncrNumber: data.ncrNumber as string | null,
              area: data.area as string,
              nonConformance: data.nonConformance as string,
              severity: (data.severity as string) || 'Medium',
              rootCause: data.rootCause as string | null,
              correctiveAction: data.correctiveAction as string | null,
              status: (data.status as any) || 'OPEN',
              evidencePhotoUrls: data.evidencePhotoUrls as any,
              offline: true,
              syncedAt: new Date(),
            },
          });
          serverId = ncr.id;
          break;

        case CaptureModule.IINM:
          const iinm = await prisma.iINM.create({
            data: {
              siteId,
              userId: session.user.id,
              reportDate: new Date(data.reportDate as string),
              type: (data.type as any) || 'INCIDENT',
              severity: (data.severity as string) || 'Medium',
              location: data.location as string,
              description: data.description as string,
              personsInvolved: data.personsInvolved as string | null,
              immediateAction: data.immediateAction as string | null,
              rootCause: data.rootCause as string | null,
              status: (data.status as any) || 'REPORTED',
              reportedTo: data.reportedTo as string | null,
              evidencePhotoUrls: data.evidencePhotoUrls as any,
              offline: true,
              syncedAt: new Date(),
            },
          });
          serverId = iinm.id;
          break;

        case CaptureModule.QR_SCAN:
          const qrScan = await prisma.qRScan.create({
            data: {
              qrCodeId: data.qrCodeId as string,
              areaId: data.areaId as string,
              userId: session.user.id,
              gpsLat: (data.gpsLat as number) || null,
              gpsLng: (data.gpsLng as number) || null,
              motionVerified: (data.motionVerified as boolean) || false,
              motionData: data.motionData as any,
              deviceInfo: data.deviceInfo as any,
              offline: true,
              syncedAt: new Date(),
            },
          });
          serverId = qrScan.id;
          break;
      }

      // Mark sync record as synced
      await prisma.syncRecord.update({
        where: { id: syncRecord.id },
        data: { status: 'SYNCED', syncedAt: new Date() },
      });

      results.push({ clientId: record.clientId, serverId: serverId || syncRecord.id, status: 'synced' });
    } catch (err) {
      results.push({ clientId: record.clientId, serverId: '', status: 'failed' });
    }
  }

  return NextResponse.json({ results });
}

// GET /api/sync — Check if there are pending syncs for a user
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  const token = authHeader?.replace('Bearer ', '');

  if (!token) {
    return NextResponse.json({ error: 'Missing auth token' }, { status: 401 });
  }

  const session = await prisma.session.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!session || !session.user.active || session.expiresAt < new Date()) {
    return NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 });
  }

  const pending = await prisma.syncRecord.count({
    where: { userId: session.user.id, status: 'PENDING' },
  });

  const failed = await prisma.syncRecord.count({
    where: { userId: session.user.id, status: 'FAILED' },
  });

  return NextResponse.json({ pending, failed });
}
