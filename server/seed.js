const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  // Clear existing data
  await prisma.campaignRecipient.deleteMany();
  await prisma.eventInvite.deleteMany();
  await prisma.document.deleteMany();
  await prisma.task.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.event.deleteMany();
  await prisma.contact.deleteMany();
  await prisma.companyProfile.deleteMany();
  await prisma.user.deleteMany();

  const hashedPassword = await bcrypt.hash('password123', 10);

  // Users
  const usersData = [
    { name: 'Admin User', email: 'admin@crm.com', password: hashedPassword, role: 'ADMIN' },
    { name: 'Sales One', email: 'sales1@crm.com', password: hashedPassword, role: 'SALES' },
    { name: 'Sales Two', email: 'sales2@crm.com', password: hashedPassword, role: 'SALES' },
    { name: 'Manager One', email: 'manager1@crm.com', password: hashedPassword, role: 'MANAGER' },
    { name: 'Manager Two', email: 'manager2@crm.com', password: hashedPassword, role: 'MANAGER' },
  ];
  
  const users = await Promise.all(usersData.map(u => prisma.user.create({ data: u })));
  const admin = users[0];
  const salesUsers = [users[1], users[2]];

  // Company Profile
  await prisma.companyProfile.create({
    data: {
      name: 'PT Maju Bersama Teknologi',
      tagline: 'Solusi CRM Terdepan untuk Bisnis Anda',
      description: 'Kami adalah perusahaan penyedia layanan CRM yang terintegrasi dan mudah digunakan. Visi kami adalah membantu bisnis berkembang melalui pengelolaan data pelanggan yang cerdas.',
      vision: 'Menjadi platform CRM nomor 1 di Asia Tenggara pada 2030',
      mission: '1. Memberikan solusi inovatif\n2. Meningkatkan efisiensi bisnis\n3. Kepuasan pelanggan',
      address: 'Jl. Sudirman No. 123, Jakarta',
      phone: '+62 812 3456 7890',
      email: 'info@majubersama.tech',
      website: 'www.majubersama.tech',
      instagram: '@majubersama.tech',
      linkedin: 'PT Maju Bersama Teknologi',
      facebook: 'MajuBersamaTech',
      updatedById: admin.id
    }
  });

  // Contacts
  const statuses = ['LEAD', 'PROSPECT', 'CUSTOMER', 'CHURNED'];
  const sources = ['MANUAL', 'IMPORT', 'CAMPAIGN'];
  const contactsData = [];

  for (let i = 1; i <= 20; i++) {
    contactsData.push({
      name: `Contact Name ${i}`,
      email: `contact${i}@example.com`,
      phone: `0812000000${i.toString().padStart(2, '0')}`,
      company: `Company ${Math.ceil(i/4)}`,
      status: statuses[i % 4],
      source: sources[i % 3],
      tags: ['dummy', `tag${i % 3}`],
      assignedToId: salesUsers[i % 2].id
    });
  }

  const contacts = await Promise.all(contactsData.map(c => prisma.contact.create({ data: c })));

  // Tasks
  const taskStatuses = ['TODO', 'IN_PROGRESS', 'DONE'];
  const taskPriorities = ['LOW', 'MEDIUM', 'HIGH'];
  const tasksData = [];

  for (let i = 1; i <= 10; i++) {
    tasksData.push({
      title: `Task Title ${i}`,
      description: `Follow up with contact ${i}`,
      status: taskStatuses[i % 3],
      priority: taskPriorities[i % 3],
      dueDate: new Date(Date.now() + i * 86400000), // Next days
      assignedToId: salesUsers[i % 2].id,
      contactId: contacts[i].id
    });
  }

  await Promise.all(tasksData.map(t => prisma.task.create({ data: t })));

  // Events
  const event1 = await prisma.event.create({
    data: {
      title: 'Product Launch 2026',
      description: 'Launching our new module',
      date: new Date(Date.now() + 7 * 86400000), // 7 days later
      location: 'Jakarta Convention Center',
      status: 'PUBLISHED',
      createdById: admin.id
    }
  });

  const event2 = await prisma.event.create({
    data: {
      title: 'Webinar: Sales 101',
      description: 'Basic sales strategies',
      date: new Date(Date.now() - 7 * 86400000), // 7 days ago
      location: 'Zoom',
      status: 'DONE',
      createdById: admin.id
    }
  });

  await prisma.eventInvite.createMany({
    data: [
      { eventId: event1.id, contactId: contacts[0].id, status: 'INVITED' },
      { eventId: event1.id, contactId: contacts[1].id, status: 'INVITED' },
      { eventId: event2.id, contactId: contacts[2].id, status: 'ATTENDED', followUpSent: true },
      { eventId: event2.id, contactId: contacts[3].id, status: 'NO_SHOW', followUpSent: false },
    ]
  });

  // Campaigns
  const campaign1 = await prisma.campaign.create({
    data: {
      title: 'Summer Promo',
      subject: 'Get 50% off this summer!',
      bodyHtml: '<h1>Promo!</h1><p>Enjoy our summer sale.</p>',
      status: 'DRAFT',
      createdById: admin.id
    }
  });

  const campaign2 = await prisma.campaign.create({
    data: {
      title: 'Newsletter Q2',
      subject: 'Updates for Q2 2026',
      bodyHtml: '<h1>Newsletter</h1><p>Here are the updates.</p>',
      status: 'SCHEDULED',
      scheduledAt: new Date(Date.now() + 2 * 86400000),
      createdById: admin.id
    }
  });

  const campaign3 = await prisma.campaign.create({
    data: {
      title: 'Welcome Campaign',
      subject: 'Welcome to our platform',
      bodyHtml: '<h1>Welcome!</h1><p>We are glad to have you.</p>',
      status: 'SENT',
      sentAt: new Date(Date.now() - 3 * 86400000),
      createdById: admin.id
    }
  });

  await prisma.campaignRecipient.createMany({
    data: [
      { campaignId: campaign3.id, contactId: contacts[4].id, opened: true, clicked: false, sentAt: new Date() },
      { campaignId: campaign3.id, contactId: contacts[5].id, opened: true, clicked: true, sentAt: new Date() },
      { campaignId: campaign3.id, contactId: contacts[6].id, opened: false, clicked: false, sentAt: new Date() },
    ]
  });

  // Documents
  const docsData = [];
  for (let i = 1; i <= 5; i++) {
    docsData.push({
      title: `Contract Template ${i}`,
      fileName: `contract-${i}.pdf`,
      fileUrl: `/uploads/documents/contract-${i}.pdf`,
      fileType: 'pdf',
      fileSize: 1024 * i,
      uploadedById: admin.id
    });
  }

  await Promise.all(docsData.map(d => prisma.document.create({ data: d })));

  console.log('Seeding completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
