// Logique metier du module "restaurants" (acces base via prisma depuis ../../core/prisma.js).
import { prisma } from '../../core/prisma.js';

export function createRestaurantsService({ database = prisma } = {}) {
  return {
    async listRestaurants({
      page = 1,
      size = 20,
      search,
      cuisine,
      minRating,
      minPrice,
      maxPrice,
    } = {}) {
      const hasPriceFilter = minPrice !== undefined || maxPrice !== undefined;
      const where = {
        status: 'ACTIVE',
        isOpen: true,
        ...(search && { name: { contains: search, mode: 'insensitive' } }),
        ...(cuisine && { cuisine: { contains: cuisine, mode: 'insensitive' } }),
        ...(minRating !== undefined && { avgRating: { gte: minRating } }),
        ...(hasPriceFilter && {
          categories: {
            some: {
              dishes: {
                some: {
                  available: true,
                  hidden: false,
                  price: {
                    ...(minPrice !== undefined && { gte: minPrice }),
                    ...(maxPrice !== undefined && { lte: maxPrice }),
                  },
                },
              },
            },
          },
        }),
      };
      const skip = (page - 1) * size;
      const [total, items] = await database.$transaction([
        database.restaurant.count({ where }),
        database.restaurant.findMany({
          where,
          skip,
          take: size,
          orderBy: [{ name: 'asc' }, { id: 'asc' }],
          select: {
            id: true,
            name: true,
            cuisine: true,
            photo: true,
            avgRating: true,
            estimatedMins: true,
            deliveryFee: true,
          },
        }),
      ]);

      return {
        items,
        pagination: {
          page,
          size,
          total,
          totalPages: Math.ceil(total / size),
        },
      };
    },
  };
}

const restaurantsService = createRestaurantsService();
export const { listRestaurants } = restaurantsService;
