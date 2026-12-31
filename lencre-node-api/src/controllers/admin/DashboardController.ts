import { Request, Response } from 'express';
import { supabase } from '../../supabase';

export const getAdminStats = async (req: Request, res: Response) => {
  try {
    console.log('Fetching admin stats...');
    // We execute these in parallel for better performance
    const results = await Promise.all([
      supabase.from('articles').select('*', { count: 'exact', head: true }),
      supabase.from('articles').select('*', { count: 'exact', head: true }).eq('status', 'published'),
      supabase.from('articles').select('*', { count: 'exact', head: true }).eq('status', 'review_pending'),
      supabase.from('categories').select('*', { count: 'exact', head: true }),
      supabase.from('users').select('*', { count: 'exact', head: true }),
      supabase.from('job_offers').select('*', { count: 'exact', head: true }),
      supabase.from('job_offers').select('*', { count: 'exact', head: true }).eq('status', 'published'),
      supabase.from('company_profiles').select('*', { count: 'exact', head: true }),
      supabase.from('multimedia').select('*', { count: 'exact', head: true }),
      supabase.from('multimedia').select('*', { count: 'exact', head: true }).eq('status', 'published'),
      supabase.from('multimedia').select('*', { count: 'exact', head: true }).eq('status', 'review_pending'),
      supabase.from('articles').select('*, category:categories(*), author:users(name)').order('created_at', { ascending: false }).limit(5),
      supabase.from('job_offers').select('*, author:users(name)').order('created_at', { ascending: false }).limit(5)
    ]);

    // Check for errors in any of the results
    const errors = results.filter(r => r.error);
    if (errors.length > 0) {
      console.error('Error fetching dashboard stats:', errors.map(e => e.error?.message).join(', '));
      // Even if some queries fail, we try to return what we have
    }

    const [
      { count: articlesCount },
      { count: publishedArticlesCount },
      { count: pendingArticlesCount },
      { count: categoriesCount },
      { count: usersCount },
      { count: jobOffersCount },
      { count: activeJobOffersCount },
      { count: companiesCount },
      { count: multimediaCount },
      { count: publishedMultimediaCount },
      { count: pendingMultimediaCount },
      { data: recentArticles },
      { data: recentJobOffers }
    ] = results;

    console.log('Admin stats fetched successfully');

    res.json({
      articles_count: articlesCount,
      published_articles_count: publishedArticlesCount || 0,
      pending_articles_count: pendingArticlesCount || 0,
      categories_count: categoriesCount,
      users_count: usersCount,
      job_offers_count: jobOffersCount,
      active_job_offers_count: activeJobOffersCount,
      companies_count: companiesCount,
      multimedia_count: multimediaCount,
      published_multimedia_count: publishedMultimediaCount,
      pending_multimedia_count: pendingMultimediaCount || 0,
      recent_articles: recentArticles || [],
      recent_job_offers: recentJobOffers || [],
    });
  } catch (error: any) {
    console.error('getAdminStats crash:', error.message);
    res.status(500).json({ error: error.message });
  }
};
