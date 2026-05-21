import { Request, Response } from 'express';
import { supabase } from '../../supabase';

// GET /api/v1/company-profiles — tableau directement
export const getCompanyProfiles = async (req: Request, res: Response) => {
  try {
    let query = supabase
      .from('company_profiles')
      .select('*')
      .order('sort_order', { ascending: true });

    if (req.query.featured_only === '1' || req.query.featured_only === 'true') {
      query = query.eq('is_featured', true);
    }
    if (req.query.search) {
      query = query.ilike('name', `%${req.query.search}%`);
    }

    const { data: companies, error } = await query;
    if (error) throw error;

    // Ajouter active_offers_count pour chaque entreprise
    const { data: offers } = await supabase
      .from('job_offers')
      .select('company_name, status')
      .eq('status', 'published');

    const offerCounts: Record<string, number> = {};
    if (offers) {
      for (const offer of offers) {
        offerCounts[offer.company_name] = (offerCounts[offer.company_name] || 0) + 1;
      }
    }

    const result = (companies || []).map((company: any) => ({
      ...company,
      active_offers_count: offerCounts[company.name] || 0,
    }));

    res.json(result);
  } catch (error: any) {
    console.error('getCompanyProfiles error:', error.message);
    res.json([]);
  }
};

// GET /api/v1/company-profiles/:slug — { company, offers }
export const getCompanyProfileBySlug = async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    const { data: company, error } = await supabase
      .from('company_profiles')
      .select('*')
      .eq('slug', slug)
      .single();

    if (error || !company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    // Récupérer les offres actives de cette entreprise
    const { data: offers } = await supabase
      .from('job_offers')
      .select('*')
      .eq('company_name', company.name)
      .eq('status', 'published')
      .order('published_at', { ascending: false });

    res.json({
      company,
      offers: offers || [],
    });
  } catch (error: any) {
    console.error('getCompanyProfileBySlug error:', error.message);
    res.status(500).json({ message: error.message });
  }
};
