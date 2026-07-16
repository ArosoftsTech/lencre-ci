import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminMultimediaPage from './page';

const mockAdminFetch = vi.fn();
vi.mock('@/lib/auth', () => ({
  adminFetch: (...args: any[]) => mockAdminFetch(...args),
  getToken: vi.fn(() => 'mock-token'),
}));

describe('AdminMultimediaPage', () => {
  const mockItems = {
    data: [
      {
        id: 1, title: 'Interview exclusive', slug: 'interview', type: 'video',
        status: 'published', views_count: 150, duration: '12:30',
        author: { name: 'Jean' },
        created_at: '2026-01-15T10:00:00Z', published_at: '2026-01-16T08:00:00Z',
      },
      {
        id: 2, title: 'Podcast économie', slug: 'podcast-eco', type: 'podcast',
        status: 'review_pending', views_count: 0, duration: '45:00',
        author: { name: 'Marie' },
        created_at: '2026-01-18T10:00:00Z', published_at: null,
      },
      {
        id: 3, title: 'Vidéo test', slug: 'video-test', type: 'video',
        status: 'draft', views_count: 0, duration: null,
        author: { name: 'Pierre' },
        created_at: '2026-01-20T10:00:00Z', published_at: null,
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Mock window.confirm to return true by default
    vi.spyOn(window, 'confirm').mockImplementation(() => true);
  });

  it('affiche le chargement puis la liste des médias', async () => {
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => mockItems });

    render(<AdminMultimediaPage />);

    expect(screen.getByText('Chargement...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Interview exclusive')).toBeInTheDocument();
    });

    expect(screen.getByText('Podcast économie')).toBeInTheDocument();
    expect(screen.getByText('Vidéo test')).toBeInTheDocument();
    expect(screen.getByText('Multimédia (3)')).toBeInTheDocument();
  });

  it('affiche les badges de statut appropriés', async () => {
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => mockItems });

    render(<AdminMultimediaPage />);

    await waitFor(() => {
      expect(screen.getByText('Publié')).toBeInTheDocument();
      expect(screen.getByText('En attente')).toBeInTheDocument();
      expect(screen.getByText('Brouillon')).toBeInTheDocument();
    });
  });

  it('affiche le type de média', async () => {
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => mockItems });

    render(<AdminMultimediaPage />);

    await waitFor(() => {
      expect(screen.getAllByText('🎬 Vidéo').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('🎧 Podcast').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('affiche le bouton Valider pour les médias en attente', async () => {
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => mockItems });

    render(<AdminMultimediaPage />);

    await waitFor(() => {
      const validateBtn = screen.getByText('✓ Valider');
      expect(validateBtn).toBeInTheDocument();
    });
  });

  it('valide un média en attente', async () => {
    const user = userEvent.setup();
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => mockItems });
    // Mock for POST validate response
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ message: 'Validé' }) });
    // Mock for loadItems after validate
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => mockItems });

    render(<AdminMultimediaPage />);

    await waitFor(() => {
      expect(screen.getByText('Podcast économie')).toBeInTheDocument();
    });

    await user.click(screen.getByText('✓ Valider'));

    await waitFor(() => {
      expect(mockAdminFetch).toHaveBeenCalledWith('/multimedia/2/validate', { method: 'POST' });
    });
  });

  it('supprime un média après confirmation', async () => {
    const user = userEvent.setup();
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => mockItems });
    // Mock DELETE
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => ({}) });

    render(<AdminMultimediaPage />);

    await waitFor(() => {
      expect(screen.getByText('Interview exclusive')).toBeInTheDocument();
    });

    const deleteBtns = screen.getAllByRole('button', { name: '🗑️' });
    await user.click(deleteBtns[0]);

    expect(window.confirm).toHaveBeenCalled();
    await waitFor(() => {
      expect(mockAdminFetch).toHaveBeenCalledWith('/multimedia/1', { method: 'DELETE' });
    });
  });

  it('affiche un message quand il n\'y a aucun média', async () => {
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ data: [] }) });

    render(<AdminMultimediaPage />);

    await waitFor(() => {
      expect(screen.getByText(/Aucun média pour le moment/)).toBeInTheDocument();
    });
  });

  it('affiche le filtre par type', async () => {
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => mockItems });

    render(<AdminMultimediaPage />);

    await waitFor(() => {
      expect(screen.getByText('Multimédia (3)')).toBeInTheDocument();
    });

    expect(screen.getByRole('combobox')).toBeInTheDocument();
    expect(screen.getByText('🎬 Vidéos')).toBeInTheDocument();
    expect(screen.getByText('🎧 Podcasts')).toBeInTheDocument();
  });
});
