// Propriétaire : B. Chaque job exporte une fonction start(), enregistree ici.
import { start as startReconcilePayments } from './reconcile-payments.js';

export function startJobs() {
  startReconcilePayments();
}
