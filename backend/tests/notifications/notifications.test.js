import { jest } from '@jest/globals';

const prismaMock = {
  notification: {
    create: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
  },
};

beforeEach(() => {
  jest.clearAllMocks();
});

jest.unstable_mockModule('../../src/core/prisma.js', () => ({ prisma: prismaMock }));
jest.unstable_mockModule('../../src/core/logger.js', () => ({
  logger: { warn: jest.fn(), info: jest.fn(), error: jest.fn() },
}));

const service = await import('../../src/modules/notifications/service.js');
const { sendEmail } = await import('../../src/modules/notifications/mailer.js');
const { notificationIdParamsSchema } = await import('../../src/modules/notifications/schemas.js');

describe('notifications service', () => {
  test('createNotification persists in DB and pushes SSE to registered clients', async () => {
    const created = {
      id: 'n1',
      userId: 'u1',
      type: 'ORDER_PAID',
      content: 'Commande payee',
      read: false,
    };
    prismaMock.notification.create.mockResolvedValue(created);
    const response = { write: jest.fn() };
    service.registerSseClient('u1', response);

    const result = await service.createNotification('u1', 'ORDER_PAID', 'Commande payee');

    expect(prismaMock.notification.create).toHaveBeenCalledWith({
      data: { userId: 'u1', type: 'ORDER_PAID', content: 'Commande payee' },
    });
    expect(result).toEqual(created);
    expect(response.write).toHaveBeenCalledTimes(1);
    const frame = response.write.mock.calls[0][0];
    expect(frame).toContain('event: notification');
    expect(frame).toContain(JSON.stringify(created));

    service.unregisterSseClient('u1', response);
  });

  test('unregisterSseClient removes client and stops delivery', async () => {
    const created = { id: 'n2', userId: 'u1', type: 'X', content: 'c', read: false };
    prismaMock.notification.create.mockResolvedValue(created);
    const response = { write: jest.fn() };
    const unregister = service.registerSseClient('u1', response);

    unregister();
    await service.createNotification('u1', 'X', 'c');

    expect(response.write).not.toHaveBeenCalled();
  });

  test('pushNotification unregisters a failing client', () => {
    const response = {
      write: jest.fn(() => {
        throw new Error('boom');
      }),
    };
    service.registerSseClient('u1', response);

    service.pushNotification('u1', { hello: 'world' });

    expect(response.write).toHaveBeenCalled();
    service.pushNotification('u1', { hello: 'again' });
    expect(response.write).toHaveBeenCalledTimes(1);
  });

  test('markNotificationAsRead throws NOT_FOUND when missing', async () => {
    prismaMock.notification.findUnique.mockResolvedValue(null);
    await expect(service.markNotificationAsRead('nX', 'u1')).rejects.toMatchObject({
      status: 404,
      code: 'NOT_FOUND',
    });
  });

  test('markNotificationAsRead throws FORBIDDEN when not owner', async () => {
    prismaMock.notification.findUnique.mockResolvedValue({
      id: 'n1',
      userId: 'other',
      read: false,
    });
    await expect(service.markNotificationAsRead('n1', 'u1')).rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
    });
  });

  test('markNotificationAsRead returns already-read notification without update', async () => {
    const notification = { id: 'n1', userId: 'u1', read: true };
    prismaMock.notification.findUnique.mockResolvedValue(notification);
    const result = await service.markNotificationAsRead('n1', 'u1');
    expect(result).toBe(notification);
    expect(prismaMock.notification.update).not.toHaveBeenCalled();
  });

  test('markNotificationAsRead updates read flag for owner', async () => {
    prismaMock.notification.findUnique.mockResolvedValue({ id: 'n1', userId: 'u1', read: false });
    prismaMock.notification.update.mockResolvedValue({ id: 'n1', userId: 'u1', read: true });

    const result = await service.markNotificationAsRead('n1', 'u1');

    expect(prismaMock.notification.update).toHaveBeenCalledWith({
      where: { id: 'n1' },
      data: { read: true },
    });
    expect(result.read).toBe(true);
  });
});

describe('mailer', () => {
  test('sendEmail uses injected transport with project sender', async () => {
    const sendMail = jest.fn().mockResolvedValue({ messageId: '1' });
    await sendEmail('dest@example.com', 'Sujet', 'Message', { mailer: { sendMail } });

    expect(sendMail).toHaveBeenCalledTimes(1);
    const mail = sendMail.mock.calls[0][0];
    expect(mail.to).toBe('dest@example.com');
    expect(mail.subject).toBe('Sujet');
    expect(mail.text).toBe('Message');
    expect(mail.from).toBeTruthy();
  });
});

describe('schemas', () => {
  test('notificationIdParamsSchema rejects invalid uuid', () => {
    expect(notificationIdParamsSchema.safeParse({ id: 'nope' }).success).toBe(false);
    expect(
      notificationIdParamsSchema.safeParse({ id: '11111111-1111-1111-1111-111111111111' }).success,
    ).toBe(true);
  });
});
