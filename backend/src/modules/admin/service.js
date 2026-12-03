// Logique metier du module "admin" (acces base via prisma depuis ../../core/prisma.js).
// Aucune autre logique ici ; aucun statut invente : on utilise les enums Prisma reels
// (Role, UserStatus, OrderStatus, PaymentStatus, DeliveryStatus, RestaurantStatus, PromoType)
// et les constantes de ../../core/constants/. On ne modifie aucun autre module.
import nodemailer from 'nodemailer';
import { prisma } from '../../core/prisma.js';
import { badRequest, notFound, conflict } from '../../core/errors.js';
import { ROLES } from '../../core/constants/roles.js';
import { ORDER_STATUS, canTransition } from '../../core/constants/orderStatus.js';
import { PAYMENT_STATUS } from '../../core/constants/paymentStatus.js';
import { env } from '../../config/env.js';
import { getPaymentProvider } from '../payments/providers/index.js';

// Roles d'un "partenaire" (F-04) : restaurateur ou livreur.
const PARTNER_ROLES = [ROLES.RESTAURATEUR, ROLES.COURIER];

// UserStatus reels (Prisma) : ACTIVE | PENDING | SUSPENDED. Rien d'autre.
const USER_STATUS_ACTIVE = 'ACTIVE';
const USER_STATUS_SUSPENDED = 'SUSPENDED';

// DeliveryStatus reels (Prisma) : AVAILABLE | ACCEPTED | PICKED_UP | DELIVERING | DELIVERED.
// Pas d'etat "assigne" : une course attribuee manuellement passe en ACCEPTED.
const DELIVERY_STATUS_AVAILABLE = 'AVAILABLE';
const DELIVERY_STATUS_ACCEPTED = 'ACCEPTED';
const DELIVERY_ASSIGNABLE = [DELIVERY_STATUS_AVAILABLE, DELIVERY_STATUS_ACCEPTED];

// PaymentStatus reels (Prisma) : INITIATED | PENDING | SUCCEEDED | FAILED | EXPIRED |
// PARTIALLY_REFUNDED | REFUNDED. Remboursement possible depuis SUCCEEDED / PARTIALLY_REFUNDED.
const REFUNDABLE_PAYMENT_STATUSES = [PAYMENT_STATUS.SUCCEEDED, PAYMENT_STATUS.PARTIALLY_REFUNDED];

// OrderStatus reels (Prisma). Une commande "payee" = au-dela de PENDING_PAYMENT.
const NON_PAID_ORDER_STATUSES = [ORDER_STATUS.PENDING_PAYMENT, ORDER_STATUS.PAYMENT_FAILED];
// Ensemble "commande payee" pour le chiffre d'affaires (F-55), tire des statuts reels.
const PAID_ORDER_STATUSES = [
  ORDER_STATUS.PAID,
  ORDER_STATUS.ACCEPTED,
  ORDER_STATUS.PREPARING,
  ORDER_STATUS.READY,
  ORDER_STATUS.DELIVERING,
  ORDER_STATUS.COLLECTED,
  ORDER_STATUS.DELIVERED,
  ORDER_STATUS.REFUNDED,
];

// F-56 : Complaint.status est une chaine OPEN | IN_PROGRESS | CLOSED (pas d'enum Prisma).
const COMPLAINT_STATUS = Object.freeze({
  OPEN: 'OPEN',
  IN_PROGRESS: 'IN_PROGRESS',
  CLOSED: 'CLOSED',
});
// Stricte : OPEN -> IN_PROGRESS -> CLOSED ; pas de saut, pas de retour, CLOSED terminal.
const COMPLAINT_TRANSITIONS = Object.freeze({
  [COMPLAINT_STATUS.OPEN]: [COMPLAINT_STATUS.IN_PROGRESS],
  [COMPLAINT_STATUS.IN_PROGRESS]: [COMPLAINT_STATUS.CLOSED],
  [COMPLAINT_STATUS.CLOSED]: [],
});

// --- Helpers internes -------------------------------------------------------

// Notification best-effort (modele Notification) + e-mail best-effort.
// N'echoue jamais : une notification ne doit pas annuler l'action admin.
let mailer = null;
function getMailer() {
  if (mailer) return mailer;
  mailer = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
  return mailer;
}

async function notify(userId, type, content, { email, subject } = {}) {
  try {
    await prisma.notification.create({ data: { userId, type, content } });
  } catch {
    // notification non bloquante
  }
  if (email) {
    try {
      await getMailer().sendMail({
        from: env.MAIL_FROM,
        to: email,
        subject: subject ?? content,
        text: content,
      });
    } catch {
      // e-mail non bloquant
    }
  }
}

// Detecte la violation d'unicite Prisma (ex. code promo deja existant).
function isUniqueConstraintError(err) {
  return err && err.code === 'P2002';
}

// Detecte la violation de cle etrangere Prisma (suppression bloquee).
function isForeignKeyConstraintError(err) {
  return err && err.code === 'P2003';
}

// Ne jamais renvoyer de donnees sensibles (passwordHash) ni de secrets.
function sanitizeUser(user) {
  if (!user) return user;
  const safe = { ...user };
  delete safe.passwordHash;
  return safe;
}

// --- F-04 : validation d'un compte professionnel ---------------------------

export async function validatePartner(userId, actorId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw notFound('Utilisateur introuvable');
  if (!PARTNER_ROLES.includes(user.role)) {
    throw badRequest('Seul un compte restaurateur ou livreur peut etre valide');
  }
  if (user.status === USER_STATUS_ACTIVE) {
    throw conflict('Ce compte est deja actif'); // on ne peut pas valider un compte deja actif
  }
  // Accepte PENDING -> ACTIVE (validation F-04) et SUSPENDED -> ACTIVE (reactivation).
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { status: USER_STATUS_ACTIVE },
  });
  await notify(
    user.id,
    'ACCOUNT_VALIDATED',
    'Votre compte professionnel a ete valide. Vous pouvez maintenant vous connecter.',
    { email: user.email, subject: 'LaTchopLaLa - compte valide' },
  );
  return { ...sanitizeUser(updated), actorId };
}

// --- F-52 : suspendre un compte professionnel ------------------------------

export async function suspendPartner(userId, actorId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw notFound('Utilisateur introuvable');
  if (!PARTNER_ROLES.includes(user.role)) {
    throw badRequest('Seul un compte restaurateur ou livreur peut etre suspendu');
  }
  if (user.status === USER_STATUS_SUSPENDED) {
    throw conflict('Ce compte est deja suspendu');
  }
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { status: USER_STATUS_SUSPENDED, isAvailable: false },
  });
  // Un compte suspendu ne peut plus se connecter : a imposer dans auth (module non modifie).
  await notify(
    user.id,
    'ACCOUNT_SUSPENDED',
    'Votre compte a ete suspendu. Contactez l administration.',
    { email: user.email, subject: 'LaTchopLaLa - compte suspendu' },
  );
  return { ...sanitizeUser(updated), actorId };
}

// --- F-52 : suppressions physiques securisees ------------------------------

export async function deletePartner(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw notFound('Utilisateur introuvable');
  if (!PARTNER_ROLES.includes(user.role)) {
    throw badRequest('Seul un compte restaurateur ou livreur peut etre supprime ici');
  }
  try {
    await prisma.user.delete({ where: { id: userId } });
  } catch (err) {
    // FK restrict : commandes, avis, reclamations, restaurants, livraisons lies... bloquent.
    if (isForeignKeyConstraintError(err)) {
      throw conflict('Suppression impossible : ce compte a des donnees liees. Suspendez-le.');
    }
    throw err;
  }
  return { id: userId, deleted: true };
}

export async function deleteRestaurant(restaurantId) {
  const restaurant = await prisma.restaurant.findUnique({ where: { id: restaurantId } });
  if (!restaurant) throw notFound('Restaurant introuvable');
  // Refus explicite si des commandes ou avis referencent ce restaurant (FK restrict).
  const [orderCount, reviewCount] = await Promise.all([
    prisma.order.count({ where: { restaurantId } }),
    prisma.review.count({ where: { restaurantId } }),
  ]);
  if (orderCount > 0 || reviewCount > 0) {
    throw conflict('Suppression impossible : ce restaurant a des commandes ou avis. Suspendez-le.');
  }
  try {
    await prisma.restaurant.delete({ where: { id: restaurantId } }); // categories/plats : cascade
  } catch (err) {
    if (isForeignKeyConstraintError(err)) throw conflict('Suppression impossible : donnees liees.');
    throw err;
  }
  return { id: restaurantId, deleted: true };
}

export async function deleteReview(reviewId) {
  // Suppression d'avis + recalcul de la note moyenne du restaurant (F-51), en transaction.
  return prisma.$transaction(async (tx) => {
    const review = await tx.review.findUnique({ where: { id: reviewId } });
    if (!review) throw notFound('Avis introuvable');
    await tx.review.delete({ where: { id: reviewId } });
    const reviews = await tx.review.findMany({
      where: { restaurantId: review.restaurantId },
      select: { rating: true },
    });
    const ratingCount = reviews.length;
    const avgRating = ratingCount
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / ratingCount
      : 0;
    await tx.restaurant.update({
      where: { id: review.restaurantId },
      data: { avgRating, ratingCount },
    });
    return { id: reviewId, deleted: true, restaurantId: review.restaurantId, avgRating, ratingCount };
  });
}

// --- F-44 : attribuer / reattribuer manuellement une course ----------------

export async function assignDelivery(deliveryId, courierId, actorId) {
  const courier = await prisma.user.findUnique({ where: { id: courierId } });
  if (!courier) throw notFound('Livreur introuvable');
  if (courier.role !== ROLES.COURIER) throw badRequest('Cet utilisateur n est pas livreur');
  if (courier.status !== USER_STATUS_ACTIVE) throw conflict('Ce livreur n est pas actif');

  const delivery = await prisma.delivery.findUnique({ where: { id: deliveryId } });
  if (!delivery) throw notFound('Livraison introuvable');
  if (!DELIVERY_ASSIGNABLE.includes(delivery.status)) {
    // On ne reattribue pas une course deja enlevee / en cours / livree.
    throw conflict(`Course non attribuable dans l etat ${delivery.status}`);
  }

  const previousCourierId = delivery.courierId;

  // Coeur atomique : mise a jour conditionnelle du statut ; evite une course avec
  // une auto-acceptation livreur (F-43). On ne casse pas cette atomicite.
  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.delivery.updateMany({
      where: { id: deliveryId, status: { in: DELIVERY_ASSIGNABLE } },
      data: {
        courierId,
        status: DELIVERY_STATUS_ACCEPTED,
        acceptedAt: new Date(),
      },
    });
    if (result.count !== 1) throw conflict('Course non attribuable : etat modifie simultanement');
    return tx.delivery.findUnique({ where: { id: deliveryId } });
  });

  // Notifications best-effort APRES commit (hors transaction SQL ; n'annulent rien).
  await notify(
    courierId,
    'DELIVERY_ASSIGNED',
    `Une course vous a ete attribuee manuellement (livraison ${deliveryId}).`,
  );
  if (previousCourierId && previousCourierId !== courierId) {
    await notify(
      previousCourierId,
      'DELIVERY_REASSIGNED',
      `Une course qui vous etait attribuee a ete reattribuee (livraison ${deliveryId}).`,
    );
  }

  return { ...updated, actorId };
}

// --- F-33 : remboursement total ou partiel ---------------------------------

export async function refundPayment(paymentId, amount, actorId) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { order: true },
  });
  if (!payment) throw notFound('Paiement introuvable');

  // On ne peut pas rembourser une commande non payee / un paiement non reussi.
  if (!REFUNDABLE_PAYMENT_STATUSES.includes(payment.status)) {
    throw conflict(`Paiement non remboursable dans l etat ${payment.status}`);
  }
  const order = payment.order;
  if (!order) throw notFound('Commande liee introuvable');
  if (NON_PAID_ORDER_STATUSES.includes(order.status)) {
    throw conflict('On ne peut pas rembourser une commande non payee');
  }

  const remaining = payment.amount - payment.refundedAmount;
  if (remaining <= 0) throw conflict('Paiement deja totalement rembourse');
  const refundAmount = amount ?? remaining; // absent = total du reste du
  if (!Number.isInteger(refundAmount) || refundAmount <= 0) {
    throw badRequest('Montant de remboursement invalide');
  }
  if (refundAmount > remaining) {
    throw badRequest('Montant de remboursement superieur au reste du');
  }

  // Appel a l'agregateur via PaymentProvider (module payments NON modifie).
  // Reel : implementer refund() reellement dans les providers (F-33) ; Mock renvoie REFUNDED.
  // Le provider n'est PAS une transaction SQL : en cas d'echec, on n'ecrit rien en base.
  const provider = getPaymentProvider();
  try {
    await provider.refund(payment.externalRef, refundAmount);
  } catch (err) {
    throw badRequest(`Remboursement refuse par le prestataire : ${err.message}`);
  }

  const newRefundedAmount = payment.refundedAmount + refundAmount;
  const fullyRefunded = newRefundedAmount >= payment.amount;
  const newPaymentStatus = fullyRefunded ? PAYMENT_STATUS.REFUNDED : PAYMENT_STATUS.PARTIALLY_REFUNDED;

  return prisma.$transaction(async (tx) => {
    // Mise a jour conditionnelle atomique sur refundedAmount (anti double remboursement).
    const updatedPaymentCount = await tx.payment.updateMany({
      where: {
        id: paymentId,
        status: { in: REFUNDABLE_PAYMENT_STATUSES },
        refundedAmount: payment.refundedAmount,
      },
      data: { status: newPaymentStatus, refundedAmount: newRefundedAmount },
    });
    if (updatedPaymentCount.count !== 1) throw conflict('Paiement modifie simultanement');

    // Mise a jour de la commande liee selon les transitions autorisees (core/constants).
    // REFUNDED seulement depuis CANCELLED / REFUSED (ALLOWED_TRANSITIONS) ; remboursement
    // partiel => commande inchangee. AGENTS.md : "Passage Refusée/Annulée→Remboursée : demander".
    let updatedOrder = order;
    if (fullyRefunded && canTransition(order.status, ORDER_STATUS.REFUNDED)) {
      updatedOrder = await tx.order.update({
        where: { id: order.id },
        data: { status: ORDER_STATUS.REFUNDED },
      });
      await tx.orderStatusHistory.create({
        data: { orderId: order.id, status: ORDER_STATUS.REFUNDED, actorId },
      });
    }

    const updatedPayment = await tx.payment.findUnique({ where: { id: paymentId } });
    return { payment: updatedPayment, order: updatedOrder, refundedAmount: refundAmount };
  });
}

// --- F-23 / F-53 : codes promotionnels (modele Prisma PromoCode) ------------

function assertPromoDates(startsAt, endsAt) {
  if (startsAt && endsAt && new Date(startsAt).getTime() >= new Date(endsAt).getTime()) {
    throw badRequest('startsAt doit etre anterieur a endsAt');
  }
}

export async function createPromoCode(data) {
  assertPromoDates(data.startsAt, data.endsAt);
  try {
    return await prisma.promoCode.create({
      data: {
        code: data.code.trim().toUpperCase(),
        type: data.type,
        value: data.value,
        startsAt: data.startsAt ? new Date(data.startsAt) : null,
        endsAt: data.endsAt ? new Date(data.endsAt) : null,
        usageLimit: data.usageLimit ?? null,
        active: data.active ?? true,
      },
    });
  } catch (err) {
    if (isUniqueConstraintError(err)) throw conflict('Ce code promo existe deja');
    throw err;
  }
}

export async function updatePromoCode(promoCodeId, data) {
  const existing = await prisma.promoCode.findUnique({ where: { id: promoCodeId } });
  if (!existing) throw notFound('Code promo introuvable');
  const startsAt = data.startsAt ?? (existing.startsAt ? existing.startsAt.toISOString() : undefined);
  const endsAt = data.endsAt ?? (existing.endsAt ? existing.endsAt.toISOString() : undefined);
  assertPromoDates(startsAt, endsAt);
  try {
    return await prisma.promoCode.update({
      where: { id: promoCodeId },
      data: {
        ...(data.code !== undefined ? { code: data.code.trim().toUpperCase() } : {}),
        ...(data.type !== undefined ? { type: data.type } : {}),
        ...(data.value !== undefined ? { value: data.value } : {}),
        ...(data.startsAt !== undefined ? { startsAt: new Date(data.startsAt) } : {}),
        ...(data.endsAt !== undefined ? { endsAt: new Date(data.endsAt) } : {}),
        ...(data.usageLimit !== undefined ? { usageLimit: data.usageLimit } : {}),
        ...(data.active !== undefined ? { active: data.active } : {}),
        // usedCount n'est jamais remis a zero ni modifie par l'admin.
      },
    });
  } catch (err) {
    if (isUniqueConstraintError(err)) throw conflict('Ce code promo existe deja');
    throw err;
  }
}

export async function deactivatePromoCode(promoCodeId) {
  const existing = await prisma.promoCode.findUnique({ where: { id: promoCodeId } });
  if (!existing) throw notFound('Code promo introuvable');
  return prisma.promoCode.update({ where: { id: promoCodeId }, data: { active: false } });
}

// --- F-55 : tableau de bord administrateur (3 indicateurs) ------------------

export async function getStats() {
  const [totalOrders, revenueAgg, refundAgg, activeCouriers] = await Promise.all([
    // Nombre total de commandes (tous statuts).
    prisma.order.count(),
    // Chiffre d'affaires global : somme des totaux des commandes payees...
    prisma.order.aggregate({
      _sum: { total: true },
      where: { status: { in: PAID_ORDER_STATUSES } },
    }),
    // ... net des remboursements (Payment.refundedAmount) sur ces commandes.
    prisma.payment.aggregate({
      _sum: { refundedAmount: true },
      where: { order: { status: { in: PAID_ORDER_STATUSES } } },
    }),
    // Nombre de livreurs actifs (role COURIER + status ACTIVE).
    prisma.user.count({ where: { role: ROLES.COURIER, status: USER_STATUS_ACTIVE } }),
  ]);

  const grossRevenue = revenueAgg._sum.total ?? 0;
  const refundedAmount = refundAgg._sum.refundedAmount ?? 0;
  return {
    totalOrders,
    revenue: Math.max(0, grossRevenue - refundedAmount), // XAF entier, jamais negatif
    grossRevenue,
    refundedAmount,
    activeCouriers,
  };
}

// --- F-56 : traitement des reclamations ------------------------------------

export async function updateComplaintStatus(complaintId, status, actorId) {
  const complaint = await prisma.complaint.findUnique({ where: { id: complaintId } });
  if (!complaint) throw notFound('Reclamation introuvable');

  const current = complaint.status;
  const allowed = COMPLAINT_TRANSITIONS[current] ?? [];
  if (!allowed.includes(status)) {
    // Stricte OPEN -> IN_PROGRESS -> CLOSED ; pas de saut, pas de retour, CLOSED terminal.
    throw conflict(`Transition de reclamation invalide : ${current} -> ${status}`);
  }

  const updated = await prisma.complaint.update({
    where: { id: complaintId },
    data: { status },
  });
  return { ...updated, actorId };
}
