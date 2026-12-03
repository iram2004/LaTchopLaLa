// F-32 (Should) : reconcilier les transactions "en attente" depuis plus de 10 minutes
// en interrogeant l'API de l'agregateur. A implementer par B.
import cron from 'node-cron';

export function reconcilePendingPayments() {
  // TODO(B) : prisma.payment.findMany({ where: { status: 'PENDING', updatedAt: { lt: ... } } })
  //           puis provider.getStatus(externalRef) et mise a jour idempotente.
}

export function start() {
  cron.schedule('*/5 * * * *', reconcilePendingPayments);
}
