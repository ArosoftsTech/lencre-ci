import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminValidationPage from './page';

const mockAdminFetch = vi.fn();

vi.mock('@/lib/auth', () => ({
  adminFetch: (...args: any[]) => mockAdminFetch(...args),
  getToken: vi.fn(() => 'mock-token'),
}));

describe('AdminValidationPage', () => {
  const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString();

  const mockPending = {
    data: [
      {
        id: 42,
        title: 'Ancien article soumis',
        slug: 'ancien-article-soumis',
        status: 'review_pending',
        created_at: tenDaysAgo,
        category: { id: 1, name: 'Société', slug: 'societe' },
        author: { id: 5, name: 'Awa Touré' },
      },
    ],
    current_page: 1,
    last_page: 1,
    per_page: 20,
    total: 1,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => [{ id: 1, name: 'Société', slug: 'societe' }],
      })
    );

    mockAdminFetch.mockImplementation(async (endpoint: string) => {
      if (endpoint.startsWith('/users')) {
        return { ok: true, json: async () => ({ data: [{ id: 5, name: 'Awa Touré' }] }) };
      }
      if (endpoint.startsWith('/articles/admin')) {
        return { ok: true, json: async () => mockPending };
      }
      return { ok: true, json: async () => ({}) };
    });
  });

  it('affiche les articles en attente triés du plus ancien au plus récent avec ancienneté', async () => {
    render(<AdminValidationPage />);

    await waitFor(() => {
      expect(screen.getByText('Ancien article soumis')).toBeInTheDocument();
    });

    expect(mockAdminFetch).toHaveBeenCalledWith(
      '/articles/admin?status=review_pending&page=1&per_page=20&sort_by=created_at&sort_dir=asc'
    );
    expect(screen.getByText('En attente de validation (1)')).toBeInTheDocument();
    expect(screen.getByText(/en attente depuis 10 jours/i)).toBeInTheDocument();
    expect(screen.getByText('👁️ Voir/Modifier').closest('a')).toHaveAttribute('href', '/admin/articles/42/edit');
  });

  it('valide un article en un clic après confirmation', async () => {
    const user = userEvent.setup();
    render(<AdminValidationPage />);

    await waitFor(() => {
      expect(screen.getByText('Ancien article soumis')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: '✓ Valider' }));
    expect(screen.getByText("Valider et publier l'article")).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Valider' }));

    await waitFor(() => {
      expect(mockAdminFetch).toHaveBeenCalledWith('/articles/42/validate', {
        method: 'POST',
        body: JSON.stringify({ motif: undefined }),
      });
    });
  });
});
