import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminUsersPage from './page';

const mockAdminFetch = vi.fn();
vi.mock('@/lib/auth', () => ({
  adminFetch: (...args: any[]) => mockAdminFetch(...args),
  getToken: vi.fn(() => 'mock-token'),
}));

describe('AdminUsersPage', () => {
  const mockUsers = {
    data: [
      { id: 1, name: 'Jean Dupont', email: 'jean@mail.com', role: 'journaliste', status: 'active', storage_quota_mb: 200, storage_used_mb: 45, created_at: '2026-01-01' },
      { id: 2, name: 'Marie Koffi', email: 'marie@mail.com', role: 'admin', status: 'active', storage_quota_mb: 500, storage_used_mb: 120, created_at: '2026-01-05' },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, 'confirm').mockImplementation(() => true);
  });

  it('affiche le chargement puis la liste des utilisateurs', async () => {
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => mockUsers });

    render(<AdminUsersPage />);

    expect(screen.getByText('Chargement...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Jean Dupont')).toBeInTheDocument();
    });

    expect(screen.getByText('Marie Koffi')).toBeInTheDocument();
    expect(screen.getByText('jean@mail.com')).toBeInTheDocument();
    expect(screen.getByText('marie@mail.com')).toBeInTheDocument();
    expect(screen.getByText('Équipe & Rédacteurs (2)')).toBeInTheDocument();
  });

  it('affiche les rôles formatés', async () => {
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => mockUsers });

    render(<AdminUsersPage />);

    await waitFor(() => {
      // The page uses replace('_', ' ') and text-transform: uppercase in CSS
      // Testing Library gets the actual text content, not computed styles
      const roleElements = screen.getAllByText(/journaliste|admin/i);
      expect(roleElements.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('affiche le bouton + Ajouter un membre', async () => {
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ data: [] }) });

    render(<AdminUsersPage />);

    await waitFor(() => {
      expect(screen.getByText('+ Ajouter un membre')).toBeInTheDocument();
    });
  });

  it('ouvre le modal de création d\'utilisateur', async () => {
    const user = userEvent.setup();
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ data: [] }) });

    render(<AdminUsersPage />);

    await waitFor(() => {
      expect(screen.getByText('Équipe & Rédacteurs (0)')).toBeInTheDocument();
    });

    await user.click(screen.getByText('+ Ajouter un membre'));

    expect(screen.getByText('Créer un compte')).toBeInTheDocument();
    expect(screen.getByText('Enregistrer')).toBeInTheDocument();
  });

  it('crée un utilisateur via le modal', async () => {
    const user = userEvent.setup();
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ data: [] }) });
    // Mock POST + reload
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => ({}) });
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => mockUsers });

    render(<AdminUsersPage />);

    await waitFor(() => {
      expect(screen.getByText('Équipe & Rédacteurs (0)')).toBeInTheDocument();
    });

    await user.click(screen.getByText('+ Ajouter un membre'));

    // Get input fields from the modal form
    // Name and email are textboxes; password input has empty placeholder in create mode
    const textboxInputs = screen.getAllByRole('textbox');
    const passwordInput = screen.getByText(/Mot de passe/i).closest('.cms-form__group')?.querySelector('input') as HTMLElement;
    const nameInput = textboxInputs[0];
    const emailInput = textboxInputs[1];

    await user.type(nameInput, 'Nouvel Utilisateur');
    await user.type(emailInput, 'new@mail.com');
    await user.type(passwordInput, 'password123');

    await user.click(screen.getByText('Enregistrer'));

    await waitFor(() => {
      expect(mockAdminFetch).toHaveBeenCalledWith('/users', expect.objectContaining({
        method: 'POST',
      }));
    });
  });

  it('supprime un utilisateur après confirmation', async () => {
    const user = userEvent.setup();
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => mockUsers });
    // Mock DELETE success
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => ({}) });

    render(<AdminUsersPage />);

    // Wait for data to load via the counter
    await waitFor(() => {
      expect(screen.getByText(/Équipe & Rédacteurs/)).toBeInTheDocument();
    });

    // Find delete buttons
    const trashBtns = screen.getAllByRole('button').filter(b => b.textContent === '🗑️');
    await user.click(trashBtns[0]);

    expect(window.confirm).toHaveBeenCalled();
    await waitFor(() => {
      expect(mockAdminFetch).toHaveBeenCalledWith('/users/1', { method: 'DELETE' });
    });
  });

  it('affiche le quota de stockage avec barre de progression', async () => {
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => mockUsers });

    render(<AdminUsersPage />);

    await waitFor(() => {
      expect(screen.getByText('45 / 200 MB')).toBeInTheDocument();
      expect(screen.getByText('120 / 500 MB')).toBeInTheDocument();
    });
  });

  it('ouvre le modal d\'édition avec les données préremplies', async () => {
    const user = userEvent.setup();
    mockAdminFetch.mockResolvedValueOnce({ ok: true, json: async () => mockUsers });

    render(<AdminUsersPage />);

    await waitFor(() => {
      expect(screen.getByText('Jean Dupont')).toBeInTheDocument();
    });

    const editBtns = screen.getAllByRole('button', { name: '✏️' });
    await user.click(editBtns[0]);

    expect(screen.getByDisplayValue('Jean Dupont')).toBeInTheDocument();
    expect(screen.getByDisplayValue('jean@mail.com')).toBeInTheDocument();
    expect(screen.getByText('Modifier un compte')).toBeInTheDocument();
  });
});
