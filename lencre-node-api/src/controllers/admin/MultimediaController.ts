import { Response } from 'express';
import { supabase } from '../../supabase';
import { AuthRequest } from '../../middleware/auth';
import slugify from 'slugify';
import { triggerRevalidation } from '../../utils/revalidation';

export const getAdminMultimedia = async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.per_page as string) || 15;

    let query = supabase
      .from('multimedia')
      .select('*, author:users(id, name, email, role)', { count: 'exact' });

    if (req.query.status) {
      query = query.eq('status', req.query.status as string);
    }

    if (req.query.type) {
      query = query.eq('type', req.query.type as string);
    }

    query = query.order('created_at', { ascending: false });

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
    console.error('getAdminMultimedia error:', error.message);
    res.status(500).json({ error: error.message });
  }
};

export const getAdminMultimediaById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const { data, error } = await (supabase
      .from('multimedia')
      .select('*, author:users(id, name, email, role)')
      .eq('id', parseInt(id as string))
      .single() as any);

    if (error || !data) {
      return res.status(404).json({ error: 'Média non trouvé' });
    }

    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const createMultimedia = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    const { title, description, type, external_url, embed_url, thumbnail, duration, is_featured, status } = req.body;

    if (!title || !external_url) {
      return res.status(400).json({ error: 'Le titre et l\'URL externe sont requis.' });
    }

    const randomSuffix = Math.random().toString(36).substring(2, 7);
    const slug = slugify(title, { lower: true }) + '-' + randomSuffix;

    const mediaStatus = status || 'draft';
    const publishedAt = mediaStatus === 'published' ? new Date().toISOString() : null;

    const { data, error } = await supabase
      .from('multimedia')
      .insert([
        {
          title,
          slug,
          description,
          type: type || 'video',
          external_url,
          embed_url,
          thumbnail,
          duration,
          is_featured: !!is_featured,
          status: mediaStatus,
          author_id: user.id,
          published_at: publishedAt,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }
      ])
      .select()
      .single();

    if (error) throw error;

    // Revalidation ISR
    if (data?.status === 'published') {
      triggerRevalidation({ tags: ['multimedia'], paths: ['/', '/video-audio'] });
    }

    res.status(201).json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateMultimedia = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };

    updates.updated_at = new Date().toISOString();

    if (updates.title) {
      const randomSuffix = Math.random().toString(36).substring(2, 7);
      updates.slug = slugify(updates.title, { lower: true }) + '-' + randomSuffix;
    }

    if (updates.status === 'published') {
      const { data: existing } = await supabase
        .from('multimedia')
        .select('published_at')
        .eq('id', parseInt(id))
        .single();
      
      if (existing && !existing.published_at) {
        updates.published_at = new Date().toISOString();
      }
    }

    const { data, error } = await supabase
      .from('multimedia')
      .update(updates)
      .eq('id', parseInt(id))
      .select()
      .single();

    if (error) throw error;

    // Revalidation ISR
    if (data?.status === 'published') {
      triggerRevalidation({ tags: ['multimedia'], paths: ['/', '/video-audio'] });
    }

    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteMultimedia = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('multimedia')
      .delete()
      .eq('id', parseInt(id));

    if (error) throw error;

    // Revalidation ISR
    triggerRevalidation({ tags: ['multimedia'], paths: ['/', '/video-audio'] });

    res.json({ message: 'Média multimédia supprimé' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const validateMultimedia = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from('multimedia')
      .update({ 
        status: 'published', 
        published_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', parseInt(id))
      .select()
      .single();

    if (error) throw error;

    // Revalidation ISR
    triggerRevalidation({ tags: ['multimedia'], paths: ['/', '/video-audio'] });

    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const rejectMultimedia = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from('multimedia')
      .update({ 
        status: 'rejected',
        updated_at: new Date().toISOString()
      })
      .eq('id', parseInt(id))
      .select()
      .single();

    if (error) throw error;

    // Revalidation ISR
    triggerRevalidation({ tags: ['multimedia'], paths: ['/', '/video-audio'] });

    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
