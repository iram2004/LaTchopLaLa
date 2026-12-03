import { jest } from '@jest/globals';
import { restaurantListQuerySchema } from '../schemas.js';
import { createRestaurantsService } from '../service.js';

function createDatabase({ total = 0, items = [] } = {}) {
  const database = {
    restaurant: {
      count: jest.fn().mockResolvedValue(total),
      findMany: jest.fn().mockResolvedValue(items),
    },
  };
  database.$transaction = jest.fn((operations) => Promise.all(operations));
  return database;
}

describe('restaurant list query schema', () => {
  it('sets pagination defaults and validates filters', () => {
    expect(restaurantListQuerySchema.parse({})).toEqual({ page: 1, size: 20 });
    expect(
      restaurantListQuerySchema.safeParse({
        page: 0,
        size: 101,
        minRating: 5.1,
        minPrice: 3000,
        maxPrice: 1000,
      }).success,
    ).toBe(false);
  });
});

describe('restaurants service', () => {
  it('lists only active and open restaurants with stable pagination', async () => {
    const database = createDatabase({
      total: 1,
      items: [{ id: 'restaurant-id', name: 'Chez Mama' }],
    });
    const service = createRestaurantsService({ database });

    const result = await service.listRestaurants({ page: 2, size: 5 });

    const expectedWhere = { status: 'ACTIVE', isOpen: true };
    expect(database.restaurant.count).toHaveBeenCalledWith({ where: expectedWhere });
    expect(database.restaurant.findMany).toHaveBeenCalledWith({
      where: expectedWhere,
      skip: 5,
      take: 5,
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
    });
    expect(result).toEqual({
      items: [{ id: 'restaurant-id', name: 'Chez Mama' }],
      pagination: { page: 2, size: 5, total: 1, totalPages: 1 },
    });
  });

  it('applies name, cuisine, rating and available-dish price filters', async () => {
    const database = createDatabase({ total: 0 });
    const service = createRestaurantsService({ database });
    const query = restaurantListQuerySchema.parse({
      search: 'mama',
      cuisine: 'camerounaise',
      minRating: '4.5',
      minPrice: '1000',
      maxPrice: '3000',
    });

    await service.listRestaurants(query);

    expect(database.restaurant.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: 'ACTIVE',
          isOpen: true,
          name: { contains: 'mama', mode: 'insensitive' },
          cuisine: { contains: 'camerounaise', mode: 'insensitive' },
          avgRating: { gte: 4.5 },
          categories: {
            some: {
              dishes: {
                some: {
                  available: true,
                  hidden: false,
                  price: { gte: 1000, lte: 3000 },
                },
              },
            },
          },
        },
        skip: 0,
        take: 20,
      }),
    );
  });
});
