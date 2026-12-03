// FIGE : cycle de vie d'une commande (cahier des charges 3.4).
// Seules ces transitions sont autorisees, verifiees cote serveur (F-42).
export const ORDER_STATUS = Object.freeze({
  PENDING_PAYMENT: 'PENDING_PAYMENT',
  PAID: 'PAID',
  ACCEPTED: 'ACCEPTED',
  PREPARING: 'PREPARING',
  READY: 'READY',
  DELIVERING: 'DELIVERING',
  COLLECTED: 'COLLECTED',
  DELIVERED: 'DELIVERED',
  PAYMENT_FAILED: 'PAYMENT_FAILED',
  CANCELLED: 'CANCELLED',
  REFUSED: 'REFUSED',
  REFUNDED: 'REFUNDED',
});

const S = ORDER_STATUS;

export const ALLOWED_TRANSITIONS = Object.freeze({
  [S.PENDING_PAYMENT]: [S.PAID, S.PAYMENT_FAILED, S.CANCELLED],
  [S.PAID]: [S.ACCEPTED, S.REFUSED, S.CANCELLED],
  [S.ACCEPTED]: [S.PREPARING],
  [S.PREPARING]: [S.READY],
  [S.READY]: [S.DELIVERING, S.COLLECTED], // livraison ou retrait sur place
  [S.DELIVERING]: [S.DELIVERED],
  [S.COLLECTED]: [S.DELIVERED],
  [S.REFUSED]: [S.REFUNDED],
  [S.CANCELLED]: [S.REFUNDED],
  [S.PAYMENT_FAILED]: [],
  [S.DELIVERED]: [],
  [S.REFUNDED]: [],
});

export const canTransition = (from, to) => (ALLOWED_TRANSITIONS[from] ?? []).includes(to);
