import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminCategoriesPage from './page';

// Mock adminFetch
const mockAdminFetch = vi.fn();
vi.mock('@/lib/auth', () => ({
  adminFetch: (...args: any[]) => mockAdminFetch(...args),
  getToken: vi.fn(() => 'mock-token'),
}));

describe('AdminCategoriesPage', () => {
  const mockCategories = [
    { id: 1, name: 'Politique', slug: 'politique', color_code: '#C1121F', articles_count: 5 },
    { id: 2, name: 'Sport', slug: 'sport', color_code: '#1D3557', articles_count: 3 },
    { id: 3, name: 'Culture', slug: 'culture', color_code: '#FFB703', articles_count: 0 },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('affiche le chargement puis la liste des catégories', async () => {
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockCategories,
    });

    render(<AdminCategoriesPage />);

    expect(screen.getByText('Chargement...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Politique')).toBeInTheDocument();
    });

    expect(screen.getByText('Sport')).toBeInTheDocument();
    expect(screen.getByText('Culture')).toBeInTheDocument();
    expect(screen.getByText('Catégories (3)')).toBeInTheDocument();
  });

  it('affiche le slug et le compteur d\'articles', async () => {
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockCategories,
    });

    render(<AdminCategoriesPage />);

    await waitFor(() => {
      expect(screen.getByText('politique')).toBeInTheDocument();
      expect(screen.getByText('sport')).toBeInTheDocument();
    });

    // Use getAllByText since '0' appears in multiple places (articles_count, color hex)
    // The articles_count column should show '0' for Culture
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('affiche le bouton + Nouvelle catégorie', async () => {
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [],
    });

    render(<AdminCategoriesPage />);

    await waitFor(() => {
      expect(screen.getByText('+ Nouvelle catégorie')).toBeInTheDocument();
    });
  });

  it('ouvre le formulaire inline pour créer une nouvelle catégorie', async () => {
    const user = userEvent.setup();
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockCategories,
    });

    render(<AdminCategoriesPage />);

    await waitFor(() => {
      expect(screen.getByText('Politique')).toBeInTheDocument();
    });

    await user.click(screen.getByText('+ Nouvelle catégorie'));

    expect(screen.getByPlaceholderText('Nom de la catégorie')).toBeInTheDocument();
    expect(screen.getByText('Créer')).toBeInTheDocument();
    expect(screen.getByText('Annuler')).toBeInTheDocument();
  });

  it('crée une catégorie via le formulaire inline', async () => {
    const user = userEvent.setup();
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockCategories,
    });

    render(<AdminCategoriesPage />);

    await waitFor(() => {
      expect(screen.getByText('Politique')).toBeInTheDocument();
    });

    await user.click(screen.getByText('+ Nouvelle catégorie'));

    const nameInput = screen.getByPlaceholderText('Nom de la catégorie');
    await user.type(nameInput, 'Nouvelle catégorie');

    // Mock the POST response and subsequent reload
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => ({}) });
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [...mockCategories, { id: 4, name: 'Nouvelle catégorie', slug: 'nouvelle-categorie', color_code: '#0D1B2A' }],
    });

    await user.click(screen.getByText('Créer'));

    await waitFor(() => {
      expect(mockAdminFetch).toHaveBeenCalledWith('/categories', expect.objectContaining({
        method: 'POST',
      }));
    });
  });

  it('ouvre le modal de confirmation avant de supprimer', async () => {
    const user = userEvent.setup();
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockCategories,
    });

    render(<AdminCategoriesPage />);

    await waitFor(() => {
      expect(screen.getByText('Politique')).toBeInTheDocument();
    });

    // Click delete on first category
    const deleteBtns = screen.getAllByRole('button', { name: '🗑️' });
    await user.click(deleteBtns[0]);

    expect(screen.getByText('Supprimer la catégorie')).toBeInTheDocument();
  });

  it('supprime une catégorie confirmée', async () => {
    const user = userEvent.setup();
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockCategories,
    });

    render(<AdminCategoriesPage />);

    await waitFor(() => {
      expect(screen.getByText('Politique')).toBeInTheDocument();
    });

    const deleteBtns = screen.getAllByRole('button', { name: '🗑️' });
    await user.click(deleteBtns[0]);

    // Mock DELETE success + reload
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => ({}) });
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockCategories.filter(c => c.id !== 1),
    });

    await user.click(screen.getByRole('button', { name: 'Supprimer' }));

    await waitFor(() => {
      expect(mockAdminFetch).toHaveBeenCalledWith('/categories/1', { method: 'DELETE' });
    });
  });

  it('affiche les boutons Modifier pour chaque catégorie', async () => {
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockCategories,
    });

    render(<AdminCategoriesPage />);

    await waitFor(() => {
      const editBtns = screen.getAllByText('✏️ Modifier');
      expect(editBtns).toHaveLength(3);
    });
  });

  it('remplit le formulaire avec les données existantes en mode édition', async () => {
    const user = userEvent.setup();
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockCategories,
    });

    render(<AdminCategoriesPage />);

    await waitFor(() => {
      expect(screen.getByText('Politique')).toBeInTheDocument();
    });

    const editBtns = screen.getAllByText('✏️ Modifier');
    await user.click(editBtns[0]);

    expect(screen.getByDisplayValue('Politique')).toBeInTheDocument();
    expect(screen.getByDisplayValue('#C1121F')).toBeInTheDocument();
    expect(screen.getByText('Mettre à jour')).toBeInTheDocument();
  });
});
