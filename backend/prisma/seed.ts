/**
 * Seed de datos iniciales — solo usuario administrador
 */
import 'dotenv/config';
import prisma from '../src/db';
import bcrypt from 'bcryptjs';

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
