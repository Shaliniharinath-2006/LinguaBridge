import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { findUserByUid, getOrCreateFirebaseUser } from '../db/repository.ts';

// Ephemeral fallback secret if JWT_SECRET env var is not configured
const RUNTIME_JWT_SECRET =
  process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');

export interface AuthenticatedDbUser {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  nativeLanguage: string;
  targetLanguage: string;
  learningLevel: string;
  onboardingCompleted: boolean;
  dailyGoalMinutes: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
}

export interface AuthRequest extends Request {
  dbUser?: AuthenticatedDbUser;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const keyBuffer = Buffer.from(keyHex, 'hex');
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

export function signSessionToken(payload: {
  uid: string;
  email: string;
}): string {
  const header = Buffer.from(
    JSON.stringify({ alg: 'HS256', typ: 'JWT' })
  ).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7; // 7 days
  const body = Buffer.from(
    JSON.stringify({ uid: payload.uid, email: payload.email, exp })
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', RUNTIME_JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

export function verifySessionToken(token: string): {
  uid: string;
  email: string;
} | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', RUNTIME_JWT_SECRET)
      .update(`${header}.${body}`)
      .digest('base64url');

    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (
      sigBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedBuf)
    ) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(body, 'base64url').toString('utf8')
    ) as { uid?: string; email?: string; exp?: number };

    if (!decoded.uid || !decoded.email || !decoded.exp) return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return { uid: decoded.uid, email: decoded.email };
  } catch {
    return null;
  }
}

export function sanitizeUser(user: {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  nativeLanguage: string;
  targetLanguage: string;
  learningLevel: string;
  onboardingCompleted: boolean;
  dailyGoalMinutes: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
}): AuthenticatedDbUser {
  return {
    id: user.id,
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    nativeLanguage: user.nativeLanguage,
    targetLanguage: user.targetLanguage,
    learningLevel: user.learningLevel,
    onboardingCompleted: user.onboardingCompleted,
    dailyGoalMinutes: user.dailyGoalMinutes,
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
    lastActiveDate: user.lastActiveDate,
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  // 1. Check server-signed JWT first for local email/password sessions
  const localClaims = verifySessionToken(token);
  if (localClaims) {
    try {
      const dbUser = await findUserByUid(localClaims.uid);
      if (!dbUser) {
        return res.status(401).json({ error: 'Account session is invalid.' });
      }
      req.dbUser = sanitizeUser(dbUser);
      return next();
    } catch (error) {
      console.error('Auth lookup failed:', error);
      return res.status(500).json({ error: 'Unable to verify session.' });
    }
  }

  // 2. Verify Firebase ID Token (Google Sign-In)
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    const email = decodedToken.email;
    if (!email) {
      return res
        .status(401)
        .json({ error: 'Authenticated account must include an email.' });
    }
    const dbUser = await getOrCreateFirebaseUser(
      decodedToken.uid,
      email,
      decodedToken.name
    );
    req.dbUser = sanitizeUser(dbUser);
    return next();
  } catch (error) {
    console.error('Token verification failed:', error);
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
};
