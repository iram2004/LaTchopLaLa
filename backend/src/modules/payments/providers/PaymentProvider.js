// Interface commune : changer d'agregateur = ecrire un nouvel adaptateur (cahier des charges 3.2).
// Aucune donnee de carte ne transite ni n'est stockee par la plateforme.
export class PaymentProvider {
  /**
   * Initie une transaction aupres de l'agregateur.
   * @param {{ reference: string, amount: number, currency: string, returnUrl: string }} params
   * @returns {Promise<{ externalRef: string, redirectUrl: string }>}
   */
  // eslint-disable-next-line no-unused-vars
  async initiate(params) {
    throw new Error('initiate() non implemente');
  }

  /**
   * Verifie l'authenticite d'un webhook (signature HMAC) et le normalise.
   * @returns {{ externalRef: string, status: 'SUCCEEDED'|'FAILED'|'EXPIRED', amount: number, currency: string }}
   * @throws si la signature est invalide
   */
  // eslint-disable-next-line no-unused-vars
  parseWebhook(rawBody, headers) {
    throw new Error('parseWebhook() non implemente');
  }

  /** Interroge l'API de l'agregateur (reconciliation, F-32). */
  // eslint-disable-next-line no-unused-vars
  async getStatus(externalRef) {
    throw new Error('getStatus() non implemente');
  }

  /** Rembourse totalement ou partiellement (F-33). */
  // eslint-disable-next-line no-unused-vars
  async refund(externalRef, amount) {
    throw new Error('refund() non implemente');
  }
}
