import { Request, Response } from 'express';
import { supabase } from '../../supabase';

// GET /api/v1/articles — retourne une réponse paginée (comme Laravel)
export const getArticles = async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.per_page as string) || 15;

    let query = supabase
      .from('articles')
      .select('*, category:categories(*), author:users(id, name, email, role, bio)', { count: 'exact' })
      .eq('status', 'published') as any;

    // Filtre par catégorie (slug)
    if (req.query.category) {
      const { data: cat } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', req.query.category as string)
        .single();

      if (cat) {
        query = query.eq('category_id', cat.id);
      }
    }

    if (req.query.author_id) {
      query = query.eq('author_id', parseInt(req.query.author_id as string));
    }



    if (req.query.search) {
      const search = req.query.search as string;
      query = query.or(`title.ilike.%${search}%,excerpt.ilike.%${search}%,content.ilike.%${search}%`);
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
    console.error('getArticles error:', error.message);
    res.json({ data: [], current_page: 1, last_page: 1, per_page: 15, total: 0 });
  }
};

// GET /api/v1/articles/trending — retourne un tableau directement
export const getTrendingArticles = async (req: Request, res: Response) => {
  try {
    const { data, error } = await (supabase
      .from('articles')
      .select('*, category:categories(*), author:users(id, name, email, role, bio)') as any)
      .eq('status', 'published')
      .eq('is_trending', true)
      .order('created_at', { ascending: false })
      .limit(5);

    if (error) throw error;
    res.json(data || []);
  } catch (error: any) {
    console.error('getTrendingArticles error:', error.message);
    res.json([]);
  }
};

// GET /api/v1/articles/:slug — retourne un objet directement
export const getArticleBySlug = async (req: Request, res: Response) => {
  try {
    const slug = req.params.slug as string;
    const { data, error } = await (supabase
      .from('articles')
      .select('*, category:categories(*), author:users(id, name, email, role, bio)') as any)
      .eq('slug', slug)
      .eq('status', 'published')
      .single();

    if (error || !data) {
      return res.status(404).json({ message: 'Article not found' });
    }

    res.json(data);
  } catch (error: any) {
    console.error('getArticleBySlug error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

// POST /api/v1/articles/:id/share
export const incrementShare = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);

    const { data: article } = await supabase
      .from('articles')
      .select('shares_count')
      .eq('id', id)
      .single();

    if (!article) return res.status(404).json({ message: 'Article not found' });

    const newCount = (article.shares_count || 0) + 1;
    await supabase.from('articles').update({ shares_count: newCount }).eq('id', id);

    res.json({ shares_count: newCount });
  } catch (error: any) {
    console.error('incrementShare error:', error.message);
    res.status(500).json({ message: error.message });
  }
};
