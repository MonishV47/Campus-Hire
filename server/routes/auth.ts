import express from 'express';
import {
  type AuthenticatedRequest,
  requireAuth,
  signAuthToken,
  verifyPassword,
} from '../middleware/auth.ts';
import {
  demoLoginSchema,
  loginSchema,
  profileUpdateSchema,
  registerSchema,
} from '../middleware/validation.ts';
import { type CampusHireStore, sanitizeUser } from '../services/store.ts';

export function createAuthRouter(store: CampusHireStore) {
  const router = express.Router();

  router.post('/demo-login', (req, res) => {
    const parsed = demoLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid role selection',
      });
    }
    const user = store.getDemoUserByRole(parsed.data.role);
    if (!user) {
      return res.status(404).json({ error: 'Demo profile not found' });
    }
    const safeUser = sanitizeUser(user);
    const token = signAuthToken(safeUser);
    return res.json({ token, user: safeUser });
  });

  router.post('/login', (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid login payload',
      });
    }
    const user = store.getUserByEmail(parsed.data.email);
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const safeUser = sanitizeUser(user);
    const token = signAuthToken(safeUser);
    return res.json({ token, user: safeUser });
  });

  router.post('/register', (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid registration payload',
      });
    }
    if (store.getUserByEmail(parsed.data.email)) {
      return res
        .status(409)
        .json({ error: 'An account with this email already exists' });
    }
    const created = store.createUser(parsed.data);
    const safeUser = sanitizeUser(created);
    const token = signAuthToken(safeUser);
    return res.status(201).json({ token, user: safeUser });
  });

  router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
    return res.json({ user: req.user });
  });

  router.patch('/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid profile update',
      });
    }
    const updated = store.updateUserProfile(req.user!.id, parsed.data);
    if (!updated) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({ user: sanitizeUser(updated) });
  });

  return router;
}
