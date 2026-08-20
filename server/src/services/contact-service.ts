import nodemailer from 'nodemailer';
import type { Database } from '../db/pool.js';
import { sql } from '../db/pool.js';
import { randomUUID } from 'node:crypto';
import { env } from '../config/env.js';
import { ApiError } from '../errors.js';
import type { contactSchema } from '../validators/contact.js';
import type { z } from 'zod';

type ContactInput = z.infer<typeof contactSchema>;
type EmailTransport = { sendMail(input: { from: string; to: string; subject: string; text: string }): Promise<{ messageId?: string }> };

const CONTACT_INBOX = 'onecallhomeservices08@gmail.com';

function configuredTransport(): EmailTransport | undefined {
  if (!env.SMTP_HOST || !env.SMTP_PORT || !env.SMTP_USER || !env.SMTP_PASSWORD || !env.SMTP_FROM) return undefined;
  return nodemailer.createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_PORT === 465, auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }, connectionTimeout: 10_000, socketTimeout: 10_000 });
}

const transport = configuredTransport();

async function sendContactEmail(input: ContactInput, emailTransport = transport, from = env.SMTP_FROM) {
  if (!emailTransport || !from) throw new ApiError(503, 'EMAIL_NOT_CONFIGURED', 'Email delivery is not configured');
  const sent = await emailTransport.sendMail({
    from,
    to: CONTACT_INBOX,
    subject: `Contact message from ${input.name}`,
    text: `One Call Home Solution — website contact form\n\nName: ${input.name}\nPhone: ${input.phone}\nEmail: ${input.email ?? '—'}\n\nMessage:\n${input.message}`
  });
  if (!sent || typeof sent !== 'object') throw new ApiError(502, 'EMAIL_PROVIDER_RESPONSE_INVALID', 'Email provider returned an invalid response');
}

export async function submitContact(db: Database, input: ContactInput) {
  const id = randomUUID();
  await db.query(sql('insert into public.contact_messages (id, name, phone, email, message) values ($1, $2, $3, $4, $5)', 'insert into contact_messages (id, name, phone, email, message) values (?, ?, ?, ?, ?)'), [id, input.name, input.phone, input.email ?? null, input.message]);
  if (!id) throw new ApiError(500, 'INTERNAL_ERROR', 'Could not save your message');
  try {
    await sendContactEmail(input);
    await db.query(sql('update public.contact_messages set email_sent=true where id=$1', 'update contact_messages set email_sent=true where id=?'), [id]);
  } catch (error) {
    throw error instanceof ApiError ? error : new ApiError(502, 'EMAIL_DELIVERY_FAILED', 'We could not send your message. Please try again or call us.');
  }
  return { id };
}
