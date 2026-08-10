import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import crypto from 'crypto';

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { userId } = await params;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour

  await prisma.passwordResetToken.create({
    data: {
      email: user.email,
      token,
      expiresAt,
    },
  });

  // In production, send email via nodemailer/Resend
  // For now, log the reset link
  const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/reset-password?token=${token}`;

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: 'user.reset_email_sent',
      entity: 'User',
      entityId: user.id,
      metadata: { email: user.email, resetUrl },
    },
  });

  // TODO: Send email when SMTP is configured
  // For development, return the reset URL
  return NextResponse.json({ success: true, resetUrl: process.env.NODE_ENV === 'development' ? resetUrl : undefined });
}
