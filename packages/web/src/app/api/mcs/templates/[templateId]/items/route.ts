import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ templateId: string }> }
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { templateId } = await params;
  const body = await req.json();

  const item = await prisma.mCSItem.create({
    data: {
      templateId: templateId,
      category: body.category,
      name: body.name,
      description: body.description || null,
      unit: body.unit || null,
      frequency: body.frequency || null,
      isDefault: body.isDefault ?? true,
    },
  });

  return NextResponse.json({ item }, { status: 201 });
}
