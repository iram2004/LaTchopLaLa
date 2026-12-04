// Propriétaire : B. Chaque job exporte une fonction start(), enregistree ici.
import { start as startReconcilePayments } from './reconcile-payments.js';
import { start as startExpireUnpaidOrders } from './expire-unpaid-orders.js';

export function startJobs() {
  startReconcilePayments();
  startExpireUnpaidOrders();
}
