import { Request, Response } from 'express';
import { supabase } from '../../supabase';
import bcrypt from 'bcryptjs';

export const getUsers = async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const perPage = 50;

    let query = supabase
      .from('users')
      .select('*', { count: 'exact' });

    if (req.query.role) {
      query = query.eq('role', req.query.role as string);
    }

    query = query.order('created_at', { ascending: false });

    const from = (page - 1) * perPage;
    const to = from + perPage - 1;
    query = query.range(from, to);

    const { data, error, count } = await (query as any);
    if (error) throw error;

    res.json({
      data: data || [],
      current_page: page,
      last_page: Math.ceil((count || 0) / perPage) || 1,
      per_page: perPage,
      total: count || 0,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const createUser = async (req: Request, res: Response) => {
  try {
    const { name, email, password, role, status, storage_quota_mb } = req.body;

    const hashedPassword = await bcrypt.hash(password, 10);

    const { data, error } = await (supabase
      .from('users')
      .insert([
        {
          name,
          email,
          password: hashedPassword,
          role,
          status: status || 'active',
          storage_quota_mb: storage_quota_mb || 100,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }
      ])
      .select()
      .single() as any);

    if (error) throw error;

    res.status(201).json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates: any = { ...req.body };
    delete updates.id;

    if (updates.password) {
      updates.password = await bcrypt.hash(updates.password, 10);
    } else {
      delete updates.password;
    }

    updates.updated_at = new Date().toISOString();

    const { data, error } = await (supabase
      .from('users')
      .update(updates)
      .eq('id', parseInt(id as string))
      .select()
      .single() as any);

    if (error) throw error;

    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteUser = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const userIdToDelete = parseInt(id as string);

    if (userIdToDelete === req.user.id) {
      return res.status(403).json({ error: 'Vous ne pouvez pas supprimer votre propre compte.' });
    }

    const { error } = await supabase
      .from('users')
      .delete()
      .eq('id', userIdToDelete);

    if (error) throw error;

    res.json({ message: 'Utilisateur supprimé' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
