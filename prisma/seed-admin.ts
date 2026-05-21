import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const db = new PrismaClient();

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + 'exam-forge-salt').digest('hex');
}

async function seed() {
  console.log('🌱 Seeding default admin user...');

  const existing = await db.user.findUnique({
    where: { username: 'admin' },
  });

  if (existing) {
    console.log('✅ Admin user already exists, updating password...');
    await db.user.update({
      where: { username: 'admin' },
      data: {
        password: hashPassword('admin123'),
        displayName: 'مدير النظام',
        role: 'admin',
        isActive: true,
      },
    });
  } else {
    await db.user.create({
      data: {
        username: 'admin',
        password: hashPassword('admin123'),
        displayName: 'مدير النظام',
        role: 'admin',
        isActive: true,
      },
    });
    console.log('✅ Default admin user created successfully!');
    console.log('   Username: admin');
    console.log('   Password: admin123');
  }

  // Verify the user was created/updated
  const user = await db.user.findUnique({ where: { username: 'admin' } });
  console.log(`   ID: ${user?.id}`);
  console.log(`   Display Name: ${user?.displayName}`);
  console.log(`   Role: ${user?.role}`);
  console.log(`   Active: ${user?.isActive}`);

  await db.$disconnect();
}

seed().catch(async (e) => {
  console.error('❌ Seed error:', e);
  await db.$disconnect();
  process.exit(1);
});
