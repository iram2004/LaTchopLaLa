import cron from 'node-cron';
import { prisma } from '../core/prisma.js';
import { logger } from '../core/logger.js';
import { ORDER_STATUS, canTransition } from '../core/constants/orderStatus.js';

const UNPAID_AFTER_MS = 30 * 60 * 1000;
const SCHEDULE = '*/10 * * * *';

export async function expireUnpaidOrders(now = new Date()) {
  const threshold = new Date(now.getTime() - UNPAID_AFTER_MS);
  const stale = await prisma.order.findMany({
    where: { status: ORDER_STATUS.PENDING_PAYMENT, createdAt: { lt: threshold } },
    select: { id: true },
    orderBy: { createdAt: 'asc' },
  });

  logger.info({ count: stale.length }, 'Expiration commandes impayees: scan');

  let expired = 0;
  for (const { id } of stale) {
    try {
      const cancelled = await cancelUnpaidOrder(id);
      if (cancelled) expired += 1;
    } catch (error) {
      logger.error({ err: error, orderId: id }, 'Expiration commande impayee: erreur, poursuite');
    }
  }

  logger.info({ scanned: stale.length, expired }, 'Expiration commandes impayees: termine');
  return { scanned: stale.length, expired };
}

async function cancelUnpaidOrder(orderId) {
  if (!canTransition(ORDER_STATUS.PENDING_PAYMENT, ORDER_STATUS.CANCELLED)) return false;
  return prisma.$transaction(async (tx) => {
    const orderUpdate = await tx.order.updateMany({
      where: { id: orderId, status: ORDER_STATUS.PENDING_PAYMENT },
      data: { status: ORDER_STATUS.CANCELLED },
    });
    if (orderUpdate.count !== 1) return false;
    await tx.orderStatusHistory.create({
      data: { orderId, status: ORDER_STATUS.CANCELLED, actorId: null },
    });
    return true;
  });
}

export function start() {
  cron.schedule(SCHEDULE, () => {
    expireUnpaidOrders().catch((error) =>
      logger.error({ err: error }, 'Expiration commandes impayees: execution echouee'),
    );
  });
  logger.info({ schedule: SCHEDULE }, 'Expiration commandes impayees job scheduled');
}
