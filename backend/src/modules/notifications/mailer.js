import nodemailer from 'nodemailer';
import { env } from '../../config/env.js';

let transport = null;

export function getMailTransport() {
  if (transport) return transport;
  transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    ...(env.SMTP_USER && env.SMTP_PASS
      ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } }
      : {}),
  });
  return transport;
}

export async function sendEmail(to, subject, message, { mailer } = {}) {
  const transportToUse = mailer ?? getMailTransport();
  return transportToUse.sendMail({
    from: env.MAIL_FROM,
    to,
    subject,
    text: message,
  });
}
