import { prisma } from '../../core/prisma.js';
import { forbidden, notFound } from '../../core/errors.js';
import { logger } from '../../core/logger.js';

const sseClients = new Map();

export async function createNotification(userId, type, content) {
  const notification = await prisma.notification.create({
    data: { userId, type, content },
  });
  pushNotification(userId, notification);
  return notification;
}

export function registerSseClient(userId, response) {
  if (!sseClients.has(userId)) {
    sseClients.set(userId, new Set());
  }
  sseClients.get(userId).add(response);
  return () => unregisterSseClient(userId, response);
}

export function unregisterSseClient(userId, response) {
  const clients = sseClients.get(userId);
  if (!clients) return;
  clients.delete(response);
  if (clients.size === 0) {
    sseClients.delete(userId);
  }
}

export function pushNotification(userId, payload) {
  const clients = sseClients.get(userId);
  if (!clients || clients.size === 0) return;
  const frame = `event: notification\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const response of clients) {
    try {
      response.write(frame);
    } catch (error) {
      logger.warn({ err: error, userId }, 'Echec envoi SSE, deconnexion du client');
      unregisterSseClient(userId, response);
    }
  }
}

export async function markNotificationAsRead(notificationId, userId) {
  const notification = await prisma.notification.findUnique({ where: { id: notificationId } });
  if (!notification) throw notFound('Notification introuvable');
  if (notification.userId !== userId) throw forbidden('Acces refuse');
  if (notification.read) return notification;
  return prisma.notification.update({ where: { id: notification.id }, data: { read: true } });
}

