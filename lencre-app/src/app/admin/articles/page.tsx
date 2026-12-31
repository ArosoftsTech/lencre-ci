'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { adminFetch } from '@/lib/auth';
import ConfirmModal from '@/components/shared/ConfirmModal';
import { triggerNotificationsRefresh } from '@/hooks/useNotifications';

interface Article {
  id: number;
  title: string;
  slug: string;
  status?: string;
  published_at: string | null;
  updated_at?: string | null;
  category: { id?: number; name: string; slug?: string };
  author: { id?: number; name: string };
  created_at: string;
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

function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function AdminArticlesPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filtres & recherche
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [authorFilter, setAuthorFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Listes pour les selects
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [authors, setAuthors] = useState<AuthorOption[]>([]);

  // Modal suppression (existant)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [articleToDelete, setArticleToDelete] = useState<{ id: number; title: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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

  const loadArticles = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        status: 'published',
        page: String(currentPage),
        per_page: String(PER_PAGE),
        sort_by: 'published_at',
        sort_dir: 'desc',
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
  }, [currentPage, searchQuery, categoryFilter, authorFilter, dateFrom, dateTo]);

  useEffect(() => {
    loadArticles();
  }, [loadArticles]);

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

  const openDeleteModal = (id: number, title: string) => {
    setArticleToDelete({ id, title });
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!articleToDelete) return;

    setIsDeleting(true);
    try {
      const res = await adminFetch(`/articles/${articleToDelete.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || err.message || 'Une erreur est survenue lors de la suppression.');
      } else {
        setArticles((prev) => prev.filter((a) => a.id !== articleToDelete.id));
        setTotal((prev) => Math.max(0, prev - 1));
        triggerNotificationsRefresh();
      }
      setDeleteModalOpen(false);
      setArticleToDelete(null);
    } catch (err) {
      console.error(err);
      alert('Une erreur est survenue lors de la suppression.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div>
      <div className="cms-header">
        <h1>Articles publiés ({total})</h1>
        <Link href="/admin/articles/new" className="cms-btn cms-btn--primary">
          + Nouvel article
        </Link>
      </div>

      {/* Barre de recherche & filtres */}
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
              aria-label="Date de début"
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
              aria-label="Date de fin"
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
          <p>Chargement...</p>
        </div>
      ) : (
        <>
          <div className="cms-table-wrapper">
            <table className="cms-table">
              <thead>
                <tr>
                  <th>Titre</th>
                  <th>Rubrique</th>
                  <th>Auteur</th>
                  <th>Statut</th>
                  <th>Date de publication</th>
                  <th>Dernière modification</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {articles.map((article) => (
                  <tr key={article.id}>
                    <td style={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {article.title}
                    </td>
                    <td>{article.category?.name || '—'}</td>
                    <td>{article.author?.name || '—'}</td>
                    <td>
                      <span className={`cms-badge ${article.published_at || article.status === 'published' ? 'cms-badge--published' : 'cms-badge--draft'}`}>
                        {article.published_at || article.status === 'published' ? 'Publié' : 'Brouillon'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.85rem', color: '#475569', whiteSpace: 'nowrap' }}>
                      {formatDateTime(article.published_at || article.created_at)}
                    </td>
                    <td style={{ fontSize: '0.85rem', color: '#64748b', whiteSpace: 'nowrap' }}>
                      {formatDateTime(article.updated_at || article.created_at)}
                    </td>
                    <td>
                      <div className="cms-table__actions">
                        <Link href={`/admin/articles/${article.id}/edit`} className="cms-btn cms-btn--secondary cms-btn--sm">
                          ✏️ Modifier
                        </Link>
                        <button onClick={() => openDeleteModal(article.id, article.title)} className="cms-btn cms-btn--danger cms-btn--sm">
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {articles.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>
                      Aucun article publié ne correspond à vos critères.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {lastPage > 1 && (
            <nav className="cms-pagination" aria-label="Pagination des articles publiés">
              <button
                type="button"
                className="cms-btn cms-btn--secondary cms-btn--sm"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                ← Précédent
              </button>
              <span className="cms-pagination__info">
                Page {currentPage} sur {lastPage} ({total} articles)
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

      <ConfirmModal
        isOpen={deleteModalOpen}
        title="Supprimer l'article"
        message={`Êtes-vous sûr de vouloir supprimer l'article "${articleToDelete?.title}" ? Cette action est irréversible.`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteModalOpen(false)}
        confirmLabel="Supprimer"
        isLoading={isDeleting}
      />
    </div>
  );
}
