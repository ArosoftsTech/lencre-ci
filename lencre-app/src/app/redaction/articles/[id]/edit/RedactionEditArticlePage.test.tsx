import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import RedactionEditArticlePage from './page';

// Mock useParams
vi.mock('next/navigation', () => ({
  useParams: () => ({ id: '42' }),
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

describe('RedactionEditArticlePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('affiche le titre de la page', async () => {
    // ArticleForm tries to load article in useEffect, mock it to avoid crash
    mockRedactionFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ id: 42, title: 'Test', content: '', status: 'draft', category_id: 1, slug: 'test' }),
    });
    render(<RedactionEditArticlePage />);
    await waitFor(() => {
      expect(screen.getByText("Brouillon d'article")).toBeInTheDocument();
    });
  });

  it('affiche le message de chargement', () => {
    // Keep promise pending so loading stays active
    mockRedactionFetch.mockReturnValueOnce(new Promise(() => {}));
    render(<RedactionEditArticlePage />);
    expect(screen.getByText("Chargement des données de l'article...")).toBeInTheDocument();
  });

  it('affiche les boutons de sauvegarde pour le mode rédaction', async () => {
    mockRedactionFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 42,
        title: 'Article test',
        content: '<p>Contenu</p>',
        status: 'draft',
        category_id: 1,
        slug: 'article-test',
      }),
    });

    render(<RedactionEditArticlePage />);

    await waitFor(() => {
      expect(screen.getByText('💾 Enregistrer le brouillon')).toBeInTheDocument();
    });
    expect(screen.getByText('🚀 Soumettre à validation')).toBeInTheDocument();
  });

  it('pré-remplit le champ titre avec la valeur chargée', async () => {
    mockRedactionFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 42,
        title: 'Article test',
        content: '<p>Contenu</p>',
        status: 'draft',
        category_id: 1,
        slug: 'article-test',
      }),
    });

    render(<RedactionEditArticlePage />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Article test')).toBeInTheDocument();
    });
  });
});
