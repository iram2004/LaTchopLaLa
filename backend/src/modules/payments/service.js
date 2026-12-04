import crypto from 'node:crypto';
import { prisma } from '../../core/prisma.js';
import { env } from '../../config/env.js';
import { ORDER_STATUS, canTransition } from '../../core/constants/orderStatus.js';
import { PAYMENT_STATUS } from '../../core/constants/paymentStatus.js';
import { badRequest, conflict, forbidden, notFound, unauthorized } from '../../core/errors.js';
import { getPaymentProvider } from './providers/index.js';
import { webhookSchema } from './schemas.js';

const ACTIVE_PAYMENT_STATUSES = [PAYMENT_STATUS.INITIATED, PAYMENT_STATUS.PENDING];

export async function initiatePayment(orderId, actorId) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw notFound('Commande introuvable');
  if (order.clientId !== actorId) throw forbidden('Vous ne pouvez pas payer cette commande');
  if (order.status !== ORDER_STATUS.PENDING_PAYMENT) {
    throw conflict(`Commande non payable dans l'etat ${order.status}`);
  }

  const amount = order.total;
  if (!Number.isInteger(amount) || amount < 0) throw conflict('Montant de commande invalide');

  const currency = env.PAYMENT_CURRENCY;
  const reference = `LTP-${crypto.randomUUID()}`;

  const provider = getPaymentProvider();
  let providerResult = {};
  try {
    providerResult =
      (await provider.initiate({
        reference,
        amount,
        currency,
        returnUrl: `${env.FRONTEND_URL}/orders/${order.id}`,
      })) ?? {};
  } catch (error) {
    throw badRequest(`Initiation refusee par le prestataire : ${error.message}`);
  }

  const externalRef = providerResult.externalRef ?? reference;

  const payment = await prisma.$transaction(async (tx) =>
    tx.payment.create({
      data: {
        orderId: order.id,
        provider: env.PAYMENT_PROVIDER,
        externalRef,
        amount,
        currency,
        status: PAYMENT_STATUS.PENDING,
      },
    }),
  );

  return {
    paymentId: payment.id,
    externalRef: payment.externalRef,
    status: payment.status,
    amount: payment.amount,
    currency: payment.currency,
    redirectUrl:
      providerResult.redirectUrl ??
      `${env.FRONTEND_URL}/mock-payment?ref=${encodeURIComponent(payment.externalRef)}`,
  };
}

export async function processWebhook(rawBody, headers) {
  const provider = getPaymentProvider();

  let payload;
  try {
    payload = provider.parseWebhook(rawBody, headers);
  } catch {
    throw unauthorized('Signature webhook invalide');
  }

  const parsed = webhookSchema.safeParse(payload);
  if (!parsed.success) {
    throw badRequest('Webhook invalide', parsed.error.flatten().fieldErrors);
  }
  const event = parsed.data;

  const succeeded = event.status === 'SUCCEEDED';
  const targetPaymentStatus = succeeded
    ? PAYMENT_STATUS.SUCCEEDED
    : event.status === 'EXPIRED'
      ? PAYMENT_STATUS.EXPIRED
      : PAYMENT_STATUS.FAILED;
  const targetOrderStatus = succeeded ? ORDER_STATUS.PAID : ORDER_STATUS.PAYMENT_FAILED;

  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { externalRef: event.externalRef },
      include: { order: true },
    });
    if (!payment) throw notFound('Paiement introuvable pour cette reference');

    if (
      payment.amount !== event.amount ||
      payment.currency.toUpperCase() !== event.currency.toUpperCase()
    ) {
      throw badRequest('Montant ou devise du webhook incoherent');
    }

    if (payment.status === targetPaymentStatus) {
      return { payment, order: payment.order, alreadyProcessed: true };
    }
    if (!ACTIVE_PAYMENT_STATUSES.includes(payment.status)) {
      throw conflict(`Paiement non modifiable dans l'etat ${payment.status}`);
    }

    const order = await tx.order.findUnique({ where: { id: payment.orderId } });
    if (!order) throw notFound('Commande introuvable');

    const paymentUpdate = await tx.payment.updateMany({
      where: { id: payment.id, status: { in: ACTIVE_PAYMENT_STATUSES } },
      data: {
        status: targetPaymentStatus,
        webhookPayload: event,
        lastWebhookAt: new Date(),
      },
    });
    if (paymentUpdate.count !== 1) {
      const current = await tx.payment.findUnique({ where: { id: payment.id } });
      if (current?.status === targetPaymentStatus) {
        return { payment: current, order, alreadyProcessed: true };
      }
      throw conflict('Paiement modifie simultanement');
    }

    let updatedOrder = order;
    if (order.status !== targetOrderStatus) {
      if (!canTransition(order.status, targetOrderStatus)) {
        throw conflict(
          `Transition de commande interdite : ${order.status} -> ${targetOrderStatus}`,
        );
      }
      const orderUpdate = await tx.order.updateMany({
        where: { id: order.id, status: order.status },
        data: { status: targetOrderStatus },
      });
      if (orderUpdate.count !== 1) throw conflict('Commande modifiee simultanement');
      await tx.orderStatusHistory.create({
        data: { orderId: order.id, status: targetOrderStatus, actorId: null },
      });
      updatedOrder = await tx.order.findUnique({ where: { id: order.id } });
    }

    const updatedPayment = await tx.payment.findUnique({ where: { id: payment.id } });
    return { payment: updatedPayment, order: updatedOrder, alreadyProcessed: false };
  });
}
