import { Response } from 'express';
import { supabase } from '../../supabase';
import { AuthRequest } from '../../middleware/auth';
import slugify from 'slugify';

export const getMyMultimedia = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    const page = parseInt(req.query.page as string) || 1;
    const perPage = 15;

    let query = supabase
      .from('multimedia')
      .select('*', { count: 'exact' })
      .eq('author_id', user.id);

    if (req.query.status) {
      query = query.eq('status', req.query.status as string);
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

export const createMultimedia = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    const { title, description, type, external_url, thumbnail, duration, submit } = req.body;

    const slug = slugify(title, { lower: true }) + '-' + Math.random().toString(36).substring(2, 7);
    
    // Simple helper for YouTube embed
    let embedUrl = '';
    if (external_url && (external_url.includes('youtube.com') || external_url.includes('youtu.be'))) {
        const vid = external_url.match(/(?:v=|\/)([0-9A-Za-z_-]{11})/);
        if (vid) embedUrl = `https://www.youtube.com/embed/${vid[1]}`;
    }

    const { data, error } = await (supabase
      .from('multimedia')
      .insert([
        {
          title,
          slug,
          description,
          type: type || 'video',
          external_url,
          embed_url: embedUrl,
          thumbnail,
          duration,
          status: submit ? 'review_pending' : 'draft',
          author_id: user.id,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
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

export const deleteMultimedia = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    const { id } = req.params;

    const { error } = await supabase
      .from('multimedia')
      .delete()
      .eq('id', parseInt(id as string))
      .eq('author_id', user.id);

    if (error) throw error;
    res.json({ message: 'Média supprimé' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
