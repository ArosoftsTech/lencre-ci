-- Migration 001: Accent-insensitive and case-insensitive search RPC for published articles
-- Prerequisite: create a backup of the Supabase database before applying.

CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE OR REPLACE FUNCTION public.immutable_unaccent(text)
RETURNS text
LANGUAGE sql
IMMUTABLE PARALLEL SAFE STRICT
AS $$
  SELECT public.unaccent($1);
$$;

CREATE OR REPLACE FUNCTION public.search_published_articles(
  p_query text,
  p_limit integer DEFAULT 12,
  p_offset integer DEFAULT 0,
  p_category_slug text DEFAULT NULL,
  p_author_id bigint DEFAULT NULL
)
RETURNS TABLE (
  id bigint,
  relevance double precision,
  total_count bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean text;
  v_terms text[];
BEGIN
  v_clean := trim(regexp_replace(public.immutable_unaccent(lower(coalesce(p_query, ''))), '\s+', ' ', 'g'));

  IF length(v_clean) < 2 THEN
    RETURN;
  END IF;

  v_terms := string_to_array(v_clean, ' ');

  RETURN QUERY
  WITH base AS (
    SELECT
      a.id,
      a.published_at,
      a.created_at,
      public.immutable_unaccent(lower(coalesce(a.title, ''))) AS norm_title,
      public.immutable_unaccent(lower(coalesce(a.excerpt, ''))) AS norm_excerpt,
      public.immutable_unaccent(lower(regexp_replace(coalesce(a.content, ''), '<[^>]+>', ' ', 'g'))) AS norm_content
    FROM public.articles a
    LEFT JOIN public.categories c ON c.id = a.category_id
    WHERE a.status = 'published'
      AND (p_category_slug IS NULL OR c.slug = p_category_slug)
      AND (p_author_id IS NULL OR a.author_id = p_author_id)
  ),
  matched AS (
    SELECT
      b.id,
      b.published_at,
      b.created_at,
      (
        (CASE WHEN b.norm_title LIKE '%' || v_clean || '%' THEN 25.0 ELSE 0.0 END) +
        (CASE WHEN b.norm_excerpt LIKE '%' || v_clean || '%' THEN 10.0 ELSE 0.0 END) +
        (
          SELECT coalesce(sum(
            (CASE WHEN b.norm_title LIKE '%' || t || '%' THEN 10.0 ELSE 0.0 END) +
            (CASE WHEN b.norm_excerpt LIKE '%' || t || '%' THEN 4.0 ELSE 0.0 END) +
            (CASE WHEN b.norm_content LIKE '%' || t || '%' THEN 1.5 ELSE 0.0 END)
          ), 0.0)
          FROM unnest(v_terms) AS t
          WHERE length(t) > 0
        )
      )::double precision AS score
    FROM base b
    WHERE NOT EXISTS (
      SELECT 1
      FROM unnest(v_terms) AS t
      WHERE length(t) > 0
        AND (b.norm_title || ' ' || b.norm_excerpt || ' ' || b.norm_content) NOT LIKE '%' || t || '%'
    )
  ),
  counted AS (
    SELECT m.id, m.score, m.published_at, m.created_at, count(*) OVER () AS cnt
    FROM matched m
    WHERE m.score > 0
  )
  SELECT
    c.id,
    c.score AS relevance,
    c.cnt AS total_count
  FROM counted c
  ORDER BY c.score DESC, coalesce(c.published_at, c.created_at) DESC
  LIMIT greatest(1, least(coalesce(p_limit, 12), 100))
  OFFSET greatest(0, coalesce(p_offset, 0));
END;
$$;
