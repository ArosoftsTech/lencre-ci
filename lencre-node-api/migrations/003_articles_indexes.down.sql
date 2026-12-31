-- Rollback Migration 003
DROP INDEX IF EXISTS public.idx_articles_status_published_at;
DROP INDEX IF EXISTS public.idx_articles_status_created_at_asc;
