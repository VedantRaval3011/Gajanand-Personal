import { cookies } from 'next/headers';
import { randomInt } from 'crypto';
import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import nodemailer from 'nodemailer';
import PersonalDaybookAuth from '@/models/PersonalDaybookAuth';
import { DaybookError } from '@/lib/daybook/errors';
import type { UserRef } from '@/lib/daybook/types';

export const MAX_ATTEMPTS = 5;
export const LOCK_MS = 2 * 60 * 60 * 1000; // 2 hours
const RESET_COOLDOWN_MS = 5 * 60 * 1000; // at most one "forgot PIN" mail per 5 minutes
const SESSION_SECONDS = 12 * 60 * 60;
const COOKIE = 'pdb_session';
const COOKIE_PATH = '/personal-day-book';

// Entries need a createdBy; this app has no user accounts, only the PIN.
export const PERSONAL_USER: UserRef = { userId: 'personal', username: 'Personal' };

function sessionSecret() {
  const s = process.env.PERSONAL_JWT_SECRET;
  if (!s || s.length < 16) throw new Error('PERSONAL_JWT_SECRET must be set (16+ characters)');
  return new TextEncoder().encode(s);
}

// ---------- session cookie ----------

export async function startSession() {
  const token = await new SignJWT({ scope: 'personal-daybook' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(sessionSecret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: COOKIE_PATH,
    maxAge: SESSION_SECONDS,
  });
}

export async function endSession() {
  (await cookies()).set(COOKIE, '', { httpOnly: true, path: COOKIE_PATH, maxAge: 0 });
}

export async function hasSession(): Promise<boolean> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, sessionSecret());
    return payload.scope === 'personal-daybook';
  } catch {
    return false;
  }
}

// ---------- PIN state ----------

interface AuthDoc {
  pinHash: string;
  failedAttempts: number;
  lockedUntil: Date | null;
  lastResetAt: Date | null;
}

const isPin = (v: unknown): v is string => typeof v === 'string' && /^\d{4}$/.test(v);

export async function getStatus() {
  const doc = await PersonalDaybookAuth.findOne({ key: 'default' }).lean<AuthDoc | null>();
  const now = Date.now();
  const lockedUntil = doc?.lockedUntil && doc.lockedUntil.getTime() > now ? doc.lockedUntil.getTime() : null;
  return { pinSet: !!doc, lockedUntil, attemptsLeft: doc ? Math.max(0, MAX_ATTEMPTS - doc.failedAttempts) : MAX_ATTEMPTS };
}

function lockedError(lockedUntil: number) {
  return new DaybookError(423, 'Too many wrong PINs. Login is paused.', {
    code: 'LOCKED',
    extra: { lockedUntil },
  });
}

/** Checks the PIN. 5 wrong tries pause login for 2 hours. Throws DaybookError on failure. */
export async function verifyPin(pin: unknown): Promise<void> {
  if (!isPin(pin)) throw new DaybookError(400, 'Enter your 4 digit PIN.', { code: 'VALIDATION', field: 'pin' });

  const now = new Date();

  // An expired lock starts a fresh set of tries.
  await PersonalDaybookAuth.updateOne(
    { key: 'default', lockedUntil: { $lte: now } },
    { $set: { failedAttempts: 0, lockedUntil: null } }
  );

  const before = await PersonalDaybookAuth.findOne({ key: 'default' }).lean<AuthDoc | null>();
  if (!before) throw new DaybookError(404, 'No PIN is set yet. Use "Forgot PIN" to get one by email.', { code: 'NO_PIN' });
  if (before.lockedUntil && before.lockedUntil.getTime() > now.getTime()) throw lockedError(before.lockedUntil.getTime());

  // Count the try BEFORE checking the PIN, atomically, so parallel guesses can't exceed the limit.
  const doc = await PersonalDaybookAuth.findOneAndUpdate(
    { key: 'default', lockedUntil: null, failedAttempts: { $lt: MAX_ATTEMPTS } },
    { $inc: { failedAttempts: 1 } },
    { new: true }
  ).lean<AuthDoc | null>();
  if (!doc) {
    const cur = await PersonalDaybookAuth.findOne({ key: 'default' }).lean<AuthDoc | null>();
    throw lockedError(cur?.lockedUntil?.getTime() ?? Date.now() + LOCK_MS);
  }

  if (await bcrypt.compare(pin, doc.pinHash)) {
    await PersonalDaybookAuth.updateOne({ key: 'default' }, { $set: { failedAttempts: 0, lockedUntil: null } });
    return;
  }

  if (doc.failedAttempts >= MAX_ATTEMPTS) {
    const lockedUntil = new Date(Date.now() + LOCK_MS);
    await PersonalDaybookAuth.updateOne({ key: 'default', lockedUntil: null }, { $set: { lockedUntil } });
    throw lockedError(lockedUntil.getTime());
  }
  const attemptsLeft = MAX_ATTEMPTS - doc.failedAttempts;
  throw new DaybookError(401, `Wrong PIN. ${attemptsLeft} ${attemptsLeft === 1 ? 'try' : 'tries'} left.`, {
    code: 'WRONG_PIN',
    field: 'pin',
    extra: { attemptsLeft },
  });
}

// ---------- forgot PIN ----------

async function sendPinMail(pin: string) {
  const to = process.env.PERSONAL_PIN_EMAIL;
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASSWORD;
  if (!to || !user || !pass) throw new Error('PERSONAL_PIN_EMAIL, EMAIL_USER and EMAIL_PASSWORD must be set');
  const transporter = nodemailer.createTransport({ service: 'Gmail', auth: { user, pass } });
  await transporter.sendMail({
    from: user,
    to,
    subject: 'Personal Day Book: your new PIN',
    text: `Your new Personal Day Book PIN is: ${pin}\n\nIf you did not ask for this, someone pressed "Forgot PIN" on the login page. The old PIN no longer works.`,
  });
}

/** Makes a new random PIN, emails it to PERSONAL_PIN_EMAIL, and clears any lock. The PIN is never returned. */
export async function resetPin(): Promise<void> {
  const existing = await PersonalDaybookAuth.findOne({ key: 'default' }).lean<AuthDoc | null>();
  if (existing?.lastResetAt && Date.now() - existing.lastResetAt.getTime() < RESET_COOLDOWN_MS) {
    throw new DaybookError(429, 'A new PIN was sent a moment ago. Check your email, or try again in a few minutes.', {
      code: 'COOLDOWN',
    });
  }

  const pin = String(randomInt(0, 10000)).padStart(4, '0');
  const pinHash = await bcrypt.hash(pin, 10);

  await PersonalDaybookAuth.findOneAndUpdate(
    { key: 'default' },
    { $set: { pinHash, failedAttempts: 0, lockedUntil: null, lastResetAt: new Date() } },
    { upsert: true }
  );

  try {
    await sendPinMail(pin);
  } catch (error) {
    console.error('[personal-daybook] PIN email failed', error);
    // Put things back so a PIN nobody received doesn't lock the owner out.
    if (existing) {
      await PersonalDaybookAuth.updateOne(
        { key: 'default' },
        { $set: { pinHash: existing.pinHash, lastResetAt: existing.lastResetAt } }
      );
    } else {
      await PersonalDaybookAuth.deleteOne({ key: 'default' });
    }
    throw new DaybookError(502, 'Could not send the email. Please try again.', { code: 'EMAIL_FAILED' });
  }
}
