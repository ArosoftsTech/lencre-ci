import { Response } from 'express';
import { supabase } from '../../supabase';
import { AuthRequest } from '../../middleware/auth';

export const getRedactionStats = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    const userId = user.id;

    const [
      { count: draftsCount },
      { count: pendingCount },
      { count: publishedCount }
    ] = await Promise.all([
      supabase.from('articles').select('*', { count: 'exact', head: true }).eq('author_id', userId).in('status', ['draft', 'edit_requested']),
      supabase.from('articles').select('*', { count: 'exact', head: true }).eq('author_id', userId).eq('status', 'review_pending'),
      supabase.from('articles').select('*', { count: 'exact', head: true }).eq('author_id', userId).eq('status', 'published')
    ]);

    res.json({
      drafts: draftsCount || 0,
      pending: pendingCount || 0,
      published: publishedCount || 0,
      storage_used_mb: user.storage_used_mb || 0,
      storage_quota_mb: user.storage_quota_mb || 100,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getProfile = async (req: AuthRequest, res: Response) => {
  res.json(req.user);
};

export const updateProfile = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    const { name, bio, profile_image } = req.body;

    const { data, error } = await supabase
      .from('users')
      .update({ name, bio, profile_image, updated_at: new Date().toISOString() })
      .eq('id', user.id)
      .select()
      .single();

    if (error) throw error;

    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
