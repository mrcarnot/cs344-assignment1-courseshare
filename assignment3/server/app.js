import express from 'express';
import cookieParser from 'cookie-parser';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { authRoutes, loadUser, HttpError } from './auth.js';
import { materialRoutes } from './materials.js';

export function createApp() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('Set JWT_SECRET to at least 32 random characters (see .env.example).');
  }
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY' });
    next();
  });

  // CSRF protection: another site cannot add this header without CORS permission, which is never given.
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!['GET', 'HEAD'].includes(req.method) && req.get('X-Requested-With') !== 'CourseShare') {
      throw new HttpError(403, 'Request blocked.');
    }
    next();
  });
  app.use('/api', express.json({ limit: '10kb' }), cookieParser(), (req, res, next) => {
    req.body ??= {};
    next();
  }, loadUser);
  app.use('/api/auth', authRoutes);
  app.use('/api/materials', materialRoutes);
  app.use('/api', () => { throw new HttpError(404, 'No such API route.'); });

  const dist = fileURLToPath(new URL('../client/dist', import.meta.url));
  if (existsSync(dist)) app.use(express.static(dist));

  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.name === 'ValidationError') {
      const fields = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
      return res.status(422).json({ error: 'Please fix the highlighted fields.', fields });
    }
    if (err.code === 11000) {
      return res.status(409).json({ error: err.keyPattern?.email
        ? 'An account with that email already exists.'
        : 'That title already exists for this course.' });
    }
    const status = err.status || 500;
    if (status === 500) console.error(err);
    const message = err.type === 'entity.parse.failed' ? 'The request body must be valid JSON.'
      : status === 500 ? 'Something went wrong on the server.' : err.message;
    res.status(status).json({ error: message, fields: err.fields });
  });
  return app;
}
