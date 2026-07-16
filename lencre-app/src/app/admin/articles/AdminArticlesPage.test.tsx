import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminArticlesPage from './page';

// Mock adminFetch
const mockAdminFetch = vi.fn();

vi.mock('@/lib/auth', () => ({
  adminFetch: (...args: any[]) => mockAdminFetch(...args),
  getToken: vi.fn(() => 'mock-token'),
}));

describe('AdminArticlesPage', () => {
  const mockArticles = {
    data: [
      {
        id: 1,
        title: 'Premier article',
        slug: 'premier-article',
        published_at: '2026-01-15T10:00:00Z',
        created_at: '2026-01-10T08:00:00Z',
        category: { name: 'Politique' },
        author: { name: 'Jean Dupont' },
      },
      {
        id: 2,
        title: 'Deuxième article',
        slug: 'deuxieme-article',
        published_at: null,
        created_at: '2026-01-12T14:00:00Z',
        category: { name: 'Sport' },
        author: { name: 'Marie Koffi' },
      },
    ],
    current_page: 1,
    last_page: 1,
    per_page: 50,
    total: 2,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('affiche le chargement puis la liste des articles', async () => {
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockArticles,
    });

    render(<AdminArticlesPage />);

    // Loading state
    expect(screen.getByText('Chargement...')).toBeInTheDocument();

    // Wait for data to load
    await waitFor(() => {
      expect(screen.getByText('Premier article')).toBeInTheDocument();
    });

    expect(screen.getByText('Deuxième article')).toBeInTheDocument();
    expect(screen.getByText('Politique')).toBeInTheDocument();
    expect(screen.getByText('Sport')).toBeInTheDocument();
    expect(screen.getByText('Jean Dupont')).toBeInTheDocument();
    expect(screen.getByText('Marie Koffi')).toBeInTheDocument();
  });

  it('affiche le compteur d\'articles', async () => {
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockArticles,
    });

    render(<AdminArticlesPage />);

    await waitFor(() => {
      expect(screen.getByText('Articles (2)')).toBeInTheDocument();
    });
  });

  it('affiche le badge Publié pour les articles publiés', async () => {
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockArticles,
    });

    render(<AdminArticlesPage />);

    await waitFor(() => {
      const publishedBadges = screen.getAllByText('Publié');
      expect(publishedBadges).toHaveLength(1);
    });
  });

  it('affiche le badge Brouillon pour les articles non publiés', async () => {
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockArticles,
    });

    render(<AdminArticlesPage />);

    await waitFor(() => {
      const draftBadges = screen.getAllByText('Brouillon');
      expect(draftBadges).toHaveLength(1);
    });
  });

  it('affiche le lien + Nouvel article', async () => {
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: [] }),
    });

    render(<AdminArticlesPage />);

    await waitFor(() => {
      const newLink = screen.getByText('+ Nouvel article');
      expect(newLink.closest('a')).toHaveAttribute('href', '/admin/articles/new');
    });
  });

  it('ouvre le modal de confirmation avant de supprimer', async () => {
    const user = userEvent.setup();
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockArticles,
    });

    render(<AdminArticlesPage />);

    await waitFor(() => {
      expect(screen.getByText('Premier article')).toBeInTheDocument();
    });

    // Click delete button on first article
    const deleteBtns = screen.getAllByRole('button', { name: '🗑️' });
    await user.click(deleteBtns[0]);

    expect(screen.getByText("Supprimer l'article")).toBeInTheDocument();
    expect(screen.getByText(/Êtes-vous sûr de vouloir supprimer/)).toBeInTheDocument();
  });

  it('confirme la suppression et met à jour la liste', async () => {
    const user = userEvent.setup();
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockArticles,
    });

    render(<AdminArticlesPage />);

    await waitFor(() => {
      expect(screen.getByText('Premier article')).toBeInTheDocument();
    });

    // Click delete
    const deleteBtns = screen.getAllByRole('button', { name: '🗑️' });
    await user.click(deleteBtns[0]);

    // Mock the DELETE response
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => ({}) });

    // Confirm deletion
    const confirmBtn = screen.getByRole('button', { name: 'Supprimer' });
    await user.click(confirmBtn);

    await waitFor(() => {
      expect(mockAdminFetch).toHaveBeenCalledWith('/articles/1', { method: 'DELETE' });
    });
  });

  it('gère les erreurs de chargement', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockAdminFetch.mockRejectedValueOnce(new Error('Network error'));

    render(<AdminArticlesPage />);

    await waitFor(() => {
      expect(screen.queryByText('Chargement...')).not.toBeInTheDocument();
    });

    expect(screen.getByText('Articles (0)')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });

  it('affiche les boutons Modifier pour chaque article', async () => {
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockArticles,
    });

    render(<AdminArticlesPage />);

    await waitFor(() => {
      const editLinks = screen.getAllByText('✏️ Modifier');
      expect(editLinks).toHaveLength(2);
      expect(editLinks[0].closest('a')).toHaveAttribute('href', '/admin/articles/1/edit');
      expect(editLinks[1].closest('a')).toHaveAttribute('href', '/admin/articles/2/edit');
    });
  });
});
