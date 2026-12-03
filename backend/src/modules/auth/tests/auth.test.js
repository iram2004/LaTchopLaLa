import { jest } from '@jest/globals';
import { loginSchema, logoutSchema, refreshSchema, registerSchema } from '../schemas.js';
import { createAuthService } from '../service.js';

const NOW = new Date('2026-12-03T12:00:00.000Z');
const userFixture = (overrides = {}) => ({
  id: '9c1b3171-34f4-4c35-8b83-9e90a8a238df',
  name: 'Client Test',
  email: 'client@example.test',
  phone: '+237600000000',
  passwordHash: 'hashed-password',
  role: 'CLIENT',
  status: 'ACTIVE',
  failedLogins: 0,
  lockedUntil: null,
  ...overrides,
});

function createDependencies() {
  let tokenIndex = 0;
  const user = userFixture();
  const database = {
    user: {
      create: jest.fn(),
      delete: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn().mockImplementation(async ({ data }) => ({ ...user, ...data })),
    },
    refreshToken: {
      create: jest.fn(),
      findUnique: jest.fn(),
      updateMany: jest.fn(),
    },
  };
  database.$transaction = jest.fn((callback) => callback(database));

  const sendMail = jest.fn().mockResolvedValue({ accepted: ['client@example.test'] });
  const dependencies = {
    database,
    password: {
      hash: jest.fn().mockResolvedValue('bcrypt-hash'),
      compare: jest.fn(),
    },
    token: {
      sign: jest.fn(
        (payload, _secret, options) => `${payload.type}-${options.subject}-${tokenIndex++}`,
      ),
      verify: jest.fn(),
    },
    mailer: { createTransport: jest.fn(() => ({ sendMail })) },
    config: {
      SMTP_HOST: 'localhost',
      SMTP_PORT: 1025,
      SMTP_USER: undefined,
      SMTP_PASS: undefined,
      MAIL_FROM: 'LaTchopLaLa <no-reply@latchoplala.local>',
      JWT_ACCESS_SECRET: 'test-access-secret-test-access-secret',
      JWT_REFRESH_SECRET: 'test-refresh-secret-test-refresh-secret',
      ACCESS_TOKEN_TTL: '15m',
      REFRESH_TOKEN_TTL_DAYS: 7,
    },
    now: () => new Date(NOW),
  };

  return { ...dependencies, sendMail, user, service: createAuthService(dependencies) };
}

describe('auth schemas', () => {
  it('normalizes the registration and login email', () => {
    expect(
      registerSchema.parse({
        name: ' Client Test ',
        email: ' CLIENT@EXAMPLE.TEST ',
        phone: '+237600000000',
        password: 'password123',
      }).email,
    ).toBe('client@example.test');
    expect(loginSchema.parse({ email: 'CLIENT@EXAMPLE.TEST', password: 'password123' }).email).toBe(
      'client@example.test',
    );
  });

  it('requires a refresh token for refresh and logout', () => {
    expect(refreshSchema.safeParse({}).success).toBe(false);
    expect(logoutSchema.safeParse({ refreshToken: 'token' }).success).toBe(true);
  });
});

describe('auth service', () => {
  it('creates a client account, hashes the password and sends a confirmation email', async () => {
    const { service, database, password, sendMail, user } = createDependencies();
    database.user.create.mockResolvedValue(user);

    const result = await service.register({
      name: 'Client Test',
      email: ' CLIENT@EXAMPLE.TEST ',
      phone: '+237600000000',
      password: 'password123',
    });

    expect(password.hash).toHaveBeenCalledWith('password123', 12);
    expect(database.user.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        email: 'client@example.test',
        passwordHash: 'bcrypt-hash',
        role: 'CLIENT',
        status: 'ACTIVE',
      }),
    });
    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ to: 'client@example.test' }));
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('returns a conflict for an existing email', async () => {
    const { service, database, sendMail } = createDependencies();
    database.user.create.mockRejectedValue({ code: 'P2002', meta: { target: ['email'] } });

    await expect(
      service.register({
        name: 'Client Test',
        email: 'client@example.test',
        phone: '+237600000000',
        password: 'password123',
      }),
    ).rejects.toMatchObject({ status: 409 });
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('removes the new account if the confirmation email cannot be sent', async () => {
    const { service, database, sendMail, user } = createDependencies();
    database.user.create.mockResolvedValue(user);
    sendMail.mockRejectedValue(new Error('SMTP unavailable'));

    await expect(
      service.register({
        name: 'Client Test',
        email: 'client@example.test',
        phone: '+237600000000',
        password: 'password123',
      }),
    ).rejects.toMatchObject({ status: 503 });
    expect(database.user.delete).toHaveBeenCalledWith({ where: { id: user.id } });
  });

  it('locks the account for 15 minutes after the fifth failed password', async () => {
    const { service, database, password, user } = createDependencies();
    user.failedLogins = 4;
    database.user.findUnique.mockResolvedValue(user);
    password.compare.mockResolvedValue(false);
    database.user.update.mockImplementation(async ({ data }) => {
      if (data.failedLogins?.increment) {
        return { ...user, failedLogins: user.failedLogins + data.failedLogins.increment };
      }
      return { ...user, ...data };
    });

    await expect(
      service.login({ email: user.email, password: 'wrong-password' }),
    ).rejects.toMatchObject({ status: 401 });
    expect(database.user.update).toHaveBeenLastCalledWith({
      where: { id: user.id },
      data: { failedLogins: 0, lockedUntil: new Date(NOW.getTime() + 15 * 60 * 1000) },
    });
  });

  it('rejects suspended and pending accounts', async () => {
    const { service, database, password, user } = createDependencies();
    database.user.findUnique.mockResolvedValue(userFixture({ status: 'SUSPENDED' }));

    await expect(
      service.login({ email: user.email, password: 'password123' }),
    ).rejects.toMatchObject({
      status: 401,
    });
    expect(password.compare).not.toHaveBeenCalled();

    database.user.findUnique.mockResolvedValue(userFixture({ status: 'PENDING' }));
    await expect(
      service.login({ email: user.email, password: 'password123' }),
    ).rejects.toMatchObject({
      status: 401,
    });
  });

  it('rotates a refresh token and revokes the previous one', async () => {
    const { service, database, token, user } = createDependencies();
    const oldToken = 'old-refresh-token';
    token.verify.mockReturnValue({ type: 'refresh', sub: user.id });
    database.refreshToken.findUnique.mockResolvedValue({
      id: 'refresh-row-id',
      userId: user.id,
      revokedAt: null,
      expiresAt: new Date(NOW.getTime() + 60_000),
      user,
    });
    database.refreshToken.updateMany.mockResolvedValue({ count: 1 });

    const result = await service.refresh(oldToken);

    expect(database.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { id: 'refresh-row-id', revokedAt: null, expiresAt: { gt: NOW } },
      data: { revokedAt: NOW },
    });
    expect(database.refreshToken.create).toHaveBeenCalledTimes(1);
    expect(result.refreshToken).not.toBe(oldToken);
  });

  it('revokes a refresh token on logout', async () => {
    const { service, database } = createDependencies();
    database.refreshToken.updateMany.mockResolvedValue({ count: 1 });

    await service.logout('refresh-token');

    expect(database.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { tokenHash: expect.any(String), revokedAt: null },
      data: { revokedAt: NOW },
    });
  });
});
