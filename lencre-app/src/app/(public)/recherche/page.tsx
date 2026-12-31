import Link from 'next/link';
import ArticleCard from '@/components/ArticleCard/ArticleCard';
import { getArticles } from '@/lib/api';
import './page.css';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: "Recherche — L'Encre",
  description: "Recherchez parmi les articles publiés sur L'Encre.",
};

/**
 * Page de Recherche — L'Encre
 */
export default async function SearchPage({
  searchParams,
}: {
  searchParams: { q?: string; page?: string };
}) {
  const rawQuery = typeof searchParams.q === 'string' ? searchParams.q : '';
  const query = rawQuery.trim();
  const currentPage = Math.max(1, parseInt(searchParams.page || '1', 10) || 1);
  const perPage = 12;

  const isTooShort = query.length > 0 && query.length < 2;
  const hasValidQuery = query.length >= 2;

  const response = hasValidQuery
    ? await getArticles({ search: query, page: currentPage, per_page: perPage })
    : { data: [], current_page: 1, last_page: 1, per_page: perPage, total: 0 };

  const results = response.data || [];
  const total = response.total || 0;
  const lastPage = response.last_page || 1;

  const buildPageUrl = (page: number) => {
    const params = new URLSearchParams();
    params.set('q', query);
    params.set('page', String(page));
    return `/recherche?${params.toString()}`;
  };

  return (
    <div className="search-page">
      <header className="search-page__header">
        <div className="container">
          <h1 className="search-page__title">Rechercher un article</h1>
          <p className="search-page__subtitle">
            Explorez nos articles publiés par mot-clé, sujet ou thème.
          </p>

          <form action="/recherche" method="GET" className="search-page__form" role="search">
            <label htmlFor="search-query-input" className="sr-only">
              Rechercher dans les articles
            </label>
            <input
              id="search-query-input"
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Ex : Starlink, santé, économie, Abidjan..."
              className="search-page__input"
              autoComplete="off"
            />
            <button type="submit" className="search-page__submit" aria-label="Lancer la recherche">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <span className="search-page__submit-text">Rechercher</span>
            </button>
          </form>
        </div>
      </header>

      <section className="search-page__results-container">
        <div className="container">
          {!query && (
            <div className="search-page__empty">
              <p>Saisissez un mot-clé (au moins 2 caractères) pour lancer une recherche.</p>
            </div>
          )}

          {isTooShort && (
            <div className="search-page__empty">
              <p>Veuillez saisir au moins 2 caractères pour lancer une recherche.</p>
            </div>
          )}

          {hasValidQuery && (
            <>
              <div className="search-page__results-header">
                <h2 className="search-page__results-title">
                  Résultats pour « {query} »
                </h2>
                <p className="search-page__count">
                  {total} résultat{total > 1 ? 's' : ''} trouvé{total > 1 ? 's' : ''}
                </p>
              </div>

              {results.length > 0 ? (
                <>
                  <div className="search-page__grid">
                    {results.map((article: any) => (
                      <ArticleCard key={article.id} article={article} variant="default" />
                    ))}
                  </div>

                  {lastPage > 1 && (
                    <nav className="search-page__pagination" aria-label="Pagination des résultats">
                      {currentPage > 1 && (
                        <Link href={buildPageUrl(currentPage - 1)} className="search-page__page-btn">
                          ← Précédent
                        </Link>
                      )}
                      <div className="search-page__pages">
                        {Array.from({ length: lastPage }, (_, i) => i + 1)
                          .filter((p) => p === 1 || p === lastPage || Math.abs(p - currentPage) <= 2)
                          .map((p, idx, arr) => {
                            const showEllipsis = idx > 0 && p - arr[idx - 1] > 1;
                            return (
                              <span key={p} className="search-page__page-group">
                                {showEllipsis && <span className="search-page__ellipsis">…</span>}
                                <Link
                                  href={buildPageUrl(p)}
                                  className={`search-page__page ${p === currentPage ? 'search-page__page--active' : ''}`}
                                  aria-current={p === currentPage ? 'page' : undefined}
                                >
                                  {p}
                                </Link>
                              </span>
                            );
                          })}
                      </div>
                      {currentPage < lastPage && (
                        <Link href={buildPageUrl(currentPage + 1)} className="search-page__page-btn">
                          Suivant →
                        </Link>
                      )}
                    </nav>
                  )}
                </>
              ) : (
                <div className="search-page__empty">
                  <p>Aucun résultat pour « {query} ».</p>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
