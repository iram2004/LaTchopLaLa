// Logique metier du module "deliveries" (acces base via prisma depuis ../../core/prisma.js).
// F-43 : attribution automatique d'un livreur disponible.
// F-45 : mise a jour du statut par le livreur + validation par code a 4 chiffres.
// F-46 : suivi client d'une livraison.
// Aucun statut invente : on utilise l'enum Prisma reel DeliveryStatus + OrderStatus
// et les constantes de ../../core/constants/. Transitions verifiees cote serveur, dans une transaction SQL.
import crypto from 'node:crypto';
import { prisma } from '../../core/prisma.js';
import { ORDER_STATUS, canTransition } from '../../core/constants/orderStatus.js';
import { ROLES } from '../../core/constants/roles.js';
import { badRequest, conflict, forbidden, notFound } from '../../core/errors.js';
import { DELIVERY_STATUS } from './schemas.js';

// UserStatus reels (Prisma) : ACTIVE | PENDING | SUSPENDED. "statut ACTIF" => ACTIVE.
const USER_STATUS_ACTIVE = 'ACTIVE';

// DeliveryStatus reels (Prisma) : AVAILABLE | ACCEPTED | PICKED_UP | DELIVERING | DELIVERED.
const D = DELIVERY_STATUS;

// Transitions strictes de livraison : aucune etape sautable, aucun retour, DELIVERED terminal.
const DELIVERY_TRANSITIONS = Object.freeze({
  [D.AVAILABLE]: [D.ACCEPTED],
  [D.ACCEPTED]: [D.PICKED_UP],
  [D.PICKED_UP]: [D.DELIVERING],
  [D.DELIVERING]: [D.DELIVERED],
  [D.DELIVERED]: [],
});

// Courses attribuables (F-43) : pas de reattribution une fois recuperee / en cours / livree.
const DELIVERY_ASSIGNABLE = [D.AVAILABLE, D.ACCEPTED];

export function canTransitionDelivery(from, to) {
  return (DELIVERY_TRANSITIONS[from] ?? []).includes(to);
}

function assertDeliveryTransition(from, to) {
  if (!canTransitionDelivery(from, to)) {
    throw conflict(`Transition de livraison interdite : ${from} -> ${to}`);
  }
}

// Le livreur doit etre assigne ET etre l'appelant.
function assertAssignedCourier(delivery, actorId) {
  if (!delivery.courierId) throw conflict('Livreur non assigné');
  if (delivery.courierId !== actorId) {
    throw forbidden('Vous ne pouvez modifier que vos propres livraisons');
  }
}

// Comparaison a temps constant du code a 4 chiffres.
function confirmationCodeMatches(expected, provided) {
  if (typeof expected !== 'string' || typeof provided !== 'string') return false;
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(provided, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// --- F-43 : attribution automatique ------------------------------------------

// Cherche un livreur disponible (role COURIER, statut ACTIVE) et lui assigne la course.
// (le schema a aussi un champ isAvailable ; cf. note : filtrage minimal demande = role + statut.)
// Atomique : updateMany conditionnel evite qu'une course soit attribuee deux fois.
export async function assignCourier(deliveryId, { actorId = null } = {}) {
  return prisma.$transaction(async (tx) => {
    const delivery = await tx.delivery.findUnique({ where: { id: deliveryId } });
    if (!delivery) throw notFound('Livraison introuvable');
    if (delivery.courierId) throw conflict('Livreur déjà assigné');
    if (!DELIVERY_ASSIGNABLE.includes(delivery.status)) {
      throw conflict(`Course non attribuable dans l'etat ${delivery.status}`);
    }

    const courier = await tx.user.findFirst({
      where: { role: ROLES.COURIER, status: USER_STATUS_ACTIVE },
      orderBy: { createdAt: 'asc' },
    });
    if (!courier) throw conflict('Aucun livreur disponible');

    const result = await tx.delivery.updateMany({
      where: { id: delivery.id, courierId: null, status: { in: DELIVERY_ASSIGNABLE } },
      data: { courierId: courier.id, status: D.ACCEPTED, acceptedAt: new Date() },
    });
    if (result.count !== 1) throw conflict('Course non attribuable : etat modifie simultanement');

    const updated = await tx.delivery.findUnique({ where: { id: delivery.id } });
    return { delivery: updated, courier, assignedBy: actorId };
  });
}

// --- F-45 : mise a jour du statut par le livreur -----------------------------

// targetStatus canonique : PICKED_UP (RECUPEREE) ou DELIVERING (EN_COURS).
// Le statut final DELIVERED n'est PAS accepte ici : il exige le code (validateDelivery).
export async function updateDeliveryStatus(deliveryId, actorId, targetStatus) {
  if (targetStatus === D.DELIVERED) {
    throw conflict('Le statut LIVREE exige la validation par code : POST /deliveries/:id/valider');
  }

  return prisma.$transaction(async (tx) => {
    const delivery = await tx.delivery.findUnique({ where: { id: deliveryId } });
    if (!delivery) throw notFound('Livraison introuvable');
    assertAssignedCourier(delivery, actorId);
    assertDeliveryTransition(delivery.status, targetStatus);

    const data = { status: targetStatus };
    if (targetStatus === D.PICKED_UP) data.pickedUpAt = new Date();

    const result = await tx.delivery.updateMany({
      where: { id: delivery.id, status: delivery.status },
      data,
    });
    if (result.count !== 1) throw conflict('Livraison modifiee simultanement');

    // Enchainement strict de la commande : a la recuperation, READY -> DELIVERING.
    if (targetStatus === D.PICKED_UP) {
      await moveOrderToDelivering(tx, delivery.orderId, actorId);
    }

    return tx.delivery.findUnique({ where: { id: delivery.id } });
  });
}

async function moveOrderToDelivering(tx, orderId, actorId) {
  const order = await tx.order.findUnique({ where: { id: orderId } });
  if (!order) throw notFound('Commande introuvable');
  if (order.status === ORDER_STATUS.DELIVERING) return order; // idempotent
  if (!canTransition(order.status, ORDER_STATUS.DELIVERING)) {
    throw conflict(
      `Transition de commande interdite : ${order.status} -> ${ORDER_STATUS.DELIVERING}`,
    );
  }
  const result = await tx.order.updateMany({
    where: { id: order.id, status: order.status },
    data: { status: ORDER_STATUS.DELIVERING },
  });
  if (result.count !== 1) throw conflict('Commande modifiee simultanement');
  await tx.orderStatusHistory.create({
    data: { orderId: order.id, status: ORDER_STATUS.DELIVERING, actorId },
  });
  return tx.order.findUnique({ where: { id: order.id } });
}

// --- F-45 : validation de la livraison par code a 4 chiffres -----------------

export async function validateDelivery(deliveryId, actorId, confirmationCode) {
  return prisma.$transaction(async (tx) => {
    const delivery = await tx.delivery.findUnique({
      where: { id: deliveryId },
      include: { order: true },
    });
    if (!delivery) throw notFound('Livraison introuvable');
    assertAssignedCourier(delivery, actorId);

    // Transition stricte : DELIVERING -> DELIVERED uniquement.
    assertDeliveryTransition(delivery.status, D.DELIVERED);

    // Verification du code a 4 chiffres (message strict).
    if (!confirmationCodeMatches(delivery.confirmationCode, confirmationCode)) {
      throw badRequest('Code de confirmation invalide');
    }

    // Transaction atomique : livraison LIVREE + commande LIVREE + historique + concurrence.
    const deliveryResult = await tx.delivery.updateMany({
      where: { id: delivery.id, status: D.DELIVERING },
      data: { status: D.DELIVERED, deliveredAt: new Date() },
    });
    if (deliveryResult.count !== 1) throw conflict('Livraison modifiee simultanement');

    const order = delivery.order;
    if (!order) throw notFound('Commande introuvable');
    // Transition stricte de commande : DELIVERING -> DELIVERED (aucune etape sautable).
    if (!canTransition(order.status, ORDER_STATUS.DELIVERED)) {
      throw conflict(
        `Transition de commande interdite : ${order.status} -> ${ORDER_STATUS.DELIVERED}`,
      );
    }
    const orderResult = await tx.order.updateMany({
      where: { id: order.id, status: order.status },
      data: { status: ORDER_STATUS.DELIVERED },
    });
    if (orderResult.count !== 1) throw conflict('Commande modifiee simultanement');
    await tx.orderStatusHistory.create({
      data: { orderId: order.id, status: ORDER_STATUS.DELIVERED, actorId },
    });

    const updatedDelivery = await tx.delivery.findUnique({ where: { id: delivery.id } });
    const updatedOrder = await tx.order.findUnique({ where: { id: order.id } });
    return { delivery: updatedDelivery, order: updatedOrder };
  });
}

// --- F-46 : suivi ------------------------------------------------------------

// Client (proprietaire de la commande) / livreur assigne / admin uniquement.
export async function getDeliveryTracking(deliveryId, user) {
  const delivery = await prisma.delivery.findUnique({
    where: { id: deliveryId },
    include: {
      order: {
        include: { statusHistory: { orderBy: { createdAt: 'asc' } } },
      },
    },
  });
  if (!delivery) throw notFound('Livraison introuvable');

  const order = delivery.order;
  const allowed =
    order.clientId === user.id || delivery.courierId === user.id || user.role === ROLES.ADMIN;
  if (!allowed) throw forbidden('Acces refuse');

  return {
    id: delivery.id,
    orderId: delivery.orderId,
    orderNumber: order.number,
    orderMode: order.mode,
    // statut en temps reel (polling cote client, ex. toutes les 5 s)
    status: delivery.status,
    statut: delivery.status, // alias FR de sortie
    orderStatus: order.status,
    courierId: delivery.courierId,
    acceptedAt: delivery.acceptedAt,
    pickedUpAt: delivery.pickedUpAt,
    deliveredAt: delivery.deliveredAt,
    updatedAt: delivery.updatedAt,
    // historique des statuts de la commande (F-46)
    statusHistory: order.statusHistory,
  };
}
