import { getArticles } from '@/lib/api';
import ArticleCard from '@/components/ArticleCard/ArticleCard';
import '../page.css';

// Revalidation toutes les 60s
export const revalidate = 60;

export const metadata = {
  title: 'Étude & Emploi | L\'Encre',
  description: 'Retrouvez tous les articles sur l\'emploi, la formation et les études en Côte d\'Ivoire.',
};

/**
 * Page Étude & Emploi — L'Encre
 *
 * Affiche les articles de la catégorie "etude-et-emploi" (articles de fond),
 * avec le même template que les autres rubriques (Éco & Politique, Santé & Sport).
 */
export default async function EtudeEmploiArticlesPage() {
  const response = await getArticles({ category: 'etude-et-emploi' }).catch(() => ({ data: [] }));
  const allArticles = (response as any).data || [];

  return (
    <div className="category-page container">
      <header className="category-page__header">
        <h1 className="section-title">Étude &amp; Emploi</h1>
        <p className="category-page__description">
          Formation, carrières et opportunités professionnelles en Côte d&apos;Ivoire.
        </p>
      </header>

      <div className="home__main-grid" style={{ marginTop: '2rem' }}>
        <div className="home__main-hero">
          {allArticles.length > 0 && (
            <ArticleCard article={allArticles[0]} variant="hero" />
          )}
        </div>
        <div className="home__main-sidebar">
          {allArticles.slice(1, 4).map((article: any) => (
            <ArticleCard key={article.id} article={article} variant="default" />
          ))}
        </div>
      </div>

      <div className="home__main-row" style={{ marginTop: '2rem' }}>
        {allArticles.slice(4).map((article: any) => (
          <ArticleCard key={article.id} article={article} variant="default" />
        ))}
      </div>

      {allArticles.length === 0 && (
        <p style={{ textAlign: 'center', padding: '4rem', color: '#666' }}>
          Aucun article disponible pour le moment dans cette rubrique.
        </p>
      )}
    </div>
  );
}
