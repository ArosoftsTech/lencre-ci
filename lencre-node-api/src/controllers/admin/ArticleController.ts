import { Request, Response } from 'express';
import { supabase } from '../../supabase';
import { AuthRequest } from '../../middleware/auth';
import slugify from 'slugify';
import { triggerRevalidation } from '../../utils/revalidation';

export const getArticleById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const { data: article, error } = await (supabase
      .from('articles')
      .select('*, category:categories(*), reviews:article_reviews(*), versions:article_versions(*)') as any)
      .eq('id', parseInt(id as string))
      .order('created_at', { foreignTable: 'article_versions', ascending: false })
      .limit(5, { foreignTable: 'article_versions' })
      .single();

    if (error || !article) {
      return res.status(404).json({ error: 'Article non trouvé' });
    }

    res.json(article);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const createArticle = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    const { title, slug, excerpt, content, featured_image, category_id, is_trending, is_urgent, status } = req.body;

    if (!title || !content || !category_id) {
      return res.status(400).json({ error: 'Le titre, le contenu et la catégorie sont requis.' });
    }

    const articleStatus = status || 'published';
    const publishedAt = articleStatus === 'published' ? new Date().toISOString() : null;
    const generatedSlug = slug || slugify(title, { lower: true }) + '-' + Math.random().toString(36).substring(2, 7);

    const { data: article, error } = await (supabase
      .from('articles')
      .insert([
        {
          title,
          slug: generatedSlug,
          excerpt,
          content,
          featured_image,
          category_id: parseInt(category_id),
          is_trending: !!is_trending,
          is_urgent: !!is_urgent,
          author_id: user.id,
          status: articleStatus,
          published_at: publishedAt,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }
      ])
      .select()
      .single() as any);

    if (error) throw error;

    // Create version
    await supabase.from('article_versions').insert([
      {
        article_id: article.id,
        content: req.body,
        changed_by: user.id,
        created_at: new Date().toISOString(),
      }
    ]);

    // Revalidation ISR : invalider le cache des articles
    if (article.status === 'published') {
      triggerRevalidation({ tags: ['articles'], paths: ['/', `/${article.slug}`] });
    }

    res.status(201).json(article);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateArticle = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    const { id } = req.params;
    const updates = { ...req.body };

    updates.updated_at = new Date().toISOString();

    if (updates.title && !updates.slug) {
      updates.slug = slugify(updates.title, { lower: true }) + '-' + Math.random().toString(36).substring(2, 7);
    }

    if (updates.category_id) {
      updates.category_id = parseInt(updates.category_id);
    }

    if (updates.status === 'published') {
      const { data: existing } = await supabase
        .from('articles')
        .select('published_at')
        .eq('id', parseInt(id))
        .single();
      
      if (existing && !existing.published_at) {
        updates.published_at = new Date().toISOString();
      }
    }

    const { data: article, error } = await (supabase
      .from('articles')
      .update(updates)
      .eq('id', parseInt(id as string))
      .select()
      .single() as any);

    if (error) throw error;

    // Create version
    await supabase.from('article_versions').insert([
      {
        article_id: article.id,
        content: req.body,
        changed_by: user.id,
        created_at: new Date().toISOString(),
      }
    ]);

    // Revalidation ISR
    if (article.status === 'published') {
      triggerRevalidation({ tags: ['articles'], paths: ['/', `/${article.slug}`] });
    }

    res.json(article);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteArticle = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('articles')
      .delete()
      .eq('id', parseInt(id));

    if (error) throw error;

    // Revalidation ISR
    triggerRevalidation({ tags: ['articles'], paths: ['/'] });

    res.json({ message: 'Article supprimé avec succès' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const validateArticle = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { data, error } = await (supabase
      .from('articles')
      .update({ 
        status: 'published', 
        published_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', parseInt(id))
      .select()
      .single() as any);

    if (error) throw error;

    // Log moderation action
    await supabase.from('article_reviews').insert({
        article_id: parseInt(id),
        reviewer_id: (req as any).user.id,
        action: 'validate',
        created_at: new Date().toISOString()
    });

    // Revalidation ISR : article publié, invalider le cache
    triggerRevalidation({ tags: ['articles'], paths: ['/'] });

    res.json({ message: 'Article validé et publié', article: data });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const rejectArticle = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { motif } = req.body;
    
    const { data, error } = await (supabase
      .from('articles')
      .update({ 
        status: 'rejected',
        updated_at: new Date().toISOString()
      })
      .eq('id', parseInt(id))
      .select()
      .single() as any);

    if (error) throw error;

    await supabase.from('article_reviews').insert({
        article_id: parseInt(id),
        reviewer_id: (req as any).user.id,
        action: 'reject',
        motif,
        created_at: new Date().toISOString()
    });

    // Revalidation ISR : statut changé
    triggerRevalidation({ tags: ['articles'] });

    res.json({ message: 'Article rejeté', article: data });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const requestRevision = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { motif } = req.body;

    const { data, error } = await (supabase
      .from('articles')
      .update({ 
        status: 'edit_requested',
        updated_at: new Date().toISOString()
      })
      .eq('id', parseInt(id))
      .select()
      .single() as any);

    if (error) throw error;

    await supabase.from('article_reviews').insert({
        article_id: parseInt(id),
        reviewer_id: (req as any).user.id,
        action: 'request_revision',
        motif,
        created_at: new Date().toISOString()
    });

    // Revalidation ISR : statut changé
    triggerRevalidation({ tags: ['articles'] });

    res.json({ message: 'Demande de correction envoyée', article: data });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getAdminArticles = async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.per_page as string) || 15;

    let query = supabase
      .from('articles')
      .select('*, category:categories(*), author:users(id, name, email, role, bio)', { count: 'exact' }) as any;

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

    if (req.query.status) {
      query = query.eq('status', req.query.status as string);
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
    console.error('getAdminArticles error:', error.message);
    res.json({ data: [], current_page: 1, last_page: 1, per_page: 15, total: 0 });
  }
};
