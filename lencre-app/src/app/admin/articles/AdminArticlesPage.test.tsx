import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminArticlesPage from './page';

const mockAdminFetch = vi.fn();

vi.mock('@/lib/auth', () => ({
  adminFetch: (...args: any[]) => mockAdminFetch(...args),
  getToken: vi.fn(() => 'mock-token'),
}));

describe('AdminArticlesPage', () => {
  const mockPublishedArticles = {
    data: [
      {
        id: 1,
        title: 'Premier article publié',
        slug: 'premier-article',
        status: 'published',
        published_at: '2026-12-30T10:00:00Z',
        updated_at: '2026-12-31T08:15:00Z',
        created_at: '2026-12-29T08:00:00Z',
        category: { id: 1, name: 'Politique', slug: 'politique' },
        author: { id: 10, name: 'Jean Dupont' },
      },
      {
        id: 2,
        title: 'Deuxième article publié',
        slug: 'deuxieme-article',
        status: 'published',
        published_at: '2026-12-28T14:00:00Z',
        updated_at: '2026-12-28T16:30:00Z',
        created_at: '2026-12-27T14:00:00Z',
        category: { id: 2, name: 'Sport', slug: 'sport' },
        author: { id: 11, name: 'Marie Koffi' },
      },
    ],
    current_page: 1,
    last_page: 2,
    per_page: 20,
    total: 25,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => [
          { id: 1, name: 'Politique', slug: 'politique' },
          { id: 2, name: 'Sport', slug: 'sport' },
        ],
      })
    );
  });

  function setupDefaultMocks(articlesPayload = mockPublishedArticles) {
    mockAdminFetch.mockImplementation(async (endpoint: string) => {
      if (endpoint.startsWith('/users')) {
        return {
          ok: true,
          json: async () => ({
            data: [
              { id: 10, name: 'Jean Dupont' },
              { id: 11, name: 'Marie Koffi' },
            ],
          }),
        };
      }
      if (endpoint.startsWith('/articles/admin')) {
        return {
          ok: true,
          json: async () => articlesPayload,
        };
      }
      return { ok: true, json: async () => ({}) };
    });
  }

  it('charge les articles publiés paginés (20 par page, triés par publication décroissante)', async () => {
    setupDefaultMocks();

    render(<AdminArticlesPage />);

    await waitFor(() => {
      expect(screen.getByText('Premier article publié')).toBeInTheDocument();
    });

    expect(mockAdminFetch).toHaveBeenCalledWith(
      '/articles/admin?status=published&page=1&per_page=20&sort_by=published_at&sort_dir=desc'
    );
    expect(screen.getByText('Articles publiés (25)')).toBeInTheDocument();
    expect(screen.getByText('Deuxième article publié')).toBeInTheDocument();
    expect(screen.getByText('Date de publication')).toBeInTheDocument();
    expect(screen.getByText('Dernière modification')).toBeInTheDocument();
  });

  it('affiche les badges Publié et les liens Modifier', async () => {
    setupDefaultMocks();
    render(<AdminArticlesPage />);

    await waitFor(() => {
      const publishedBadges = screen.getAllByText('Publié');
      expect(publishedBadges).toHaveLength(2);
    });

    const editLinks = screen.getAllByText('✏️ Modifier');
    expect(editLinks[0].closest('a')).toHaveAttribute('href', '/admin/articles/1/edit');
    expect(editLinks[1].closest('a')).toHaveAttribute('href', '/admin/articles/2/edit');
  });

  it('permet de rechercher par titre ou auteur et paginer côté serveur', async () => {
    const user = userEvent.setup();
    setupDefaultMocks();
    render(<AdminArticlesPage />);

    await waitFor(() => {
      expect(screen.getByText('Premier article publié')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText('Rechercher par titre ou auteur...');
    await user.type(searchInput, 'Starlink');
    await user.click(screen.getByRole('button', { name: 'Rechercher' }));

    await waitFor(() => {
      expect(mockAdminFetch).toHaveBeenCalledWith(
        '/articles/admin?status=published&page=1&per_page=20&sort_by=published_at&sort_dir=desc&search=Starlink'
      );
    });

    const nextBtn = screen.getByRole('button', { name: 'Suivant →' });
    await user.click(nextBtn);

    await waitFor(() => {
      expect(mockAdminFetch).toHaveBeenCalledWith(
        '/articles/admin?status=published&page=2&per_page=20&sort_by=published_at&sort_dir=desc&search=Starlink'
      );
    });
  });

  it('ouvre le modal de confirmation avant de supprimer et confirme', async () => {
    const user = userEvent.setup();
    setupDefaultMocks();
    render(<AdminArticlesPage />);

    await waitFor(() => {
      expect(screen.getByText('Premier article publié')).toBeInTheDocument();
    });

    const deleteBtns = screen.getAllByRole('button', { name: '🗑️' });
    await user.click(deleteBtns[0]);

    expect(screen.getByText("Supprimer l'article")).toBeInTheDocument();

    const confirmBtn = screen.getByRole('button', { name: 'Supprimer' });
    await user.click(confirmBtn);

    await waitFor(() => {
      expect(mockAdminFetch).toHaveBeenCalledWith('/articles/1', { method: 'DELETE' });
    });
  });
});
