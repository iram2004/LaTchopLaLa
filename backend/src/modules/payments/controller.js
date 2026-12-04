import * as service from './service.js';

export async function initiatePayment(req, res, next) {
  try {
    const orderId = req.body?.orderId ?? req.params.orderId;
    const result = await service.initiatePayment(orderId, req.user?.id);
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function webhook(req, res, next) {
  try {
    const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}), 'utf8');
    const result = await service.processWebhook(rawBody, req.headers);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
