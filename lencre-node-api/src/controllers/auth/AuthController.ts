import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { supabase } from '../../supabase';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-lencre-ci-2024';

export const login = async (req: Request, res: Response) => {
  const { email, password, panel } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    console.log('Login attempt for:', email);
    // 1. Fetch user by email
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (error || !user) {
      console.log('User not found or Supabase error:', error?.message);
      return res.status(401).json({ error: 'Identifiants incorrects.' });
    }

    // 2. Check password
    const hashedPassword = user.password.replace('$2y$', '$2a$');
    const isValid = await bcrypt.compare(password, hashedPassword);
    console.log('Password valid:', isValid);
    
    if (!isValid) {
      return res.status(401).json({ error: 'Identifiants incorrects.' });
    }

    // 3. Check roles based on the requested panel
    console.log('User role:', user.role, 'Requested panel:', panel);
    if (panel === 'admin') {
      const adminRoles = ['admin', 'super-admin', 'super_admin'];
      if (!adminRoles.includes(user.role)) {
        return res.status(403).json({ error: 'Accès refusé. Ce portail est réservé aux administrateurs.' });
      }
    } else if (panel === 'redaction') {
      const allowedRoles = ['super-admin', 'editeur_en_chef', 'journaliste', 'redacteur_web', 'pigiste', 'photographe'];
      if (!allowedRoles.includes(user.role)) {
        return res.status(403).json({ error: 'Votre rôle ne vous permet pas d\'accéder à la rédaction.' });
      }
    }

    // 4. Generate JWT
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    return res.json({
      access_token: token,
      token_type: 'bearer',
      expires_in: 24 * 60 * 60,
      panel: panel || 'common',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (err: any) {
    console.error('Login error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const me = async (req: any, res: Response) => {
  if (!req.user) {
    console.log('Unauthenticated access attempt to /me');
    return res.status(401).json({ error: 'Unauthenticated.' });
  }

  console.log('User info requested (/me) for:', req.user.email);
  // Return user info similar to login response but direct object
  return res.json({
    id: req.user.id,
    name: req.user.name,
    email: req.user.email,
    role: req.user.role,
    status: req.user.status,
    bio: req.user.bio,
    storage_quota_mb: req.user.storage_quota_mb,
    storage_used_mb: req.user.storage_used_mb
  });
};

export const logout = async (req: Request, res: Response) => {
  // In JWT, logout is usually handled client-side by deleting the token.
  // We can just return success to match the Laravel API.
  return res.json({ message: 'Successfully logged out' });
};
