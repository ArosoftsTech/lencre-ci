-- Rollback Migration 001
DROP FUNCTION IF EXISTS public.search_published_articles(text, integer, integer, text, bigint);
DROP FUNCTION IF EXISTS public.immutable_unaccent(text);
