# Guide d'integration du paiement (a completer par B)

- Adaptateur par defaut : `mock` (voir `backend/src/modules/payments/providers/`).
- Webhook : `POST /api/v1/payments/webhook`, signature HMAC SHA-256 dans l'en-tete `x-signature`.
- Traitement idempotent : une notification dupliquee ne change rien.
