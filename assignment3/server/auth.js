import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from './models.js';

const COOKIE = 'session';
const DAY = 24 * 60 * 60 * 1000;
const cookieOptions = () => ({ httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production' });

export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    Object.assign(this, { status, fields });
  }
}

const publicUser = u => ({ id: String(u._id), name: u.name, email: u.email, role: u.role });

/** Sets req.user when the cookie holds a valid token. */
export async function loadUser(req, res, next) {
  const token = req.cookies[COOKIE];
  if (token) {
    try {
      const { sub } = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
      req.user = await User.findById(sub);
    } catch (err) {
      if (!(err instanceof jwt.JsonWebTokenError)) throw err;
      res.clearCookie(COOKIE, cookieOptions());
    }
  }
  next();
}

export function requireUser(req, res, next) {
  if (!req.user) throw new HttpError(401, 'Please sign in first.');
  next();
}

function signIn(res, user, status) {
  const token = jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { expiresIn: '1d' });
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: DAY });
  res.status(status).json({ user: publicUser(user) });
}

const text = v => (typeof v === 'string' ? v : '');   // blocks objects such as {"$ne": null}
const attempts = new Map();                           // failed sign-ins, kept in memory

export const authRoutes = Router();

authRoutes.post('/register', async (req, res) => {
  const name = text(req.body.name).trim();
  const email = text(req.body.email).trim().toLowerCase();
  const password = text(req.body.password);
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new HttpError(422, 'Please fix the highlighted fields.', { password: 'Password must be 8 to 72 characters.' });
  }
  // The role is never read from the request, so nobody can register as admin.
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
  signIn(res, user, 201);
});

authRoutes.post('/login', async (req, res) => {
  const email = text(req.body.email).trim().toLowerCase();
  const key = `${req.ip}|${email}`;
  const entry = attempts.get(key);
  if (entry && entry.count >= 5 && Date.now() < entry.until) {
    throw new HttpError(429, 'Too many failed attempts. Try again in a few minutes.');
  }
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(text(req.body.password), user.passwordHash))) {
    const count = entry && Date.now() < entry.until ? entry.count + 1 : 1;
    attempts.set(key, { count, until: Date.now() + 5 * 60 * 1000 });
    throw new HttpError(401, 'Wrong email or password.');
  }
  attempts.delete(key);
  signIn(res, user, 200);
});

authRoutes.post('/logout', (req, res) => {
  res.clearCookie(COOKIE, cookieOptions());
  res.status(204).end();
});

authRoutes.get('/me', (req, res) => res.json({ user: req.user ? publicUser(req.user) : null }));
