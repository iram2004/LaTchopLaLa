// Adaptateur SIMULE pour developper sans l'agregateur reel (sandbox locale).
// Principe : initiate() renvoie l'URL d'une fausse page de paiement ; le frontend (ou un
// script) appelle ensuite POST /api/v1/payments/webhook avec un corps signe (voir sign()).
import crypto from 'node:crypto';
import { env } from '../../../config/env.js';
import { PaymentProvider } from './PaymentProvider.js';

export const sign = (rawBody) =>
  crypto.createHmac('sha256', env.PAYMENT_WEBHOOK_SECRET).update(rawBody).digest('hex');

export class MockProvider extends PaymentProvider {
  async initiate({ reference }) {
    const externalRef = `mock_${crypto.randomUUID()}`;
    return {
      externalRef,
      redirectUrl: `${env.FRONTEND_URL}/mock-payment?ref=${externalRef}&order=${reference}`,
    };
  }

  parseWebhook(rawBody, headers) {
    const received = headers['x-signature'];
    const expected = sign(rawBody);
    const ok =
      typeof received === 'string' &&
      received.length === expected.length &&
      crypto.timingSafeEqual(Buffer.from(received), Buffer.from(expected));
    if (!ok) throw new Error('Signature invalide');
    return JSON.parse(rawBody.toString('utf8'));
  }

  async getStatus() {
    return { status: 'PENDING' };
  }

  async refund() {
    return { status: 'REFUNDED' };
  }
}
