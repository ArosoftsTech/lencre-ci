import { Request, Response } from 'express';
import { supabase } from '../../supabase';

// GET /api/v1/multimedia — réponse paginée (comme Laravel)
export const getMultimedia = async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.per_page as string) || 15;

    let query = supabase
      .from('multimedia')
      .select('*, author:users(id, name, email, role, bio)', { count: 'exact' })
      .eq('status', 'published')
      .order('published_at', { ascending: false });

    if (req.query.type && ['video', 'podcast'].includes(req.query.type as string)) {
      query = query.eq('type', req.query.type as string);
    }
    if (req.query.featured_only === '1' || req.query.featured_only === 'true') {
      query = query.eq('is_featured', true);
    }
    if (req.query.search) {
      const s = req.query.search as string;
      query = query.or(`title.ilike.%${s}%,description.ilike.%${s}%`);
    }

    const from = (page - 1) * perPage;
    const to = from + perPage - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;
    if (error) throw error;

    const total = count || 0;
    res.json({
      data: data || [],
      current_page: page,
      last_page: Math.ceil(total / perPage) || 1,
      per_page: perPage,
      total,
    });
  } catch (error: any) {
    console.error('getMultimedia error:', error.message);
    res.json({ data: [], current_page: 1, last_page: 1, per_page: 15, total: 0 });
  }
};

// GET /api/v1/multimedia/:slug — objet directement
export const getMultimediaBySlug = async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    const { data, error } = await supabase
      .from('multimedia')
      .select('*, author:users(id, name, email, role, bio)')
      .eq('slug', slug)
      .eq('status', 'published')
      .single();

    if (error || !data) {
      return res.status(404).json({ message: 'Media not found' });
    }

    // Incrémenter les vues
    await supabase
      .from('multimedia')
      .update({ views_count: (data.views_count || 0) + 1 })
      .eq('id', data.id);

    res.json(data);
  } catch (error: any) {
    console.error('getMultimediaBySlug error:', error.message);
    res.status(500).json({ message: error.message });
  }
};
