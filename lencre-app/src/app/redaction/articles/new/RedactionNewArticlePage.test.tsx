import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import RedactionNewArticlePage from './page';

const mockRedactionFetch = vi.fn();

vi.mock('@/lib/redactionAuth', () => ({
  redactionFetch: (...args: any[]) => mockRedactionFetch(...args),
  getRedactionToken: vi.fn(() => 'mock-redaction-token'),
}));

describe('RedactionNewArticlePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('affiche le titre de la page', () => {
    render(<RedactionNewArticlePage />);
    expect(screen.getByText('Rédiger un nouvel article')).toBeInTheDocument();
  });

  it('affiche le bouton Enregistrer le brouillon', () => {
    render(<RedactionNewArticlePage />);
    expect(screen.getByText('💾 Enregistrer le brouillon')).toBeInTheDocument();
  });

  it('affiche le bouton Soumettre à validation', () => {
    render(<RedactionNewArticlePage />);
    expect(screen.getByText('🚀 Soumettre à validation')).toBeInTheDocument();
  });

  it('affiche le champ titre', () => {
    render(<RedactionNewArticlePage />);
    const titleInput = screen.getByPlaceholderText("Titre de l'article");
    expect(titleInput).toBeInTheDocument();
    expect(titleInput).toHaveAttribute('required');
  });

  it('affiche le champ catégorie', () => {
    render(<RedactionNewArticlePage />);
    expect(screen.getByText('Sélectionner...')).toBeInTheDocument();
  });

  it('affiche la section SEO avec le bouton IA', () => {
    render(<RedactionNewArticlePage />);
    expect(screen.getByText('Référencement (SEO)')).toBeInTheDocument();
    expect(screen.getByText("🤖 Optimiser avec l'IA")).toBeInTheDocument();
  });

  it('affiche le bouton retour', () => {
    render(<RedactionNewArticlePage />);
    expect(screen.getByText('Retour')).toBeInTheDocument();
  });
});
