import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminMediaPage from './page';

const mockAdminFetch = vi.fn();
vi.mock('@/lib/auth', () => ({
  adminFetch: (...args: any[]) => mockAdminFetch(...args),
  getToken: vi.fn(() => 'mock-token'),
}));

describe('AdminMediaPage', () => {
  const mockFiles = [
    { filename: 'photo1.jpg', url: 'https://example.com/photo1.jpg', size: 204800 },
    { filename: 'photo2.png', url: 'https://example.com/photo2.png', size: 1048576 },
    { filename: 'document.pdf', url: 'https://example.com/doc.pdf', size: 51200 },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Helper to create a clipboard mock via vi.stubGlobal
  const mockClipboard = () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', {
      ...navigator,
      clipboard: { writeText },
    });
    return writeText;
  };

  it('affiche le chargement puis la liste des fichiers', async () => {
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => mockFiles });

    render(<AdminMediaPage />);

    expect(screen.getByText('Chargement...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('photo1.jpg')).toBeInTheDocument();
    });

    expect(screen.getByText('photo2.png')).toBeInTheDocument();
    expect(screen.getByText('document.pdf')).toBeInTheDocument();
    expect(screen.getByText('Médiathèque (3 fichiers)')).toBeInTheDocument();
  });

  it('affiche la taille formatée des fichiers', async () => {
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => mockFiles });

    render(<AdminMediaPage />);

    await waitFor(() => {
      expect(screen.getByText('200.0 KB')).toBeInTheDocument();
      expect(screen.getByText('1.0 MB')).toBeInTheDocument();
      expect(screen.getByText('50.0 KB')).toBeInTheDocument();
    });
  });

  it('affiche le bouton d\'import', async () => {
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => [] });

    render(<AdminMediaPage />);

    await waitFor(() => {
      expect(screen.getByText('📁 Importer des images')).toBeInTheDocument();
    });
  });

  it('affiche un message quand la médiathèque est vide', async () => {
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => [] });

    render(<AdminMediaPage />);

    await waitFor(() => {
      expect(screen.getByText(/Aucun fichier dans la médiathèque/)).toBeInTheDocument();
    });
  });

  it('copie l\'URL du fichier (vérifie que le bouton est présent)', async () => {
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => mockFiles });

    render(<AdminMediaPage />);

    await waitFor(() => {
      const copyBtns = screen.getAllByRole('button');
      const clipboardBtns = copyBtns.filter(b => b.textContent === '📋');
      expect(clipboardBtns.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('ouvre le modal de confirmation avant la suppression', async () => {
    const user = userEvent.setup();
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => mockFiles });

    render(<AdminMediaPage />);

    await waitFor(() => {
      expect(screen.getByText('photo1.jpg')).toBeInTheDocument();
    });

    const deleteBtns = screen.getAllByRole('button', { name: '🗑️' });
    await user.click(deleteBtns[0]);

    expect(screen.getByText('Supprimer le média')).toBeInTheDocument();
  });

  it('supprime un fichier après confirmation', async () => {
    const user = userEvent.setup();
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => mockFiles });
    // Mock DELETE
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => ({}) });

    render(<AdminMediaPage />);

    await waitFor(() => {
      expect(screen.getByText('photo1.jpg')).toBeInTheDocument();
    });

    const deleteBtns = screen.getAllByRole('button', { name: '🗑️' });
    await user.click(deleteBtns[0]);

    await user.click(screen.getByRole('button', { name: 'Supprimer' }));

    await waitFor(() => {
      expect(mockAdminFetch).toHaveBeenCalledWith('/media/photo1.jpg', { method: 'DELETE' });
    });
  });

  it('affiche les images avec leur URL', async () => {
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => mockFiles });

    render(<AdminMediaPage />);

    await waitFor(() => {
      const images = screen.getAllByRole('img');
      expect(images.length).toBeGreaterThanOrEqual(3);
      expect(images[0]).toHaveAttribute('src', 'https://example.com/photo1.jpg');
    });
  });
});
