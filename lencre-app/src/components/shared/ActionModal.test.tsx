import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ActionModal from './ActionModal';

describe('ActionModal', () => {
  const defaultProps = {
    isOpen: true,
    title: 'Confirmer',
    message: 'Voulez-vous continuer ?',
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
  };

  it('renders nothing when closed', () => {
    const { container } = render(<ActionModal {...defaultProps} isOpen={false} />);
    expect(container.innerHTML).toBe('');
  });

  it('renders title and message when open', () => {
    render(<ActionModal {...defaultProps} />);
    expect(screen.getByRole('heading', { name: 'Confirmer' })).toBeInTheDocument();
    expect(screen.getByText('Voulez-vous continuer ?')).toBeInTheDocument();
  });

  it('shows confirm and cancel buttons by default', () => {
    render(<ActionModal {...defaultProps} />);
    expect(screen.getByRole('button', { name: 'Confirmer' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Annuler' })).toBeInTheDocument();
  });

  it('calls onCancel when clicking the overlay', () => {
    const onCancel = vi.fn();
    render(<ActionModal {...defaultProps} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('calls onConfirm with no value for confirm type', () => {
    const onConfirm = vi.fn();
    render(<ActionModal {...defaultProps} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole('button', { name: 'Confirmer' }));
    expect(onConfirm).toHaveBeenCalledWith(undefined);
  });

  it('calls onCancel when clicking the overlay backdrop', () => {
    const onCancel = vi.fn();
    const { container } = render(<ActionModal {...defaultProps} onCancel={onCancel} />);
    fireEvent.click(container.firstElementChild!);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('shows input field for input type', () => {
    render(<ActionModal {...defaultProps} type="input" placeholder="Entrez un texte" />);
    expect(screen.getByPlaceholderText('Entrez un texte')).toBeInTheDocument();
  });

  it('shows textarea for textarea type', () => {
    render(<ActionModal {...defaultProps} type="textarea" placeholder="Décrivez..." />);
    const textarea = screen.getByPlaceholderText('Décrivez...');
    expect(textarea.tagName).toBe('TEXTAREA');
  });

  it('passes input value on confirm for input type', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(
      <ActionModal
        {...defaultProps}
        type="input"
        onConfirm={onConfirm}
        placeholder="Entrez un texte"
      />
    );

    const input = screen.getByPlaceholderText('Entrez un texte');
    await user.type(input, 'Ma réponse');
    await user.click(screen.getByRole('button', { name: 'Confirmer' }));
    expect(onConfirm).toHaveBeenCalledWith('Ma réponse');
  });

  it('disables confirm button when input is empty for input type', () => {
    render(<ActionModal {...defaultProps} type="input" defaultValue="" />);
    expect(screen.getByRole('button', { name: 'Confirmer' })).toBeDisabled();
  });

  it('enables confirm button when input has value for input type', () => {
    render(<ActionModal {...defaultProps} type="input" defaultValue="Valeur" />);
    expect(screen.getByRole('button', { name: 'Confirmer' })).not.toBeDisabled();
  });

  it('shows loading state', () => {
    render(<ActionModal {...defaultProps} isLoading />);
    expect(screen.getByRole('button', { name: 'Traitement...' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Traitement...' })).toBeDisabled();
  });

  it('uses custom labels', () => {
    render(
      <ActionModal
        {...defaultProps}
        confirmLabel="Oui, supprimer"
        cancelLabel="Non, garder"
      />
    );
    expect(screen.getByRole('button', { name: 'Oui, supprimer' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Non, garder' })).toBeInTheDocument();
  });

  it('uses custom confirm color', () => {
    render(<ActionModal {...defaultProps} confirmColor="#00FF00" />);
    const confirmBtn = screen.getByRole('button', { name: 'Confirmer' });
    expect(confirmBtn).toHaveStyle({ backgroundColor: '#00FF00' });
  });
});
