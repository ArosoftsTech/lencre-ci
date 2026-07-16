import Link from 'next/link';
import ArticleCard from '@/components/ArticleCard/ArticleCard';
import { getArticles } from '@/lib/api';
import '../../[category]/page.css';

// Revalidation toutes les 60s
export const revalidate = 60;

export const metadata = {
  title: 'Mon Griot - Toute l\'actualité | L\'Encre',
  description: 'Retrouvez toute l\'actualité et les derniers articles publiés sur L\'Encre.',
};

/**
 * Page Mon Griot — L'Encre
 * 
 * Cette page sert de fil d'actualité global, affichant tous les articles récents
 * indépendamment de leur catégorie. Supporte la pagination via le paramètre `page`.
 */
export default async function MonGriotPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | undefined };
}) {
  const currentPage = parseInt(searchParams.page || '1', 10) || 1;

  let articles: any[] = [];
  let lastPage = 1;

  try {
    const response = await getArticles({ page: currentPage });
    articles = response.data || [];
    lastPage = response.last_page || 1;
  } catch (error) {
    console.error("Erreur lors de la récupération des articles:", error);
  }

  const buildPageUrl = (page: number) => {
    const params = new URLSearchParams();
    params.set('page', page.toString());
    return `/mon-griot?${params.toString()}`;
  };

  return (
      <div className="category-page container">
        <header className="category-page__header">
            <h1 className="section-title">Mon Griot</h1>
            <p className="category-page__description">
              Toute l'actualité en temps réel
            </p>
        </header>

        {articles.length > 0 ? (
          <div className="category-page__grid">
            {articles.map((article: any) => (
              <ArticleCard key={article.id} article={article} variant="default" />
            ))}
          </div>
        ) : (
          <div className="category-page__empty">
            <p>Aucun article publié pour le moment.</p>
            <Link href="/" className="btn btn--primary" style={{ marginTop: '20px', display: 'inline-block' }}>
              Retour à l'accueil
            </Link>
          </div>
        )}

        {/* Pagination */}
        {lastPage > 1 && (
          <nav className="category-page__pagination" aria-label="Pagination des articles" style={{ marginTop: '3rem' }}>
            {currentPage > 1 && (
              <Link href={buildPageUrl(currentPage - 1)} className="category-page__btn">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
                Précédent
              </Link>
            )}
            <div className="category-page__pages">
              {Array.from({ length: lastPage }, (_, i) => i + 1)
                .filter(p => p === 1 || p === lastPage || Math.abs(p - currentPage) <= 2)
                .map((p, idx, arr) => {
                  const showEllipsis = idx > 0 && p - arr[idx - 1] > 1;
                  return (
                    <span key={p}>
                      {showEllipsis && <span className="category-page__ellipsis">…</span>}
                      <Link
                        href={buildPageUrl(p)}
                        className={`category-page__page ${p === currentPage ? 'category-page__page--active' : ''}`}
                      >
                        {p}
                      </Link>
                    </span>
                  );
                })}
            </div>
            {currentPage < lastPage && (
              <Link href={buildPageUrl(currentPage + 1)} className="category-page__btn">
                Suivant
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </Link>
            )}
          </nav>
        )}
      </div>
  );
}
