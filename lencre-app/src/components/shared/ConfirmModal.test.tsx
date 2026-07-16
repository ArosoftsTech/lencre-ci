import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ConfirmModal from './ConfirmModal';

describe('ConfirmModal', () => {
  const defaultProps = {
    isOpen: true,
    title: 'Supprimer',
    message: 'Êtes-vous sûr de vouloir supprimer ?',
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
  };

  it('renders nothing when closed', () => {
    const { container } = render(<ConfirmModal {...defaultProps} isOpen={false} />);
    expect(container.innerHTML).toBe('');
  });

  it('renders title and message when open', () => {
    render(<ConfirmModal {...defaultProps} />);
    expect(screen.getByText('Supprimer')).toBeInTheDocument();
    expect(screen.getByText('Êtes-vous sûr de vouloir supprimer ?')).toBeInTheDocument();
  });

  it('calls onConfirm when clicking confirm button', () => {
    const onConfirm = vi.fn();
    render(<ConfirmModal {...defaultProps} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole('button', { name: 'Confirmer' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('calls onCancel when clicking cancel button', () => {
    const onCancel = vi.fn();
    render(<ConfirmModal {...defaultProps} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('disables buttons during loading', () => {
    render(<ConfirmModal {...defaultProps} isLoading />);
    expect(screen.getByText('Suppression...')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Suppression...' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Annuler' })).toBeDisabled();
  });

  it('uses custom labels', () => {
    render(
      <ConfirmModal
        {...defaultProps}
        confirmLabel="Oui"
        cancelLabel="Non"
      />
    );
    expect(screen.getByText('Oui')).toBeInTheDocument();
    expect(screen.getByText('Non')).toBeInTheDocument();
  });

  it('shows warning icon', () => {
    render(<ConfirmModal {...defaultProps} />);
    expect(screen.getByText('⚠️')).toBeInTheDocument();
  });
});
