import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const PANORAMAS = {
  DELUXE: 'https://pannellum.org/images/alma.jpg',
  PREMIUM: 'https://pannellum.org/images/cerro-toco-0.jpg',
  LUXURY_SUITE: 'https://pannellum.org/images/bma-1.jpg',
};

const MENU_ITEMS = [
  {
    name: 'Royal Eggs Benedict',
    category: 'BREAKFAST',
    description: 'Poached organic eggs, smoked salmon, toasted brioche, and saffron hollandaise.',
    price: 28,
    isVeg: false,
    image: 'https://images.unsplash.com/photo-1608039829572-78524f79c4c7?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Truffle Brioche French Toast',
    category: 'BREAKFAST',
    description: 'Whipped mascarpone, wild berries, roasted pistachios, and aged maple.',
    price: 24,
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1484723091739-30a097e8f929?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Herb-Crusted Rack of Lamb',
    category: 'MAIN_COURSE',
    description: 'Served with truffle pomme purée, charred asparagus, and rosemary jus.',
    price: 68,
    isVeg: false,
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Wild Mushroom Saffron Risotto',
    category: 'MAIN_COURSE',
    description: 'Aged Parmigiano-Reggiano, chanterelle mushrooms, and cold-pressed white truffle oil.',
    price: 46,
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1476124369491-e7addf5db371?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Pan-Seared Chilean Sea Bass',
    category: 'MAIN_COURSE',
    description: 'Lemon beurre blanc, baby fennel, and crispy capers.',
    price: 62,
    isVeg: false,
    image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: '24K Gold Dark Chocolate Fondant',
    category: 'DESSERT',
    description: 'Molten Valrhona chocolate cake with Madagascar vanilla bean gelato.',
    price: 26,
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Rose & Pistachio Crème Brûlée',
    category: 'DESSERT',
    description: 'Silky infused custard crowned with caramelized demerara glass.',
    price: 20,
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1470124182917-cc6e71b22ecc?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Emerald Botanical Spritz',
    category: 'BEVERAGE',
    description: 'Fresh cucumber, elderflower, mint, sparkling mineral water, and lime.',
    price: 16,
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Artisan Single-Origin Espresso Service',
    category: 'BEVERAGE',
    description: 'Freshly pulled double espresso accompanied by handmade almond biscotti.',
    price: 12,
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80',
  },
];

async function main() {
  console.log('✦ Seeding Phase 3 menu items & 360° room tours...');

  for (const item of MENU_ITEMS) {
    await prisma.menuItem.upsert({
      where: { name: item.name },
      update: item,
      create: item,
    });
  }

  const rooms = await prisma.room.findMany();
  for (const room of rooms) {
    if (!room.panoramaUrl) {
      await prisma.room.update({
        where: { id: room.id },
        data: { panoramaUrl: PANORAMAS[room.category] || PANORAMAS.DELUXE },
      });
    }
  }

  console.log(`✦ Seeded ${MENU_ITEMS.length} in-room dining items and updated ${rooms.length} room 360° panorama links.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
