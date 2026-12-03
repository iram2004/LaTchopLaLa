// Logique metier du module "restaurants" (acces base via prisma depuis ../../core/prisma.js).
import { prisma } from '../../core/prisma.js';
import { notFound } from '../../core/errors.js';

const managedRestaurantFields = {
  id: true,
  name: true,
  description: true,
  cuisine: true,
  photo: true,
  openingHours: true,
  deliveryZone: true,
  deliveryFee: true,
  estimatedMins: true,
  isOpen: true,
  status: true,
  createdAt: true,
  updatedAt: true,
};

export function createRestaurantsService({ database = prisma } = {}) {
  return {
    async listOwnedRestaurants(ownerId) {
      return database.restaurant.findMany({
        where: { ownerId },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        select: managedRestaurantFields,
      });
    },

    async createRestaurant(ownerId, input) {
      return database.restaurant.create({
        data: {
          ...input,
          ownerId,
          status: 'PENDING',
          isOpen: false,
        },
        select: managedRestaurantFields,
      });
    },

    async getOwnedRestaurant(ownerId, id) {
      const restaurant = await database.restaurant.findFirst({
        where: { id, ownerId },
        select: managedRestaurantFields,
      });
      if (!restaurant) throw notFound('Restaurant introuvable');
      return restaurant;
    },

    async updateOwnedRestaurant(ownerId, id, input) {
      const where = { id, ownerId };
      const result = await database.restaurant.updateMany({
        where,
        data: input,
      });
      if (result.count === 0) throw notFound('Restaurant introuvable');
      return database.restaurant.findFirst({ where, select: managedRestaurantFields });
    },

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
export const {
  createRestaurant,
  getOwnedRestaurant,
  listOwnedRestaurants,
  listRestaurants,
  updateOwnedRestaurant,
} = restaurantsService;
