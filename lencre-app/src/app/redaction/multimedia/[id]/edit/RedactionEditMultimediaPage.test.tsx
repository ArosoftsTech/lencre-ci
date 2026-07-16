import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import RedactionEditMultimediaPage from './page';

// Mock useParams
vi.mock('next/navigation', () => ({
  useParams: () => ({ id: '7' }),
  useRouter: () => ({
    push: vi.fn(),
    back: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    refresh: vi.fn(),
    forward: vi.fn(),
  }),
}));

const mockRedactionFetch = vi.fn();

vi.mock('@/lib/redactionAuth', () => ({
  redactionFetch: (...args: any[]) => mockRedactionFetch(...args),
  getRedactionToken: vi.fn(() => 'mock-redaction-token'),
}));

describe('RedactionEditMultimediaPage', () => {
  const mockItem = {
    id: 7,
    title: 'Interview Ministre',
    slug: 'interview-ministre',
    type: 'video',
    external_url: 'https://www.youtube.com/watch?v=abc123def45',
    embed_url: 'https://www.youtube.com/embed/abc123def45',
    thumbnail: 'https://img.youtube.com/vi/abc123def45/hqdefault.jpg',
    description: 'Une interview exclusive du ministre',
    duration: '12:30',
    is_featured: true,
    status: 'draft',
    created_at: '2026-01-15T10:00:00Z',
    published_at: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('affiche le spinner de chargement initial', () => {
    // Keep promise pending so loading stays active
    mockRedactionFetch.mockReturnValueOnce(new Promise(() => {}));
    render(<RedactionEditMultimediaPage />);
    expect(screen.getByText('Chargement...')).toBeInTheDocument();
  });

  it("affiche 'Média introuvable' si la requête échoue", async () => {
    mockRedactionFetch.mockRejectedValueOnce(new Error('Not found'));

    render(<RedactionEditMultimediaPage />);

    await waitFor(() => {
      expect(screen.getByText('Média introuvable.')).toBeInTheDocument();
    });
  });

  it('affiche le titre de la page après chargement réussi', async () => {
    mockRedactionFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockItem,
    });

    render(<RedactionEditMultimediaPage />);

    await waitFor(() => {
      expect(screen.getByText('Modifier mon Média')).toBeInTheDocument();
    });
  });

  it("affiche 'Mettre à jour' au lieu de 'Enregistrer' en mode édition", async () => {
    mockRedactionFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockItem,
    });

    render(<RedactionEditMultimediaPage />);

    await waitFor(() => {
      expect(screen.getByText('Mettre à jour')).toBeInTheDocument();
    });
  });

  it("appelle redactionFetch avec le bon endpoint", async () => {
    mockRedactionFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockItem,
    });

    render(<RedactionEditMultimediaPage />);

    await waitFor(() => {
      expect(mockRedactionFetch).toHaveBeenCalledWith('/redaction/multimedia/7');
    });
  });

  it('pré-remplit le champ titre avec la valeur chargée', async () => {
    mockRedactionFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockItem,
    });

    render(<RedactionEditMultimediaPage />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Interview Ministre')).toBeInTheDocument();
    });
  });

  it('pré-remplit la description avec la valeur chargée', async () => {
    mockRedactionFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockItem,
    });

    render(<RedactionEditMultimediaPage />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Une interview exclusive du ministre')).toBeInTheDocument();
    });
  });

  it("n'affiche pas le champ statut (showStatusField=false pour la rédaction)", async () => {
    mockRedactionFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockItem,
    });

    render(<RedactionEditMultimediaPage />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Interview Ministre')).toBeInTheDocument();
    });

    expect(screen.queryByText('Brouillon (Invisible)')).not.toBeInTheDocument();
    expect(screen.queryByText('Publié (En ligne)')).not.toBeInTheDocument();
  });
});
