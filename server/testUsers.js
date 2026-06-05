require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const bcrypt = require('bcrypt');
async function run() {
  const h = await bcrypt.hash('password123', 10);
  await prisma.user.updateMany({ data: { password: h }});
  console.log('All passwords reset to password123');
}
run().finally(() => prisma.$disconnect());
