import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/auth';
import * as XLSX from 'xlsx';
import { MCSCategory } from '@bluetrace/shared';

// POST /api/mcs/import
// Accepts multipart form with file (Excel or PDF) and optional templateName
// Parses the file and creates an MCS template with items
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const formData = await req.formData();
  const file = formData.get('file') as File | null;
  const templateName = formData.get('templateName') as string | null;
  const description = formData.get('description') as string | null;

  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }

  const fileName = file.name.toLowerCase();
  const buffer = Buffer.from(await file.arrayBuffer());

  let parsedItems: Array<{
    category: string;
    name: string;
    unit: string | null;
    frequency: string;
    isDefault: boolean;
    sortOrder: number;
  }> = [];

  try {
    if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls') || fileName.endsWith('.csv')) {
      parsedItems = parseExcel(buffer);
    } else if (fileName.endsWith('.pdf')) {
      parsedItems = await parsePDF(buffer);
    } else {
      return NextResponse.json({ error: 'Unsupported file format. Use Excel (.xlsx, .xls, .csv) or PDF.' }, { status: 400 });
    }
  } catch (err) {
    return NextResponse.json({ error: `Failed to parse file: ${String(err)}` }, { status: 500 });
  }

  if (parsedItems.length === 0) {
    return NextResponse.json({ error: 'No MCS items found in the file. Ensure columns include: Category, Name, Unit, Frequency' }, { status: 400 });
  }

  // Validate categories
  const validCategories = Object.values(MCSCategory);
  for (const item of parsedItems) {
    if (!validCategories.includes(item.category as MCSCategory)) {
      // Try to map common variations
      const mapped = mapCategory(item.category);
      item.category = mapped;
    }
  }

  // Create MCS template + items in a transaction
  const name = templateName || file.name.replace(/\.[^/.]+$/, '');

  const template = await prisma.$transaction(async (tx) => {
    const tpl = await tx.mCSTemplate.create({
      data: {
        name,
        description: description || `Imported from ${file.name}`,
        organizationId: session.user.organizationId,
      },
    });

    for (let i = 0; i < parsedItems.length; i++) {
      const item = parsedItems[i];
      await tx.mCSItem.create({
        data: {
          templateId: tpl.id,
          category: item.category,
          name: item.name,
          unit: item.unit,
          frequency: item.frequency,
          isDefault: item.isDefault,
          sortOrder: i + 1,
        },
      });
    }

    return tpl;
  });

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: 'mcs.import',
      entity: 'MCSTemplate',
      entityId: template.id,
      metadata: { fileName: file.name, itemCount: parsedItems.length },
    },
  });

  return NextResponse.json({
    template,
    importedItems: parsedItems.length,
    message: `Successfully imported ${parsedItems.length} items from ${file.name}`,
  }, { status: 201 });
}

// ============================================================
// EXCEL PARSER
// ============================================================

function parseExcel(buffer: Buffer): Array<{
  category: string;
  name: string;
  unit: string | null;
  frequency: string;
  isDefault: boolean;
  sortOrder: number;
}> {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  const items: Array<{
    category: string;
    name: string;
    unit: string | null;
    frequency: string;
    isDefault: boolean;
    sortOrder: number;
  }> = [];

  for (const row of rows) {
    // Flexible column name matching
    const category = String(row['Category'] || row['category'] || row['Cat'] || row['Type'] || row['type'] || '').trim();
    const name = String(row['Name'] || row['name'] || row['Item'] || row['item'] || row['Task'] || row['task'] || row['Description'] || row['description'] || '').trim();
    const unit = String(row['Unit'] || row['unit'] || row['UoM'] || row['uom'] || '').trim() || null;
    const frequency = String(row['Frequency'] || row['frequency'] || row['Freq'] || row['freq'] || row['Schedule'] || row['schedule'] || 'Daily').trim();
    const isDefaultStr = String(row['Default'] || row['default'] || row['IsDefault'] || row['isDefault'] || 'Yes').trim().toLowerCase();

    if (!name) continue;

    items.push({
      category: category || MCSCategory.METHOD,
      name,
      unit: unit || null,
      frequency: frequency || 'Daily',
      isDefault: isDefaultStr === 'yes' || isDefaultStr === 'true' || isDefaultStr === '1' || isDefaultStr === 'y',
      sortOrder: items.length + 1,
    });
  }

  return items;
}

// ============================================================
// PDF PARSER
// ============================================================

async function parsePDF(buffer: Buffer): Promise<Array<{
  category: string;
  name: string;
  unit: string | null;
  frequency: string;
  isDefault: boolean;
  sortOrder: number;
}>> {
  // Dynamic import to avoid issues with Next.js bundling
  const pdfParse = (await import('pdf-parse')).default;
  const data = await pdfParse(buffer);
  const text = data.text;

  // Parse structured text — look for tabular or line-based patterns
  const items: Array<{
    category: string;
    name: string;
    unit: string | null;
    frequency: string;
    isDefault: boolean;
    sortOrder: number;
  }> = [];

  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

  // Try to detect table-like rows (tab or multiple space separated)
  for (const line of lines) {
    // Skip headers and empty lines
    if (/^(category|name|item|description|unit|frequency|schedule)/i.test(line)) continue;
    if (line.length < 3) continue;

    // Split by tabs or 2+ spaces
    const parts = line.split(/\t+|\s{2,}/).map(p => p.trim()).filter(p => p.length > 0);

    if (parts.length >= 2) {
      const category = mapCategory(parts[0]);
      const name = parts[1];
      const unit = parts[2] || null;
      const frequency = parts[3] || 'Daily';

      // Only add if the name looks like a real item (not page numbers, etc.)
      if (name.length > 2 && !/^\d+$/.test(name) && !/^page\s+\d+/i.test(name)) {
        items.push({
          category,
          name,
          unit: unit && unit.length <= 20 ? unit : null,
          frequency: frequency.length <= 30 ? frequency : 'Daily',
          isDefault: true,
          sortOrder: items.length + 1,
        });
      }
    } else if (parts.length === 1 && parts[0].length > 3) {
      // Single column — treat as a method/task item
      items.push({
        category: MCSCategory.METHOD,
        name: parts[0],
        unit: null,
        frequency: 'Daily',
        isDefault: true,
        sortOrder: items.length + 1,
      });
    }
  }

  return items;
}

// ============================================================
// CATEGORY MAPPING
// ============================================================

function mapCategory(input: string): string {
  const lower = input.toLowerCase().trim();
  const mappings: Record<string, string> = {
    'chemical': MCSCategory.CHEMICAL,
    'chemicals': MCSCategory.CHEMICAL,
    'chem': MCSCategory.CHEMICAL,
    'equipment': MCSCategory.EQUIPMENT,
    'equip': MCSCategory.EQUIPMENT,
    'machine': MCSCategory.EQUIPMENT,
    'machinery': MCSCategory.EQUIPMENT,
    'method': MCSCategory.METHOD,
    'process': MCSCategory.METHOD,
    'procedure': MCSCategory.METHOD,
    'ppe': MCSCategory.PPE,
    'safety': MCSCategory.PPE,
    'protective': MCSCategory.PPE,
    'ppe & safety': MCSCategory.PPE,
  };

  return mappings[lower] || MCSCategory.METHOD;
}
