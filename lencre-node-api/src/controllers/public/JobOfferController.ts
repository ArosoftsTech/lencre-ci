import { Request, Response } from 'express';
import { supabase } from '../../supabase';

// GET /api/v1/job-offers — réponse paginée (comme Laravel)
export const getJobOffers = async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.per_page as string) || 15;

    let query = supabase
      .from('job_offers')
      .select('*, author:users(id, name, email)', { count: 'exact' });

    if (req.query.show_all !== '1' && req.query.show_all !== 'true') {
      query = query.eq('status', 'published');
    }

    if (req.query.status) {
      query = query.eq('status', req.query.status as string);
    }

    if (req.query.show_all === '1' || req.query.show_all === 'true') {
      query = query.order('created_at', { ascending: false });
    } else {
      query = query.order('published_at', { ascending: false });
    }

    if (req.query.type) {
      query = query.eq('type', req.query.type as string);
    }
    if (req.query.sector) {
      query = query.eq('sector', req.query.sector as string);
    }
    if (req.query.education_level) {
      query = query.eq('education_level', req.query.education_level as string);
    }
    if (req.query.search) {
      const s = req.query.search as string;
      query = query.or(`title.ilike.%${s}%,company_name.ilike.%${s}%,description.ilike.%${s}%`);
    }
    if (req.query.featured === 'true' || req.query.featured === '1') {
      query = query.eq('is_featured', true);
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
    console.error('getJobOffers error:', error.message);
    res.json({ data: [], current_page: 1, last_page: 1, per_page: 15, total: 0 });
  }
};

// GET /api/v1/job-offers/stats
export const getJobOfferStats = async (req: Request, res: Response) => {
  try {
    const { data: all, error } = await supabase
      .from('job_offers')
      .select('type, status')
      .eq('status', 'published');

    if (error) throw error;

    const items = all || [];
    const byType: Record<string, number> = {
      emploi: 0, stage: 0, freelance: 0, consultance: 0,
    };
    for (const item of items) {
      if (byType[item.type] !== undefined) byType[item.type]++;
    }

    res.json({
      total_active: items.length,
      by_type: byType,
    });
  } catch (error: any) {
    console.error('getJobOfferStats error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

// GET /api/v1/job-offers/:slug — objet directement
export const getJobOfferBySlug = async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    const { data, error } = await supabase
      .from('job_offers')
      .select('*, author:users(id, name, email)')
      .eq('slug', slug)
      .single();

    if (error || !data) {
      return res.status(404).json({ message: 'Job offer not found' });
    }

    // Incrémenter les vues
    await supabase
      .from('job_offers')
      .update({ views_count: (data.views_count || 0) + 1 })
      .eq('id', data.id);

    res.json(data);
  } catch (error: any) {
    console.error('getJobOfferBySlug error:', error.message);
    res.status(500).json({ message: error.message });
  }
};
