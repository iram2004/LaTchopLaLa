// Proprietaire : A. Comptes de demonstration pour chaque role (mot de passe : Password123!).
import bcrypt from 'bcrypt';

export default async function seed(prisma) {
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const users = [
    { name: 'Admin LaTchopLaLa', email: 'admin@latchoplala.test', role: 'ADMIN' },
    { name: 'Client Test', email: 'client@latchoplala.test', role: 'CLIENT' },
    { name: 'Restaurateur Test', email: 'resto@latchoplala.test', role: 'RESTAURATEUR' },
    { name: 'Livreur Test', email: 'livreur@latchoplala.test', role: 'COURIER', isAvailable: true },
  ];
  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { ...u, phone: '+237600000000', passwordHash, status: 'ACTIVE' },
    });
  }
}
