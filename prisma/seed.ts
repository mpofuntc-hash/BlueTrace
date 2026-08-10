import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // Create organization
  const org = await prisma.organization.create({
    data: {
      name: 'Boikago Cleaning Services',
      email: 'admin@boikago.co.za',
      phone: '+27 11 123 4567',
      address: 'Johannesburg, South Africa',
    },
  });

  // Create super admin
  const adminPassword = await bcrypt.hash('Admin123!', 12);
  const admin = await prisma.user.create({
    data: {
      email: 'admin@boikago.co.za',
      name: 'Nkosinathi Mpofu',
      phone: '+27 82 123 4567',
      role: 'SUPER_ADMIN',
      platform: 'BOTH',
      passwordHash: adminPassword,
      organizationId: org.id,
    },
  });

  // Create a site manager (mobile user)
  const siteManagerPassword = await bcrypt.hash('Site123!', 12);
  const siteManager = await prisma.user.create({
    data: {
      email: 'manager@boikago.co.za',
      name: 'Thabo Molefe',
      phone: '+27 83 456 7890',
      role: 'SITE_ADMIN',
      platform: 'MOBILE',
      passwordHash: siteManagerPassword,
      organizationId: org.id,
    },
  });

  // Create a SHEQ officer
  const sheqPassword = await bcrypt.hash('Sheq123!', 12);
  const sheq = await prisma.user.create({
    data: {
      email: 'sheq@boikago.co.za',
      name: 'Sarah Ndlovu',
      role: 'SHEQ',
      platform: 'WEB',
      passwordHash: sheqPassword,
      organizationId: org.id,
    },
  });

  // Create a site
  const site = await prisma.site.create({
    data: {
      name: 'PepsiCo Dry Plant',
      clientName: 'PepsiCo',
      shiftPattern: 'Day 06:00-14:00, Night 22:00-06:00',
      address: 'Wadeville, Johannesburg',
      contactName: 'Plant Manager',
      contactPhone: '+27 11 555 1234',
      contactEmail: 'plant@pepsico.co.za',
      organizationId: org.id,
    },
  });

  // Assign site manager to site
  await prisma.siteAssignment.create({
    data: { userId: siteManager.id, siteId: site.id, isPrimary: true },
  });

  // Create areas
  const areas = [
    { name: 'Packing Line 1', code: 'PL1', zone: 'Production' },
    { name: 'Packing Line 2', code: 'PL2', zone: 'Production' },
    { name: 'Chemical Store', code: 'CS1', zone: 'Storage' },
    { name: 'Cold Room A', code: 'CRA', zone: 'Cold Storage' },
    { name: 'Staff Change Room', code: 'SCR', zone: 'Facilities' },
  ];

  for (const area of areas) {
    const created = await prisma.area.create({
      data: { ...area, siteId: site.id },
    });

    // Auto-generate QR code
    const code = `BT-${Math.random().toString(36).substring(2, 10).toUpperCase()}-${Date.now().toString(36).toUpperCase().slice(-4)}`;
    await prisma.qRCode.create({
      data: {
        code,
        label: `${area.name} (${area.code})`,
        areaId: created.id,
        siteId: site.id,
      },
    });
  }

  // Create MCS template
  const mcsTemplate = await prisma.mCSTemplate.create({
    data: {
      name: 'Dry Plant Standard',
      description: 'Standard MCS for dry manufacturing plants — satellite dilution, no water-intensive methods',
      organizationId: org.id,
    },
  });

  // Add MCS items
  const mcsItems = [
    { category: 'Chemical', name: 'Satellite Dilution', unit: 'ppm', frequency: 'Per Shift', isDefault: true, sortOrder: 1 },
    { category: 'Chemical', name: 'QAC Sanitizer', unit: 'ppm', frequency: 'Daily', isDefault: true, sortOrder: 2 },
    { category: 'Chemical', name: 'Chlorine Solution', unit: 'ppm', frequency: 'Daily', isDefault: true, sortOrder: 3 },
    { category: 'Equipment', name: 'Pressure Washer', unit: 'bar', frequency: 'Weekly', isDefault: false, sortOrder: 4 },
    { category: 'Method', name: 'Dry Cleaning Protocol', unit: null, frequency: 'Daily', isDefault: true, sortOrder: 5 },
    { category: 'Method', name: 'Manual Dilution', unit: 'ml', frequency: 'As needed', isDefault: false, sortOrder: 6 },
    { category: 'PPE', name: 'Chemical Gloves', unit: null, frequency: 'Per Shift', isDefault: true, sortOrder: 7 },
    { category: 'PPE', name: 'Safety Goggles', unit: null, frequency: 'Per Shift', isDefault: true, sortOrder: 8 },
  ];

  for (const item of mcsItems) {
    await prisma.mCSItem.create({
      data: { ...item, templateId: mcsTemplate.id },
    });
  }

  // Apply MCS template to site
  const siteConfig = await prisma.siteMCSConfig.create({
    data: { siteId: site.id, templateId: mcsTemplate.id },
  });

  // Add an exception — water conductivity check (rare for dry plant)
  const waterItem = await prisma.mCSItem.create({
    data: {
      templateId: mcsTemplate.id,
      category: 'Method',
      name: 'Water Conductivity Check',
      unit: 'µS/cm',
      frequency: 'Monthly',
      isDefault: false,
      sortOrder: 99,
    },
  });

  await prisma.mCSException.create({
    data: {
      siteConfigId: siteConfig.id,
      mcsItemId: waterItem.id,
      type: 'ADD',
      reason: 'Dry plant but occasionally does water conductivity checks for audit compliance',
    },
  });

  // Disable manual dilution for this site (uses satellite only)
  const manualDilution = await prisma.mCSItem.findFirst({
    where: { templateId: mcsTemplate.id, name: 'Manual Dilution' },
  });

  if (manualDilution) {
    await prisma.mCSException.create({
      data: {
        siteConfigId: siteConfig.id,
        mcsItemId: manualDilution.id,
        type: 'DISABLE',
        reason: 'This site uses satellite dilution exclusively — no manual dilution required',
      },
    });
  }

  console.log('Seed data created successfully!');
  console.log('---');
  console.log('Login credentials:');
  console.log('  Super Admin: admin@boikago.co.za / Admin123!');
  console.log('  Site Manager (mobile): manager@boikago.co.za / Site123!');
  console.log('  SHEQ Officer: sheq@boikago.co.za / Sheq123!');
  console.log('---');
  console.log(`Site: ${site.name} with ${areas.length} areas and QR codes`);
  console.log(`MCS Template: ${mcsTemplate.name} with ${mcsItems.length} items + 2 exceptions`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
