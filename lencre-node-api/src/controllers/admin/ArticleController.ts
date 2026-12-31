import { Request, Response } from 'express';
import { supabase } from '../../supabase';
import { AuthRequest } from '../../middleware/auth';
import slugify from 'slugify';
import { triggerRevalidation } from '../../utils/revalidation';

function sanitizePostgrestLike(term: string): string {
  // Neutraliser les caractères spéciaux de syntaxe PostgREST (.or / .ilike)
  return term.replace(/[,()*\\]/g, ' ').replace(/\s+/g, ' ').trim();
}

function buildArticleRevalidationPayload(article: any, extraPaths: string[] = []) {
  const categorySlug = article?.category?.slug;
  const articlePath = categorySlug && article?.slug ? `/${categorySlug}/${article.slug}` : null;
  const categoryPath = categorySlug ? `/${categorySlug}` : null;

  const paths = Array.from(
    new Set(
      ['/', '/mon-griot', categoryPath, articlePath, ...extraPaths].filter(
        (p): p is string => Boolean(p)
      )
    )
  );

  const tags = Array.from(
    new Set(
      ['articles', 'trending', 'essentiel', article?.slug ? `article-${article.slug}` : null].filter(
        (t): t is string => Boolean(t)
      )
    )
  );

  return { tags, paths };
}

export const getArticleById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const { data: article, error } = await (supabase
      .from('articles')
      .select('*, category:categories(*), author:users(id, name, email, role), reviews:article_reviews(*), versions:article_versions(*)') as any)
      .eq('id', parseInt(id as string, 10))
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
          category_id: parseInt(category_id, 10),
          is_trending: !!is_trending,
          is_urgent: !!is_urgent,
          author_id: user.id,
          status: articleStatus,
          published_at: publishedAt,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }
      ])
      .select('*, category:categories(*)')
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

    // Revalidation ISR : invalider le cache des articles et blocs d'accueil
    if (article.status === 'published') {
      triggerRevalidation(buildArticleRevalidationPayload(article));
    }

    res.status(201).json(article);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateArticle = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    const id = parseInt(req.params.id as string, 10);

    // Récupérer l'état existant pour préserver slug et published_at sauf demande explicite
    const { data: existing, error: existingErr } = await (supabase
      .from('articles')
      .select('id, slug, published_at, status, category_id, category:categories(slug)')
      .eq('id', id)
      .single() as any);

    if (existingErr || !existing) {
      return res.status(404).json({ error: 'Article non trouvé' });
    }

    const updates: Record<string, any> = {};
    const allowedFields = [
      'title',
      'excerpt',
      'content',
      'featured_image',
      'category_id',
      'is_trending',
      'is_urgent',
      'status',
      'credit_photo',
      'audio_url',
      'meta_title',
      'meta_description',
      'meta_keywords',
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.category_id !== undefined) {
      updates.category_id = parseInt(String(updates.category_id), 10);
    }

    // Ne modifier le slug que s'il est explicitement fourni et non vide
    if (typeof req.body.slug === 'string' && req.body.slug.trim()) {
      updates.slug = req.body.slug.trim();
    }

    // Préserver published_at existant sauf si explicitement demandé ou si première publication
    if (typeof req.body.published_at === 'string' && req.body.published_at.trim()) {
      updates.published_at = req.body.published_at.trim();
    } else if (updates.status === 'published' && !existing.published_at) {
      updates.published_at = new Date().toISOString();
    }

    updates.updated_at = new Date().toISOString();

    const { data: article, error } = await (supabase
      .from('articles')
      .update(updates)
      .eq('id', id)
      .select('*, category:categories(*)')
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

    // Revalidation ISR : page publique de l'article (ancienne et nouvelle) + blocs d'accueil
    if (article.status === 'published' || existing.status === 'published') {
      const oldCategorySlug = existing.category?.slug;
      const oldPath = oldCategorySlug && existing.slug ? [`/${oldCategorySlug}/${existing.slug}`, `/${oldCategorySlug}`] : [];
      triggerRevalidation(buildArticleRevalidationPayload(article, oldPath));
    }

    res.json(article);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteArticle = async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);

    const { data: existing } = await (supabase
      .from('articles')
      .select('slug, category:categories(slug)')
      .eq('id', id)
      .maybeSingle() as any);

    const { error } = await supabase
      .from('articles')
      .delete()
      .eq('id', id);

    if (error) throw error;

    // Revalidation ISR
    triggerRevalidation(buildArticleRevalidationPayload(existing || {}));

    res.json({ message: 'Article supprimé avec succès' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const validateArticle = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    const nowIso = new Date().toISOString();

    const { data: existing } = await supabase
      .from('articles')
      .select('published_at')
      .eq('id', id)
      .maybeSingle();

    const { data, error } = await (supabase
      .from('articles')
      .update({
        status: 'published',
        published_at: existing?.published_at || nowIso,
        updated_at: nowIso,
      })
      .eq('id', id)
      .select('*, category:categories(*)')
      .single() as any);

    if (error) throw error;

    // Log moderation action
    await supabase.from('article_reviews').insert({
      article_id: id,
      reviewer_id: (req as any).user.id,
      action: 'validate',
      created_at: nowIso,
    });

    // Revalidation ISR : article publié, invalider l'accueil et les rubriques
    triggerRevalidation(buildArticleRevalidationPayload(data));

    res.json({ message: 'Article validé et publié', article: data });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const rejectArticle = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    const { motif } = req.body;

    const { data, error } = await (supabase
      .from('articles')
      .update({
        status: 'rejected',
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single() as any);

    if (error) throw error;

    await supabase.from('article_reviews').insert({
      article_id: id,
      reviewer_id: (req as any).user.id,
      action: 'reject',
      motif,
      created_at: new Date().toISOString(),
    });

    // Revalidation ISR : statut changé
    triggerRevalidation({ tags: ['articles', 'essentiel'] });

    res.json({ message: 'Article rejeté', article: data });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const requestRevision = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    const { motif } = req.body;

    const { data, error } = await (supabase
      .from('articles')
      .update({
        status: 'edit_requested',
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single() as any);

    if (error) throw error;

    await supabase.from('article_reviews').insert({
      article_id: id,
      reviewer_id: (req as any).user.id,
      action: 'request_revision',
      motif,
      created_at: new Date().toISOString(),
    });

    // Revalidation ISR : statut changé
    triggerRevalidation({ tags: ['articles', 'essentiel'] });

    res.json({ message: 'Demande de correction envoyée', article: data });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getAdminArticles = async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const perPage = Math.min(100, Math.max(1, parseInt(req.query.per_page as string, 10) || 20));
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const categorySlug = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const authorIdParam = req.query.author_id ? parseInt(req.query.author_id as string, 10) : null;
    const dateFrom = typeof req.query.date_from === 'string' ? req.query.date_from.trim() : '';
    const dateTo = typeof req.query.date_to === 'string' ? req.query.date_to.trim() : '';
    const rawSearch = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const sortByAllowed = ['published_at', 'created_at', 'updated_at'] as const;
    const requestedSortBy = typeof req.query.sort_by === 'string' ? req.query.sort_by : '';
    const sortBy = (sortByAllowed as readonly string[]).includes(requestedSortBy)
      ? requestedSortBy
      : status === 'published'
        ? 'published_at'
        : 'created_at';
    const sortAsc = req.query.sort_dir === 'asc';

    let query = supabase
      .from('articles')
      .select('*, category:categories(*), author:users(id, name, email, role, bio)', { count: 'exact' }) as any;

    if (categorySlug) {
      const { data: cat } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', categorySlug)
        .maybeSingle();

      if (!cat) {
        return res.json({ data: [], current_page: 1, last_page: 1, per_page: perPage, total: 0 });
      }
      query = query.eq('category_id', cat.id);
    }

    if (authorIdParam && !Number.isNaN(authorIdParam)) {
      query = query.eq('author_id', authorIdParam);
    }

    if (status) {
      query = query.eq('status', status);
    }

    const dateColumn = status === 'published' ? 'published_at' : 'created_at';
    if (dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
      query = query.gte(dateColumn, `${dateFrom}T00:00:00.000Z`);
    }
    if (dateTo && /^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
      query = query.lte(dateColumn, `${dateTo}T23:59:59.999Z`);
    }

    if (rawSearch) {
      const safeSearch = sanitizePostgrestLike(rawSearch);
      if (safeSearch) {
        // Recherche par titre OU par nom d'auteur
        const { data: matchingAuthors } = await supabase
          .from('users')
          .select('id')
          .ilike('name', `%${safeSearch}%`);

        const authorIds = (matchingAuthors || [])
          .map((u: any) => Number(u.id))
          .filter((id: number) => !Number.isNaN(id));

        if (authorIds.length > 0) {
          query = query.or(`title.ilike.%${safeSearch}%,author_id.in.(${authorIds.join(',')})`);
        } else {
          query = query.ilike('title', `%${safeSearch}%`);
        }
      }
    }

    if (sortBy === 'published_at') {
      query = query
        .order('published_at', { ascending: sortAsc, nullsFirst: false })
        .order('created_at', { ascending: sortAsc });
    } else {
      query = query.order(sortBy, { ascending: sortAsc });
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
    console.error('getAdminArticles error:', error.message);
    res.json({ data: [], current_page: 1, last_page: 1, per_page: 20, total: 0 });
  }
};
