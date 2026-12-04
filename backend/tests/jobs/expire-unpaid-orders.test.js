import { jest } from '@jest/globals';

const prismaMock = {
  order: { findMany: jest.fn(), updateMany: jest.fn() },
  orderStatusHistory: { create: jest.fn() },
};

beforeEach(() => {
  jest.clearAllMocks();
  prismaMock.$transaction = jest.fn((callback) => callback(prismaMock));
});

jest.unstable_mockModule('../../src/core/prisma.js', () => ({ prisma: prismaMock }));
jest.unstable_mockModule('../../src/core/logger.js', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

const { expireUnpaidOrders } = await import('../../src/jobs/expire-unpaid-orders.js');
const { ORDER_STATUS } = await import('../../src/core/constants/orderStatus.js');

test('cancels PENDING_PAYMENT orders older than 30 minutes', async () => {
  prismaMock.order.findMany.mockResolvedValue([{ id: 'o1' }, { id: 'o2' }]);
  prismaMock.order.updateMany.mockResolvedValue({ count: 1 });
  const now = new Date('2026-01-01T01:00:00Z');

  const result = await expireUnpaidOrders(now);

  const where = prismaMock.order.findMany.mock.calls[0][0].where;
  expect(where.status).toBe(ORDER_STATUS.PENDING_PAYMENT);
  expect(where.createdAt.lt).toEqual(new Date('2026-01-01T00:30:00Z'));
  expect(prismaMock.order.updateMany).toHaveBeenCalledWith({
    where: { id: 'o1', status: ORDER_STATUS.PENDING_PAYMENT },
    data: { status: ORDER_STATUS.CANCELLED },
  });
  expect(prismaMock.orderStatusHistory.create).toHaveBeenCalledWith({
    data: { orderId: 'o1', status: ORDER_STATUS.CANCELLED, actorId: null },
  });
  expect(result).toEqual({ scanned: 2, expired: 2 });
});

test('no stale orders -> nothing done', async () => {
  prismaMock.order.findMany.mockResolvedValue([]);
  const result = await expireUnpaidOrders(new Date());
  expect(prismaMock.order.updateMany).not.toHaveBeenCalled();
  expect(result).toEqual({ scanned: 0, expired: 0 });
});

test('concurrent change (updateMany count 0) -> not counted', async () => {
  prismaMock.order.findMany.mockResolvedValue([{ id: 'o1' }]);
  prismaMock.order.updateMany.mockResolvedValue({ count: 0 });
  const result = await expireUnpaidOrders(new Date());
  expect(prismaMock.orderStatusHistory.create).not.toHaveBeenCalled();
  expect(result.expired).toBe(0);
});
