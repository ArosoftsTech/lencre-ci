-- Rollback Migration 002
DROP INDEX IF EXISTS public.idx_newsletter_subscribers_status;
DROP TABLE IF EXISTS public.newsletter_subscribers;
