// Logique metier du module "auth" (acces base via prisma depuis ../../core/prisma.js).
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import { env } from '../../config/env.js';
import { AppError, badRequest, conflict, unauthorized } from '../../core/errors.js';
import { logger } from '../../core/logger.js';
import { prisma } from '../../core/prisma.js';

const AUTH_FAILURE_MESSAGE = 'Identifiants invalides';
const MAX_FAILED_LOGINS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;

const hashToken = (token) => createHash('sha256').update(token).digest('hex');

const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
});

export function createAuthService({
  database = prisma,
  password = bcrypt,
  token = jwt,
  mailer = nodemailer,
  config = env,
  now = () => new Date(),
} = {}) {
  const mailTransport = mailer.createTransport({
    host: config.SMTP_HOST,
    port: config.SMTP_PORT,
    secure: config.SMTP_PORT === 465,
    ...(config.SMTP_USER && config.SMTP_PASS
      ? { auth: { user: config.SMTP_USER, pass: config.SMTP_PASS } }
      : {}),
  });

  const createRefreshToken = async (transaction, userId) => {
    const createdAt = now();
    const expiresAt = new Date(createdAt.getTime() + config.REFRESH_TOKEN_TTL_DAYS * DAY_MS);
    const refreshToken = token.sign({ type: 'refresh' }, config.JWT_REFRESH_SECRET, {
      subject: userId,
      expiresIn: `${config.REFRESH_TOKEN_TTL_DAYS}d`,
      jwtid: randomUUID(),
    });

    await transaction.refreshToken.create({
      data: { userId, tokenHash: hashToken(refreshToken), expiresAt },
    });
    return refreshToken;
  };

  const createSession = async (user, refreshToken) => ({
    accessToken: token.sign({ type: 'access', role: user.role }, config.JWT_ACCESS_SECRET, {
      subject: user.id,
      expiresIn: config.ACCESS_TOKEN_TTL,
    }),
    refreshToken,
    user: publicUser(user),
  });

  const sendRegistrationConfirmation = async (user) => {
    try {
      await mailTransport.sendMail({
        from: config.MAIL_FROM,
        to: user.email,
        subject: 'Bienvenue sur LaTchopLaLa',
        text: `Bonjour ${user.name}, votre compte LaTchopLaLa a bien ete cree.`,
      });
    } catch {
      throw new AppError(
        503,
        'EMAIL_DELIVERY_FAILED',
        'Inscription temporairement indisponible : le courriel de confirmation n’a pas pu etre envoye',
      );
    }
  };

  const recordFailedLogin = async (userId) =>
    database.$transaction(async (transaction) => {
      const user = await transaction.user.update({
        where: { id: userId },
        data: { failedLogins: { increment: 1 } },
      });

      if (user.failedLogins >= MAX_FAILED_LOGINS) {
        await transaction.user.update({
          where: { id: userId },
          data: {
            failedLogins: 0,
            lockedUntil: new Date(now().getTime() + LOCK_DURATION_MS),
          },
        });
      }
    });

  return {
    async register(input) {
      const passwordHash = await password.hash(input.password, 12);
      let user;
      try {
        user = await database.user.create({
          data: {
            name: input.name.trim(),
            email: input.email.trim().toLowerCase(),
            phone: input.phone.trim(),
            passwordHash,
            role: 'CLIENT',
            status: 'ACTIVE',
          },
        });
      } catch (error) {
        if (error.code === 'P2002' && String(error.meta?.target).includes('email')) {
          throw conflict('Cette adresse e-mail est deja utilisee');
        }
        throw error;
      }

      try {
        await sendRegistrationConfirmation(user);
      } catch (error) {
        await database.user.delete({ where: { id: user.id } });
        throw error;
      }
      return { user: publicUser(user) };
    },

    async login({ email, password: plainPassword }) {
      const user = await database.user.findUnique({ where: { email: email.toLowerCase() } });
      if (!user || user.status !== 'ACTIVE') throw unauthorized(AUTH_FAILURE_MESSAGE);

      const currentTime = now();
      if (user.lockedUntil && user.lockedUntil > currentTime) {
        throw unauthorized(AUTH_FAILURE_MESSAGE);
      }
      if (user.lockedUntil && user.lockedUntil <= currentTime) {
        await database.user.update({
          where: { id: user.id },
          data: { failedLogins: 0, lockedUntil: null },
        });
      }

      if (!(await password.compare(plainPassword, user.passwordHash))) {
        await recordFailedLogin(user.id);
        throw unauthorized(AUTH_FAILURE_MESSAGE);
      }

      await database.user.update({
        where: { id: user.id },
        data: { failedLogins: 0, lockedUntil: null },
      });
      const refreshToken = await createRefreshToken(database, user.id);
      return createSession(user, refreshToken);
    },

    async refresh(refreshToken) {
      let payload;
      try {
        payload = token.verify(refreshToken, config.JWT_REFRESH_SECRET);
      } catch {
        throw unauthorized('Jeton de renouvellement invalide');
      }
      if (payload.type !== 'refresh' || typeof payload.sub !== 'string') {
        throw unauthorized('Jeton de renouvellement invalide');
      }

      const tokenHash = hashToken(refreshToken);
      const record = await database.refreshToken.findUnique({
        where: { tokenHash },
        include: { user: true },
      });
      const currentTime = now();
      if (
        !record ||
        record.userId !== payload.sub ||
        record.revokedAt ||
        record.expiresAt <= currentTime ||
        record.user.status !== 'ACTIVE'
      ) {
        throw unauthorized('Jeton de renouvellement invalide');
      }

      const nextRefreshToken = token.sign({ type: 'refresh' }, config.JWT_REFRESH_SECRET, {
        subject: record.userId,
        expiresIn: `${config.REFRESH_TOKEN_TTL_DAYS}d`,
        jwtid: randomUUID(),
      });
      await database.$transaction(async (transaction) => {
        const revoked = await transaction.refreshToken.updateMany({
          where: { id: record.id, revokedAt: null, expiresAt: { gt: currentTime } },
          data: { revokedAt: currentTime },
        });
        if (revoked.count !== 1) {
          throw unauthorized('Jeton de renouvellement invalide');
        }
        const expiresAt = new Date(currentTime.getTime() + config.REFRESH_TOKEN_TTL_DAYS * DAY_MS);
        await transaction.refreshToken.create({
          data: { userId: record.userId, tokenHash: hashToken(nextRefreshToken), expiresAt },
        });
      });

      return createSession(record.user, nextRefreshToken);
    },

    async logout(refreshToken) {
      await database.refreshToken.updateMany({
        where: { tokenHash: hashToken(refreshToken), revokedAt: null },
        data: { revokedAt: now() },
      });
    },

    async requestPasswordReset(email) {
      const user = await database.user.findUnique({
        where: { email: email.toLowerCase() },
        select: { id: true, name: true, email: true },
      });
      if (!user) return;

      const resetToken = randomBytes(32).toString('base64url');
      const currentTime = now();
      const resetRecord = await database.$transaction(async (transaction) => {
        await transaction.passwordResetToken.updateMany({
          where: { userId: user.id, usedAt: null },
          data: { usedAt: currentTime },
        });
        return transaction.passwordResetToken.create({
          data: {
            userId: user.id,
            tokenHash: hashToken(resetToken),
            expiresAt: new Date(currentTime.getTime() + PASSWORD_RESET_TTL_MS),
          },
        });
      });

      const frontendUrl = config.FRONTEND_URL.replace(/\/+$/, '');
      const resetLink = `${frontendUrl}/reset-password?token=${encodeURIComponent(resetToken)}`;
      try {
        await mailTransport.sendMail({
          from: config.MAIL_FROM,
          to: user.email,
          subject: 'Reinitialisation du mot de passe LaTchopLaLa',
          text: [
            `Bonjour ${user.name},`,
            '',
            'Une demande de reinitialisation du mot de passe a ete effectuee pour votre compte.',
            `Utilisez ce lien dans l’heure : ${resetLink}`,
            '',
            'Si vous n’etes pas a l’origine de cette demande, ignorez ce courriel.',
          ].join('\n'),
        });
      } catch (error) {
        await database.passwordResetToken.updateMany({
          where: { id: resetRecord.id, usedAt: null },
          data: { usedAt: now() },
        });
        logger.warn({ errorCode: error.code }, 'Echec d’envoi du courriel de reinitialisation');
      }
    },

    async resetPassword(resetToken, newPassword) {
      const currentTime = now();
      const resetRecord = await database.passwordResetToken.findUnique({
        where: { tokenHash: hashToken(resetToken) },
        select: { id: true, userId: true, expiresAt: true, usedAt: true },
      });
      if (!resetRecord || resetRecord.usedAt || resetRecord.expiresAt <= currentTime) {
        throw badRequest('Lien de reinitialisation invalide ou expire');
      }

      const passwordHash = await password.hash(newPassword, 12);
      await database.$transaction(async (transaction) => {
        const consumed = await transaction.passwordResetToken.updateMany({
          where: {
            id: resetRecord.id,
            usedAt: null,
            expiresAt: { gt: currentTime },
          },
          data: { usedAt: currentTime },
        });
        if (consumed.count !== 1) {
          throw badRequest('Lien de reinitialisation invalide ou expire');
        }

        await transaction.user.update({
          where: { id: resetRecord.userId },
          data: { passwordHash, failedLogins: 0, lockedUntil: null },
        });
        await transaction.refreshToken.updateMany({
          where: { userId: resetRecord.userId, revokedAt: null },
          data: { revokedAt: currentTime },
        });
      });
    },
  };
}

const authService = createAuthService();
export const { register, login, refresh, logout, requestPasswordReset, resetPassword } =
  authService;
