import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { supabase } from '../supabase';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-lencre-ci-2024';

export interface AuthRequest extends Request {
  user?: any;
}

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthenticated.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    
    // Fetch user from Supabase public.users table to verify they still exist and get recent roles
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', decoded.id)
      .single();

    if (error || !user) {
      return res.status(401).json({ error: 'User no longer exists.' });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ error: 'Your account is ' + user.status });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
};

export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated.' });
  
  const adminRoles = ['admin', 'super-admin', 'super_admin'];
  if (!adminRoles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Accès refusé. Ce portail est réservé aux administrateurs.' });
  }
  
  next();
};

export const requireRedaction = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated.' });
  
  const allowedRoles = ['super-admin', 'editeur_en_chef', 'journaliste', 'redacteur_web', 'pigiste', 'photographe'];
  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Votre rôle ne vous permet pas d\'accéder à la rédaction.' });
  }
  
  next();
};
