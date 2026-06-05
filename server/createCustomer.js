require('dotenv').config();
const { PrismaClient } = require('../node_modules/@prisma/client');
const bcrypt = require('bcrypt');
const prisma = new PrismaClient();

async function main() {
  try {
    const hashedPassword = await bcrypt.hash('password123', 10);
    
    // Check if user exists
    const existing = await prisma.user.findUnique({
      where: { email: 'customer@crm.com' }
    });
    
    if (existing) {
      console.log('Customer already exists!');
      return;
    }

    const user = await prisma.user.create({
      data: {
        name: 'Demo Customer',
        email: 'customer@crm.com',
        password: hashedPassword,
        role: 'CUSTOMER',
      },
    });
    console.log('Customer created successfully:', user.email);
  } catch (error) {
    console.error('Error creating customer:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
