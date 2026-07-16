import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import RedactionNewMultimediaPage from './page';

const mockRedactionFetch = vi.fn();

vi.mock('@/lib/redactionAuth', () => ({
  redactionFetch: (...args: any[]) => mockRedactionFetch(...args),
  getRedactionToken: vi.fn(() => 'mock-redaction-token'),
}));

describe('RedactionNewMultimediaPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('affiche le titre de la page', () => {
    render(<RedactionNewMultimediaPage />);
    expect(screen.getByText('Ajouter un Média')).toBeInTheDocument();
  });

  it('affiche le champ titre du formulaire', () => {
    render(<RedactionNewMultimediaPage />);
    const titleInput = screen.getByPlaceholderText("ex: Interview exclusive du Ministre");
    expect(titleInput).toBeInTheDocument();
    expect(titleInput).toHaveAttribute('required');
  });

  it('affiche le champ URL externe', () => {
    render(<RedactionNewMultimediaPage />);
    const urlInput = screen.getByPlaceholderText('https://www.youtube.com/watch?v=...');
    expect(urlInput).toBeInTheDocument();
    expect(urlInput).toHaveAttribute('required');
  });

  it('affiche le bouton Enregistrer le média', () => {
    render(<RedactionNewMultimediaPage />);
    expect(screen.getByText('Enregistrer le média')).toBeInTheDocument();
  });

  it('affiche le selecteur de type vidéo/podcast', () => {
    render(<RedactionNewMultimediaPage />);
    expect(screen.getByText('🎬 Vidéo')).toBeInTheDocument();
    expect(screen.getByText('🎧 Podcast')).toBeInTheDocument();
  });

  it("n'affiche pas le champ statut (showStatusField=false)", () => {
    render(<RedactionNewMultimediaPage />);
    // Statut options should not appear
    expect(screen.queryByText('Brouillon (Invisible)')).not.toBeInTheDocument();
    expect(screen.queryByText('Publié (En ligne)')).not.toBeInTheDocument();
  });

  it('affiche le bouton Annuler', () => {
    render(<RedactionNewMultimediaPage />);
    expect(screen.getByText('Annuler')).toBeInTheDocument();
  });
});
