/**
 * Seed de datos iniciales — solo usuario administrador
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import bcrypt from 'bcryptjs';

const adapter = new PrismaBetterSqlite3({ url: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const hash = await bcrypt.hash('admin123', 10);
  const admin = await prisma.usuario.upsert({
    where: { username: 'jscAdmin' },
    update: {},
    create: {
      username: 'jscAdmin',
      password_hash: hash,
      rol: 'ADMIN',
    },
  });
  console.log('✅ Admin creado/existente:', admin.username);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
