-- Migration 003: Indexes for published and pending article queries
-- Prerequisite: create a backup of the Supabase database before applying.

CREATE INDEX IF NOT EXISTS idx_articles_status_published_at
  ON public.articles (status, published_at DESC NULLS LAST, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_articles_status_created_at_asc
  ON public.articles (status, created_at ASC);
