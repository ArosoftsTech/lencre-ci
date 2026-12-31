'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { adminFetch } from '@/lib/auth';
import ActionModal from '@/components/shared/ActionModal';
import { triggerNotificationsRefresh } from '@/hooks/useNotifications';

interface Article {
  id: number;
  title: string;
  slug: string;
  category: { id?: number; name: string; slug?: string };
  author: { id?: number; name: string };
  status: string;
  created_at: string;
  updated_at?: string;
}

interface CategoryOption {
  id: number;
  name: string;
  slug: string;
}

interface AuthorOption {
  id: number;
  name: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000/api/v1';
const PER_PAGE = 20;

function formatPendingAge(createdAt: string): string {
  const createdMs = new Date(createdAt).getTime();
  if (Number.isNaN(createdMs)) return '';
  const diffMs = Math.max(0, Date.now() - createdMs);
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays >= 1) {
    return `en attente depuis ${diffDays} jour${diffDays > 1 ? 's' : ''}`;
  }
  if (diffHours >= 1) {
    return `en attente depuis ${diffHours} heure${diffHours > 1 ? 's' : ''}`;
  }
  return "soumis aujourd'hui";
}

export default function AdminValidationPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);

  // Tri par défaut : du plus ancien au plus récent (asc) pour ne rien oublier
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  // Recherche et filtres
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [authorFilter, setAuthorFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [authors, setAuthors] = useState<AuthorOption[]>([]);

  // Modal State
  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'confirm' | 'prompt' | 'textarea';
    action: 'validate' | 'reject' | 'request-revision' | null;
    article: Article | null;
  }>({
    isOpen: false,
    title: '',
    message: '',
    type: 'confirm',
    action: null,
    article: null,
  });

  useEffect(() => {
    fetch(`${API_URL}/categories`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setCategories(data);
      })
      .catch(() => {});

    adminFetch('/users?per_page=100')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.data)) setAuthors(data.data);
      })
      .catch(() => {});
  }, []);

  const loadPendingArticles = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        status: 'review_pending',
        page: String(currentPage),
        per_page: String(PER_PAGE),
        sort_by: 'created_at',
        sort_dir: sortDir,
      });
      if (searchQuery) params.set('search', searchQuery);
      if (categoryFilter) params.set('category', categoryFilter);
      if (authorFilter) params.set('author_id', authorFilter);
      if (dateFrom) params.set('date_from', dateFrom);
      if (dateTo) params.set('date_to', dateTo);

      const res = await adminFetch(`/articles/admin?${params.toString()}`);
      const data = await res.json();
      const rows = data.data || [];
      setArticles(rows);
      setTotal(typeof data.total === 'number' ? data.total : rows.length);
      setLastPage(data.last_page || 1);
    } catch (err) {
      console.error(err);
      setArticles([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [currentPage, sortDir, searchQuery, categoryFilter, authorFilter, dateFrom, dateTo]);

  useEffect(() => {
    loadPendingArticles();
  }, [loadPendingArticles]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    setSearchQuery(searchInput.trim());
  };

  const resetFilters = () => {
    setSearchInput('');
    setSearchQuery('');
    setCategoryFilter('');
    setAuthorFilter('');
    setDateFrom('');
    setDateTo('');
    setCurrentPage(1);
  };

  const openModal = (article: Article, action: 'validate' | 'reject' | 'request-revision') => {
    let title = '';
    let message = '';
    let type: 'confirm' | 'prompt' | 'textarea' = 'confirm';

    if (action === 'validate') {
      title = "Valider et publier l'article";
      message = `Êtes-vous sûr de vouloir valider et publier l'article "${article.title}" ?`;
      type = 'confirm';
    } else if (action === 'reject') {
      title = "Refuser l'article";
      message = 'Veuillez indiquer le motif du refus (ce message sera transmis au rédacteur) :';
      type = 'textarea';
    } else if (action === 'request-revision') {
      title = 'Demander des corrections';
      message = 'Veuillez indiquer les corrections attendues :';
      type = 'textarea';
    }

    setModalConfig({
      isOpen: true,
      title,
      message,
      type,
      action,
      article,
    });
  };

  const executeAction = async (motif?: string) => {
    const { article, action } = modalConfig;
    if (!article || !action) return;

    setProcessingId(article.id);
    setModalConfig((prev) => ({ ...prev, isOpen: false }));

    try {
      const res = await adminFetch(`/articles/${article.id}/${action}`, {
        method: 'POST',
        body: JSON.stringify({ motif }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || err.message || "Erreur lors de l'opération");
      } else {
        setArticles((prev) => prev.filter((a) => a.id !== article.id));
        setTotal((prev) => Math.max(0, prev - 1));
        triggerNotificationsRefresh();
      }
    } catch (err) {
      console.error(err);
      alert('Erreur réseau');
    }

    setProcessingId(null);
  };

  return (
    <div>
      <div className="cms-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        <h1 style={{ margin: 0 }}>En attente de validation ({total})</h1>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
              setCurrentPage(1);
            }}
            className="cms-btn cms-btn--secondary"
          >
            {sortDir === 'asc' ? '⬆️ Plus anciens d’abord' : '⬇️ Plus récents d’abord'}
          </button>
          <button
            type="button"
            onClick={() => {
              loadPendingArticles();
              triggerNotificationsRefresh();
            }}
            className="cms-btn cms-btn--secondary"
          >
            🔄 Actualiser
          </button>
        </div>
      </div>

      {/* Recherche & filtres */}
      <form className="cms-filters" onSubmit={handleSearchSubmit}>
        <div className="cms-filters__search">
          <input
            type="search"
            className="cms-form__input"
            placeholder="Rechercher par titre ou auteur..."
            aria-label="Rechercher par titre ou auteur"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit" className="cms-btn cms-btn--primary">
            Rechercher
          </button>
        </div>

        <div className="cms-filters__row">
          <select
            className="cms-form__select"
            aria-label="Filtrer par rubrique"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="">Toutes les rubriques</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            className="cms-form__select"
            aria-label="Filtrer par auteur"
            value={authorFilter}
            onChange={(e) => {
              setAuthorFilter(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="">Tous les auteurs</option>
            {authors.map((author) => (
              <option key={author.id} value={author.id}>
                {author.name}
              </option>
            ))}
          </select>

          <div className="cms-filters__dates">
            <input
              type="date"
              className="cms-form__input"
              aria-label="Date de soumission début"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setCurrentPage(1);
              }}
            />
            <span className="cms-filters__date-sep">→</span>
            <input
              type="date"
              className="cms-form__input"
              aria-label="Date de soumission fin"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          {(searchQuery || categoryFilter || authorFilter || dateFrom || dateTo) && (
            <button type="button" onClick={resetFilters} className="cms-btn cms-btn--secondary">
              Réinitialiser
            </button>
          )}
        </div>
      </form>

      {loading ? (
        <div className="admin-loading" style={{ minHeight: '260px' }}>
          <div className="admin-loading__spinner" />
          <p>Chargement des soumissions...</p>
        </div>
      ) : (
        <>
          <div className="cms-table-wrapper">
            <table className="cms-table">
              <thead>
                <tr>
                  <th>Article</th>
                  <th>Auteur</th>
                  <th>Rubrique</th>
                  <th>Soumis le</th>
                  <th>Ancienneté</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {articles.map((article) => {
                  const ageText = formatPendingAge(article.created_at);
                  const daysOld = Math.floor(
                    Math.max(0, Date.now() - new Date(article.created_at).getTime()) / (1000 * 60 * 60 * 24)
                  );
                  return (
                    <tr key={article.id}>
                      <td style={{ maxWidth: 300 }}>
                        <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {article.title}
                        </div>
                      </td>
                      <td>{article.author?.name || '—'}</td>
                      <td>{article.category?.name || '—'}</td>
                      <td style={{ fontSize: '0.85rem', color: '#475569', whiteSpace: 'nowrap' }}>
                        {new Date(article.created_at).toLocaleDateString('fr-FR')} à{' '}
                        {new Date(article.created_at).getHours().toString().padStart(2, '0')}h
                        {new Date(article.created_at).getMinutes().toString().padStart(2, '0')}
                      </td>
                      <td>
                        <span
                          className="cms-badge"
                          style={{
                            background: daysOld >= 7 ? '#fef2f2' : '#fff7ed',
                            color: daysOld >= 7 ? '#b91c1c' : '#c2410c',
                          }}
                        >
                          {ageText}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <Link
                            href={`/admin/articles/${article.id}/edit`}
                            className="cms-btn cms-btn--secondary cms-btn--sm"
                          >
                            👁️ Voir/Modifier
                          </Link>
                          <button
                            type="button"
                            onClick={() => openModal(article, 'validate')}
                            disabled={processingId === article.id}
                            className="cms-btn cms-btn--sm"
                            style={{ background: '#10b981', color: '#fff' }}
                          >
                            ✓ Valider
                          </button>
                          <button
                            type="button"
                            onClick={() => openModal(article, 'request-revision')}
                            disabled={processingId === article.id}
                            className="cms-btn cms-btn--sm"
                            style={{ background: '#f59e0b', color: '#fff' }}
                          >
                            ✏️ Révision
                          </button>
                          <button
                            type="button"
                            onClick={() => openModal(article, 'reject')}
                            disabled={processingId === article.id}
                            className="cms-btn cms-btn--sm"
                            style={{ background: '#ef4444', color: '#fff' }}
                          >
                            ✕ Refuser
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {articles.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: '#888' }}>
                      <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>🎉</div>
                      Aucun article en attente de validation.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {lastPage > 1 && (
            <nav className="cms-pagination" aria-label="Pagination des articles en attente">
              <button
                type="button"
                className="cms-btn cms-btn--secondary cms-btn--sm"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                ← Précédent
              </button>
              <span className="cms-pagination__info">
                Page {currentPage} sur {lastPage} ({total} articles en attente)
              </span>
              <button
                type="button"
                className="cms-btn cms-btn--secondary cms-btn--sm"
                disabled={currentPage >= lastPage}
                onClick={() => setCurrentPage((p) => Math.min(lastPage, p + 1))}
              >
                Suivant →
              </button>
            </nav>
          )}
        </>
      )}

      <ActionModal
        isOpen={modalConfig.isOpen}
        title={modalConfig.title}
        message={modalConfig.message}
        type={modalConfig.type}
        confirmLabel={modalConfig.action === 'validate' ? 'Valider' : 'Confirmer'}
        confirmColor={modalConfig.action === 'validate' ? '#10b981' : modalConfig.action === 'reject' ? '#ef4444' : '#f59e0b'}
        onConfirm={executeAction}
        onCancel={() => setModalConfig((prev) => ({ ...prev, isOpen: false }))}
        placeholder={modalConfig.action === 'reject' ? 'Motif du refus...' : 'Détails des corrections...'}
      />
    </div>
  );
}
