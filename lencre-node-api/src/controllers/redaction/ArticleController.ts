import { Response } from 'express';
import { supabase } from '../../supabase';
import { AuthRequest } from '../../middleware/auth';
import slugify from 'slugify';
import { triggerRevalidation } from '../../utils/revalidation';

export const getMyArticles = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    const page = parseInt(req.query.page as string) || 1;
    const perPage = 15;

    let query = supabase
      .from('articles')
      .select('*, category:categories(*)', { count: 'exact' })
      .eq('author_id', user.id);

    if (req.query.status) {
      query = query.eq('status', req.query.status as string);
    }

    query = query.order('updated_at', { ascending: false });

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

export const createArticle = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    const { title, slug, excerpt, content, featured_image, category_id, meta_title, meta_description, meta_keywords, audio_url, credit_photo, submit_for_review } = req.body;

    const status = submit_for_review ? 'review_pending' : 'draft';

    const { data: article, error } = await (supabase
      .from('articles')
      .insert([
        {
          title,
          slug: slug || slugify(title, { lower: true }) + '-' + Math.random().toString(36).substring(2, 7),
          excerpt,
          content,
          featured_image,
          category_id,
          meta_title,
          meta_description,
          meta_keywords,
          audio_url,
          credit_photo,
          author_id: user.id,
          status,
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

    // Log activity
    try {
        await supabase.from('activity_logs').insert([
          {
            user_id: user.id,
            action: submit_for_review ? 'article_submitted' : 'article_created_draft',
            subject_type: 'App\\Models\\Article',
            subject_id: article.id,
            created_at: new Date().toISOString(),
          }
        ]);
    } catch (e) { console.warn('Activity log failed', e); }

    // Revalidation ISR : si l'article est directement soumis pour review, pré-invalider le cache
    if (submit_for_review) {
      triggerRevalidation({ tags: ['articles'] });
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
    const { submit_for_review, ...body } = req.body;

    // Verify ownership
    const { data: existing } = await (supabase.from('articles').select('author_id, status').eq('id', parseInt(id as string)).single() as any);
    if (!existing || existing.author_id !== user.id) {
        return res.status(404).json({ error: 'Article not found' });
    }

    if (!['draft', 'edit_requested', 'rejected'].includes(existing.status)) {
        return res.status(403).json({ error: 'Cet article ne peut plus être modifié (statut en cours: ' + existing.status + ')' });
    }

    const updates = {
        ...body,
        status: submit_for_review ? 'review_pending' : 'draft',
        updated_at: new Date().toISOString()
    };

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
    if (article.status === 'review_pending' || article.status === 'draft') {
      triggerRevalidation({ tags: ['articles'] });
    }

    res.json(article);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const submitArticle = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    const { id } = req.params;

    // Verify ownership
    const { data: existing } = await (supabase.from('articles').select('author_id, status').eq('id', parseInt(id as string)).single() as any);
    if (!existing || existing.author_id !== user.id) {
        return res.status(404).json({ error: 'Article not found' });
    }

    if (existing.status === 'review_pending') {
        return res.status(400).json({ error: 'Article déjà soumis pour relecture' });
    }

    if (existing.status === 'published') {
        return res.status(400).json({ error: 'Article déjà publié' });
    }

    const { data: article, error } = await (supabase
      .from('articles')
      .update({
        status: 'review_pending',
        updated_at: new Date().toISOString()
      })
      .eq('id', parseInt(id as string))
      .select()
      .single() as any);

    if (error) throw error;

    res.json({ message: 'Article soumis pour relecture', article });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getArticleById = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    const { id } = req.params;

    const { data: article, error } = await (supabase
      .from('articles')
      .select('*, category:categories(*), reviews:article_reviews(*), versions:article_versions(*)') as any)
      .eq('id', parseInt(id as string))
      .eq('author_id', user.id)
      .order('created_at', { foreignTable: 'article_versions', ascending: false })
      .limit(5, { foreignTable: 'article_versions' })
      .single();

    if (error || !article) {
      return res.status(404).json({ error: 'Article not found' });
    }

    res.json(article);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
