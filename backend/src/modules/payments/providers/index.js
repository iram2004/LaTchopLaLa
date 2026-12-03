// Fabrique : choisit l'adaptateur selon PAYMENT_PROVIDER. Ajouter ici l'adaptateur reel
// de l'agregateur retenu (ex. case 'monagregateur': return new MonAgregateurProvider()).
import { env } from '../../../config/env.js';
import { MockProvider } from './mock.provider.js';

export function getPaymentProvider() {
  switch (env.PAYMENT_PROVIDER) {
    case 'mock':
      return new MockProvider();
    default:
      throw new Error(`Fournisseur de paiement inconnu : ${env.PAYMENT_PROVIDER}`);
  }
}
