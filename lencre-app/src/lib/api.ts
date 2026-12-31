import { Article, Category, Multimedia, PaginatedResponse } from '@/types';

export interface JobOffer {
  id: number;
  title: string;
  slug: string;
  company_name: string;
  company_logo: string | null;
  description: string | null;
  sector: string | null;
  education_level: string | null;
  type: string;
  location: string;
  featured_image: string | null;
  is_featured: boolean;
  published_at: string | null;
  deadline_at: string | null;
  external_link: string | null;
  status: string;
  author_id: number;
  views_count: number;
  created_at: string;
  updated_at: string;
  type_label?: string;
  type_color?: string;
}

export interface CompanyProfile {
  id: number;
  name: string;
  slug: string;
  logo: string | null;
  description: string | null;
  website: string | null;
  sector: string | null;
  is_featured: boolean;
  sort_order: number;
  active_offers_count?: number;
}

export interface EssentielResponse {
  date_abidjan: string;
  is_today: boolean;
  items: Article[];
}

export interface NewsletterSubscribeResponse {
  subscribed?: boolean;
  already_subscribed?: boolean;
  email_sent?: boolean;
  mail_configured?: boolean;
  message?: string;
  error?: string;
}

const isServer = typeof window === 'undefined';

const API_URL = isServer
  ? (process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000/api/v1')
  : (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000/api/v1');

// ──────────────────────────────────────────────
// Configuration ISR
// ──────────────────────────────────────────────
const REVALIDATE_ARTICLES_LIST = 60;
const REVALIDATE_ARTICLE_DETAIL = 30;
const REVALIDATE_JOB_LIST = 120;
const REVALIDATE_JOB_DETAIL = 60;
const REVALIDATE_MULTIMEDIA = 300;
const REVALIDATE_CATEGORIES = 300;

export async function getArticles(params?: {
  category?: string;
  author_id?: number;
  search?: string;
  page?: number;
  per_page?: number;
}): Promise<PaginatedResponse<Article>> {
  try {
    const urlParams = new URLSearchParams();
    if (params?.category) urlParams.append('category', params.category);
    if (params?.author_id) urlParams.append('author_id', params.author_id.toString());
    if (params?.search) urlParams.append('search', params.search);
    if (params?.page) urlParams.append('page', params.page.toString());
    if (params?.per_page) urlParams.append('per_page', params.per_page.toString());

    const url = `${API_URL}/articles?${urlParams.toString()}`;
    const isSearch = Boolean(params?.search);

    const response = await fetch(
      url,
      isSearch
        ? { cache: 'no-store' }
        : { next: { revalidate: REVALIDATE_ARTICLES_LIST, tags: ['articles'] } }
    );

    if (!response.ok) {
      console.error('[API] getArticles → HTTP', response.status, response.statusText);
      return { data: [], current_page: 1, last_page: 1, per_page: params?.per_page || 15, total: 0 };
    }
    return response.json();
  } catch (error) {
    console.error('getArticles error:', error);
    return { data: [], current_page: 1, last_page: 1, per_page: params?.per_page || 15, total: 0 };
  }
}

export async function getEssentielArticles(limit = 4): Promise<EssentielResponse> {
  const fallbackDate = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Africa/Abidjan',
    day: '2-digit',
    month: '2-digit',
  }).format(new Date());

  try {
    const response = await fetch(`${API_URL}/articles/essentiel?limit=${limit}`, {
      next: { revalidate: REVALIDATE_ARTICLES_LIST, tags: ['articles', 'essentiel'] },
    });
    if (!response.ok) {
      return { date_abidjan: fallbackDate, is_today: false, items: [] };
    }
    return response.json();
  } catch (error) {
    console.error('getEssentielArticles error:', error);
    return { date_abidjan: fallbackDate, is_today: false, items: [] };
  }
}

export async function getTrendingArticles(): Promise<Article[]> {
  try {
    const response = await fetch(`${API_URL}/articles/trending`, {
      next: { revalidate: REVALIDATE_ARTICLES_LIST, tags: ['articles', 'trending'] },
    });
    if (!response.ok) return [];
    return response.json();
  } catch (error) {
    console.error('getTrendingArticles error:', error);
    return [];
  }
}

export async function getArticleBySlug(slug: string): Promise<Article | null> {
  try {
    const response = await fetch(`${API_URL}/articles/${slug}`, {
      next: { revalidate: REVALIDATE_ARTICLE_DETAIL, tags: [`article-${slug}`, 'articles'] },
    });
    if (!response.ok) return null;
    return response.json();
  } catch (error) {
    console.error('getArticleBySlug error:', error);
    return null;
  }
}

export async function getCategories(): Promise<Category[]> {
  try {
    const response = await fetch(`${API_URL}/categories`, {
      next: { revalidate: REVALIDATE_CATEGORIES, tags: ['categories'] },
    });
    if (!response.ok) return [];
    return response.json();
  } catch (error) {
    console.error('getCategories error:', error);
    return [];
  }
}

export async function subscribeToNewsletter(payload: {
  email: string;
  name?: string;
  website?: string;
}): Promise<{ ok: boolean; status: number; data: NewsletterSubscribeResponse }> {
  const response = await fetch(`${API_URL}/newsletter/subscribe`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const data: NewsletterSubscribeResponse = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, data };
}

export async function unsubscribeFromNewsletter(token: string): Promise<{ ok: boolean; message: string }> {
  const response = await fetch(`${API_URL}/newsletter/unsubscribe?token=${encodeURIComponent(token)}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });
  const data = await response.json().catch(() => ({}));
  return {
    ok: response.ok,
    message: data.message || data.error || 'Une erreur est survenue.',
  };
}

/** Job Offers APIs */
export async function getJobOffers(params?: {
  sector?: string;
  education_level?: string;
  type?: string;
  search?: string;
  date_range?: string;
  page?: number;
}): Promise<PaginatedResponse<JobOffer>> {
  try {
    const urlParams = new URLSearchParams();
    if (params?.sector) urlParams.append('sector', params.sector);
    if (params?.education_level) urlParams.append('education_level', params.education_level);
    if (params?.type) urlParams.append('type', params.type);
    if (params?.search) urlParams.append('search', params.search);
    if (params?.date_range) urlParams.append('date_range', params.date_range);
    if (params?.page) urlParams.append('page', params.page.toString());

    const response = await fetch(`${API_URL}/job-offers?${urlParams.toString()}`, {
      next: { revalidate: REVALIDATE_JOB_LIST, tags: ['job-offers'] },
    });

    if (!response.ok) return { data: [], current_page: 1, last_page: 1, per_page: 10, total: 0 };
    return response.json();
  } catch (error) {
    console.error('getJobOffers error:', error);
    return { data: [], current_page: 1, last_page: 1, per_page: 10, total: 0 };
  }
}

export async function getJobOfferStats(): Promise<{ total_active: number; by_type: Record<string, number> }> {
  const response = await fetch(`${API_URL}/job-offers/stats`, {
    next: { revalidate: REVALIDATE_JOB_LIST, tags: ['job-offers'] },
  });
  if (!response.ok) throw new Error('Failed to fetch job offer stats');
  return response.json();
}

/** Company Profiles APIs */
export async function getCompanyProfiles(featuredOnly = false): Promise<CompanyProfile[]> {
  try {
    const url = new URL(`${API_URL}/company-profiles`);
    if (featuredOnly) url.searchParams.append('featured_only', '1');

    const response = await fetch(url.toString(), {
      next: { revalidate: REVALIDATE_JOB_LIST, tags: ['company-profiles'] },
    });
    if (!response.ok) return [];
    return response.json();
  } catch (error) {
    console.error('getCompanyProfiles error:', error);
    return [];
  }
}

export async function getCompanyProfileBySlug(slug: string): Promise<{ company: CompanyProfile; offers: JobOffer[] } | null> {
  try {
    const response = await fetch(`${API_URL}/company-profiles/${slug}`, {
      next: { revalidate: REVALIDATE_JOB_DETAIL, tags: [`company-${slug}`, 'company-profiles'] },
    });
    if (!response.ok) return null;
    return response.json();
  } catch (error) {
    console.error('getCompanyProfileBySlug error:', error);
    return null;
  }
}

export async function getJobOfferBySlug(slug: string): Promise<JobOffer | null> {
  try {
    const response = await fetch(`${API_URL}/job-offers/${slug}`, {
      next: { revalidate: REVALIDATE_JOB_DETAIL, tags: [`job-${slug}`, 'job-offers'] },
    });
    if (!response.ok) return null;
    return response.json();
  } catch (error) {
    console.error('getJobOfferBySlug error:', error);
    return null;
  }
}

/** Multimedia APIs */
export async function getMultimedia(params?: {
  type?: 'video' | 'podcast';
  featured_only?: boolean;
  search?: string;
  per_page?: number;
}): Promise<PaginatedResponse<Multimedia>> {
  try {
    const urlParams = new URLSearchParams();
    if (params?.type) urlParams.append('type', params.type);
    if (params?.featured_only) urlParams.append('featured_only', '1');
    if (params?.search) urlParams.append('search', params.search);
    if (params?.per_page) urlParams.append('per_page', params.per_page.toString());

    const response = await fetch(`${API_URL}/multimedia?${urlParams.toString()}`, {
      next: { revalidate: REVALIDATE_MULTIMEDIA, tags: ['multimedia'] },
    });

    if (!response.ok) {
      return { data: [], current_page: 1, last_page: 1, per_page: 15, total: 0 };
    }
    return response.json();
  } catch (error) {
    console.error('getMultimedia error:', error);
    return { data: [], current_page: 1, last_page: 1, per_page: 15, total: 0 };
  }
}

export async function getMultimediaBySlug(slug: string): Promise<Multimedia | null> {
  try {
    const response = await fetch(`${API_URL}/multimedia/${slug}`, {
      next: { revalidate: REVALIDATE_MULTIMEDIA, tags: [`multimedia-${slug}`, 'multimedia'] },
    });
    if (!response.ok) return null;
    return response.json();
  } catch (error) {
    console.error('getMultimediaBySlug error:', error);
    return null;
  }
}
