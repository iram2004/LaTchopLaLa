// Schemas Zod de validation des entrees du module "deliveries".
import { z } from 'zod';

export const uuidSchema = z.string().uuid('UUID invalide');

export const deliveryIdParamsSchema = z.object({ id: uuidSchema });

// Statuts canoniques (enum Prisma DeliveryStatus reel).
export const DELIVERY_STATUS = Object.freeze({
  AVAILABLE: 'AVAILABLE',
  ACCEPTED: 'ACCEPTED',
  PICKED_UP: 'PICKED_UP',
  DELIVERING: 'DELIVERING',
  DELIVERED: 'DELIVERED',
});

// Alias FR acceptes en entree, normalises vers le statut canonique (aucun statut invente).
const PICKED_UP_VALUES = [DELIVERY_STATUS.PICKED_UP, 'RECUPEREE'];
const DELIVERING_VALUES = [DELIVERY_STATUS.DELIVERING, 'EN_COURS'];

// F-45 : statuts intermediaires que le livreur peut poser lui-meme.
// Le statut final (DELIVERED / LIVREE) exige la confirmation par code a 4 chiffres
// via POST /deliveries/:id/valider (jamais via PATCH /statut).
const COURIER_SETTABLE_VALUES = [...PICKED_UP_VALUES, ...DELIVERING_VALUES];

export const updateStatusSchema = z
  .object({
    // Nom de champ canonique (repo) + alias FR.
    status: z.enum(COURIER_SETTABLE_VALUES).optional(),
    statut: z.enum(COURIER_SETTABLE_VALUES).optional(),
  })
  .refine((data) => data.status ?? data.statut, {
    message: 'statut requis',
    path: ['statut'],
  })
  .transform((data) => {
    const raw = data.status ?? data.statut;
    const targetStatus = PICKED_UP_VALUES.includes(raw)
      ? DELIVERY_STATUS.PICKED_UP
      : DELIVERY_STATUS.DELIVERING;
    return { targetStatus };
  });

// Code de confirmation a 4 chiffres (F-45).
const confirmationCodeSchema = z.string().regex(/^\d{4}$/, 'Code de confirmation invalide');

export const validateDeliverySchema = z
  .object({
    codeConfirmation: confirmationCodeSchema.optional(),
    confirmationCode: confirmationCodeSchema.optional(),
  })
  .refine((data) => data.codeConfirmation ?? data.confirmationCode, {
    message: 'codeConfirmation requis',
    path: ['codeConfirmation'],
  })
  .transform((data) => ({ confirmationCode: data.codeConfirmation ?? data.confirmationCode }));
