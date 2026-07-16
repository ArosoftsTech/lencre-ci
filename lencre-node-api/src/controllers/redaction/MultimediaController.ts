import { Response } from 'express';
import { supabase } from '../../supabase';
import { AuthRequest } from '../../middleware/auth';
import slugify from 'slugify';
import { triggerRevalidation } from '../../utils/revalidation';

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

    // Revalidation ISR
    if (data?.status === 'review_pending') {
      triggerRevalidation({ tags: ['multimedia'] });
    }

    res.status(201).json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getMultimediaById = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    const { id } = req.params;

    const { data, error } = await (supabase
      .from('multimedia')
      .select('*')
      .eq('id', parseInt(id as string))
      .eq('author_id', user.id)
      .single() as any);

    if (error || !data) {
      return res.status(404).json({ error: 'Média non trouvé' });
    }

    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateMultimedia = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    const { id } = req.params;
    const updates = { ...req.body };

    // Verify ownership
    const { data: existing } = await (supabase
      .from('multimedia')
      .select('author_id, status')
      .eq('id', parseInt(id as string))
      .single() as any);

    if (!existing || existing.author_id !== user.id) {
      return res.status(404).json({ error: 'Média non trouvé' });
    }

    updates.updated_at = new Date().toISOString();
    delete updates.id;
    delete updates.author_id;
    delete updates.created_at;

    const { data, error } = await (supabase
      .from('multimedia')
      .update(updates)
      .eq('id', parseInt(id as string))
      .select()
      .single() as any);

    if (error) throw error;

    // Revalidation ISR
    if (data?.status === 'review_pending') {
      triggerRevalidation({ tags: ['multimedia'] });
    }

    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const submitMultimedia = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    const { id } = req.params;

    const { data: existing } = await (supabase
      .from('multimedia')
      .select('author_id, status')
      .eq('id', parseInt(id as string))
      .single() as any);

    if (!existing || existing.author_id !== user.id) {
      return res.status(404).json({ error: 'Média non trouvé' });
    }

    if (existing.status === 'review_pending') {
      return res.status(400).json({ error: 'Média déjà soumis pour relecture' });
    }

    const { data, error } = await (supabase
      .from('multimedia')
      .update({
        status: 'review_pending',
        updated_at: new Date().toISOString()
      })
      .eq('id', parseInt(id as string))
      .select()
      .single() as any);

    if (error) throw error;

    // Revalidation ISR
    triggerRevalidation({ tags: ['multimedia'] });

    res.json({ message: 'Média soumis pour relecture', data });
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

    // Revalidation ISR
    triggerRevalidation({ tags: ['multimedia'] });

    res.json({ message: 'Média supprimé' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
