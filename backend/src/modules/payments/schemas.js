import { z } from 'zod';

export const uuidSchema = z.string().uuid('UUID invalide');

const orderId = uuidSchema;

export const initiatePaymentSchema = z
  .object({
    orderId: orderId.optional(),
    commandeId: orderId.optional(),
  })
  .refine((data) => data.orderId ?? data.commandeId, {
    message: 'orderId (ou commandeId) requis',
    path: ['orderId'],
  })
  .transform((data) => ({ orderId: data.orderId ?? data.commandeId }));

export const orderIdParamsSchema = z.object({ orderId });

export const paymentIdParamsSchema = z.object({ id: orderId });

export const webhookSchema = z
  .object({
    externalRef: z.string().min(1),
    status: z.enum(['SUCCEEDED', 'FAILED', 'EXPIRED']),
    amount: z.number().int().nonnegative(),
    currency: z.string().min(1),
  })
  .passthrough();
