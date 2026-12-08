import { timingSafeEqual } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config, DEV_ADMIN_KEYS } from '../config.js';

const LOOPBACK = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];

export interface AuthPayload {
  userId: string;
  displayName: string;
}

export interface AuthenticatedRequest extends Request {
  auth?: AuthPayload;
}

export function signUserToken(payload: AuthPayload): string {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: '30d' });
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as AuthPayload;
    req.auth = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const key = req.headers['x-admin-key'];
  const expected = Buffer.from(config.adminApiKey);
  const given = Buffer.from(typeof key === 'string' ? key : '');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    res.status(403).json({ error: 'Admin access denied' });
    return;
  }
  // The server listens on the whole network and the default key is public, so
  // with that key only this computer may use the admin routes.
  if (DEV_ADMIN_KEYS.includes(config.adminApiKey) && !LOOPBACK.includes(req.socket.remoteAddress ?? '')) {
    res.status(403).json({ error: 'Set ADMIN_API_KEY to use the admin API from another device' });
    return;
  }
  next();
}
