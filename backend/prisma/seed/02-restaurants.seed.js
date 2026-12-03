// Proprietaire : A. Un restaurant de demonstration avec categories et plats.
// Ordre garanti par le prefixe numerique du nom de fichier (01 = comptes, 02 = restaurants).
export default async function seed(prisma) {
  const owner = await prisma.user.findUnique({ where: { email: 'resto@latchoplala.test' } });
  if (!owner || (await prisma.restaurant.count()) > 0) return;

  await prisma.restaurant.create({
    data: {
      ownerId: owner.id,
      name: 'Chez Mama Demo',
      description: 'Cuisine locale de demonstration',
      cuisine: 'Camerounaise',
      deliveryZone: 'Centre-ville',
      deliveryFee: 500,
      isOpen: true,
      status: 'ACTIVE',
      categories: {
        create: [
          {
            name: 'Plats',
            position: 1,
            dishes: {
              create: [
                { name: 'Ndole et plantain', description: 'Ndole aux crevettes', price: 2500 },
                { name: 'Poulet DG', description: 'Poulet, plantain, legumes', price: 3500 },
              ],
            },
          },
          {
            name: 'Boissons',
            position: 2,
            dishes: { create: [{ name: 'Jus de gingembre', price: 500 }] },
          },
        ],
      },
    },
  });
}
