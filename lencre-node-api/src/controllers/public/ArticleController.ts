import { Request, Response } from 'express';
import { supabase } from '../../supabase';

function normalizeText(input: string): string {
  return (input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function stripHtml(html: string): string {
  return (html || '').replace(/<[^>]+>/g, ' ');
}

function formatAbidjanDayMonth(date: Date): string {
  const parts = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Africa/Abidjan',
    day: '2-digit',
    month: '2-digit',
  }).formatToParts(date);
  const day = parts.find((p) => p.type === 'day')?.value || '01';
  const month = parts.find((p) => p.type === 'month')?.value || '01';
  return `${day}/${month}`;
}

function getAbidjanDayRangeUtc(): { startIso: string; endIso: string; dayMonth: string } {
  const now = new Date();
  // Africa/Abidjan est en UTC+0 toute l'année (pas d'heure d'été)
  const ymd = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Abidjan',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

  return {
    startIso: `${ymd}T00:00:00.000Z`,
    endIso: `${ymd}T23:59:59.999Z`,
    dayMonth: formatAbidjanDayMonth(now),
  };
}

// GET /api/v1/articles — retourne une réponse paginée (avec recherche sécurisée et tri par pertinence)
export const getArticles = async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const perPage = Math.min(100, Math.max(1, parseInt(req.query.per_page as string, 10) || 15));
    const categorySlug = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const authorId = req.query.author_id ? parseInt(req.query.author_id as string, 10) : null;
    const rawSearch = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    // Recherche vide ou trop courte (< 2 caractères)
    if (req.query.search !== undefined && rawSearch.length > 0 && rawSearch.length < 2) {
      return res.json({
        data: [],
        current_page: 1,
        last_page: 1,
        per_page: perPage,
        total: 0,
        message: 'Veuillez saisir au moins 2 caractères pour effectuer une recherche.',
      });
    }

    // 1. Mode recherche : insensible à la casse et aux accents, sur titre / chapô / texte des articles PUBLIÉS
    if (rawSearch.length >= 2) {
      const offset = (page - 1) * perPage;

      // Tentative via la fonction PostgreSQL paramétrée (unaccent + scoring)
      const { data: rpcRows, error: rpcError } = await supabase.rpc('search_published_articles', {
        p_query: rawSearch,
        p_limit: perPage,
        p_offset: offset,
        p_category_slug: categorySlug || null,
        p_author_id: authorId && !Number.isNaN(authorId) ? authorId : null,
      });

      if (!rpcError && Array.isArray(rpcRows)) {
        if (rpcRows.length === 0) {
          return res.json({
            data: [],
            current_page: page,
            last_page: 1,
            per_page: perPage,
            total: 0,
          });
        }

        const ids = rpcRows.map((r: any) => r.id);
        const total = Number(rpcRows[0]?.total_count || rpcRows.length);

        const { data: fullArticles, error: fetchErr } = await (supabase
          .from('articles')
          .select('*, category:categories(*), author:users(id, name, email, role, bio)') as any)
          .in('id', ids)
          .eq('status', 'published');

        if (fetchErr) throw fetchErr;

        const orderMap = new Map<number, number>();
        ids.forEach((id: number, idx: number) => orderMap.set(id, idx));
        const sorted = (fullArticles || []).sort(
          (a: any, b: any) => (orderMap.get(a.id) ?? 9999) - (orderMap.get(b.id) ?? 9999)
        );

        return res.json({
          data: sorted,
          current_page: page,
          last_page: Math.ceil(total / perPage) || 1,
          per_page: perPage,
          total,
        });
      }

      // Fallback sécurisé côté Node.js si la migration RPC n'est pas encore appliquée :
      // aucune interpolation de chaîne utilisateur dans PostgREST (.or/.ilike).
      let resolvedCategoryId: number | null = null;
      if (categorySlug) {
        const { data: cat } = await supabase
          .from('categories')
          .select('id')
          .eq('slug', categorySlug)
          .maybeSingle();
        if (!cat) {
          return res.json({ data: [], current_page: 1, last_page: 1, per_page: perPage, total: 0 });
        }
        resolvedCategoryId = cat.id;
      }

      const allPublished: any[] = [];
      const batchSize = 1000;
      for (let batchStart = 0; ; batchStart += batchSize) {
        let batchQuery = supabase
          .from('articles')
          .select('id, title, excerpt, content, published_at, created_at')
          .eq('status', 'published')
          .order('id', { ascending: true })
          .range(batchStart, batchStart + batchSize - 1) as any;

        if (resolvedCategoryId !== null) {
          batchQuery = batchQuery.eq('category_id', resolvedCategoryId);
        }
        if (authorId && !Number.isNaN(authorId)) {
          batchQuery = batchQuery.eq('author_id', authorId);
        }

        const { data: batchRows, error: allErr } = await batchQuery;
        if (allErr) throw allErr;
        if (!batchRows || batchRows.length === 0) break;
        allPublished.push(...batchRows);
        if (batchRows.length < batchSize) break;
      }

      const cleanQuery = normalizeText(rawSearch);
      const terms = cleanQuery.split(' ').filter((t) => t.length > 0);

      const scored = (allPublished || [])
        .map((article: any) => {
          const normTitle = normalizeText(article.title || '');
          const normExcerpt = normalizeText(article.excerpt || '');
          const normContent = normalizeText(stripHtml(article.content || ''));
          const combined = `${normTitle} ${normExcerpt} ${normContent}`;

          const allTermsMatch = terms.every((t) => combined.includes(t));
          if (!allTermsMatch) return null;

          let score = 0;
          if (normTitle.includes(cleanQuery)) score += 25;
          if (normExcerpt.includes(cleanQuery)) score += 10;

          for (const t of terms) {
            if (normTitle.includes(t)) score += 10;
            if (normExcerpt.includes(t)) score += 4;
            if (normContent.includes(t)) score += 1.5;
          }

          return { id: article.id, published_at: article.published_at, created_at: article.created_at, score };
        })
        .filter((item: any): item is { id: number; published_at: string; created_at: string; score: number } => item !== null && item.score > 0)
        .sort((a: { published_at: string; created_at: string; score: number }, b: { published_at: string; created_at: string; score: number }) => {
          if (b.score !== a.score) return b.score - a.score;
          const dateA = new Date(a.published_at || a.created_at).getTime();
          const dateB = new Date(b.published_at || b.created_at).getTime();
          return dateB - dateA;
        });

      const total = scored.length;
      const pagedIds = scored.slice(offset, offset + perPage).map((s: any) => s.id);
      if (pagedIds.length === 0) {
        return res.json({
          data: [],
          current_page: page,
          last_page: Math.ceil(total / perPage) || 1,
          per_page: perPage,
          total,
        });
      }

      const { data: fullPageRows, error: pageErr } = await (supabase
        .from('articles')
        .select('*, category:categories(*), author:users(id, name, email, role, bio)') as any)
        .in('id', pagedIds)
        .eq('status', 'published');

      if (pageErr) throw pageErr;

      const orderMap = new Map<number, number>();
      pagedIds.forEach((id: number, idx: number) => orderMap.set(id, idx));
      const paginated = (fullPageRows || []).sort(
        (a: any, b: any) => (orderMap.get(a.id) ?? 9999) - (orderMap.get(b.id) ?? 9999)
      );

      return res.json({
        data: paginated,
        current_page: page,
        last_page: Math.ceil(total / perPage) || 1,
        per_page: perPage,
        total,
      });
    }

    // 2. Mode liste standard (sans recherche)
    let query = supabase
      .from('articles')
      .select('*, category:categories(*), author:users(id, name, email, role, bio)', { count: 'exact' })
      .eq('status', 'published') as any;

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

    if (authorId && !Number.isNaN(authorId)) {
      query = query.eq('author_id', authorId);
    }

    query = query
      .order('published_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });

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

// GET /api/v1/articles/essentiel — articles publiés AUJOURD'HUI (Africa/Abidjan), sinon les plus récents
export const getEssentielArticles = async (req: Request, res: Response) => {
  try {
    const limit = Math.min(10, Math.max(1, parseInt(req.query.limit as string, 10) || 4));
    const { startIso, endIso, dayMonth } = getAbidjanDayRangeUtc();

    const { data: todayData, error: todayError } = await (supabase
      .from('articles')
      .select('*, category:categories(*), author:users(id, name, email, role, bio)') as any)
      .eq('status', 'published')
      .gte('published_at', startIso)
      .lte('published_at', endIso)
      .order('published_at', { ascending: false })
      .limit(limit);

    if (todayError) throw todayError;

    if (todayData && todayData.length > 0) {
      return res.json({
        date_abidjan: dayMonth,
        is_today: true,
        items: todayData,
      });
    }

    // Repli : afficher les articles publiés les plus récents plutôt qu'un bloc vide
    const { data: recentData, error: recentError } = await (supabase
      .from('articles')
      .select('*, category:categories(*), author:users(id, name, email, role, bio)') as any)
      .eq('status', 'published')
      .order('published_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .limit(limit);

    if (recentError) throw recentError;

    return res.json({
      date_abidjan: dayMonth,
      is_today: false,
      items: recentData || [],
    });
  } catch (error: any) {
    console.error('getEssentielArticles error:', error.message);
    return res.json({
      date_abidjan: formatAbidjanDayMonth(new Date()),
      is_today: false,
      items: [],
    });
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
      .order('published_at', { ascending: false, nullsFirst: false })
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
    const id = parseInt(req.params.id as string, 10);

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
