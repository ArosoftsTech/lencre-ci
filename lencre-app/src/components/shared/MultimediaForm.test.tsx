import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MultimediaForm from './MultimediaForm';

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('MultimediaForm', () => {
  const mockFetchFn = vi.fn();
  const defaultProps = {
    fetchFn: mockFetchFn,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('YouTube URL parsing', () => {
    it('extracts YouTube video ID from watch URL', () => {
      render(<MultimediaForm {...defaultProps} />);
      const urlInput = screen.getByPlaceholderText(/https:\/\/www\.youtube\.com\/watch/i);
      fireEvent.change(urlInput, { target: { value: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' } });

      const embedInput = screen.getAllByPlaceholderText(/Auto-généré/i)[0] as HTMLInputElement;
      expect(embedInput.value).toBe('https://www.youtube.com/embed/dQw4w9WgXcQ');
    });

    it('extracts YouTube video ID from youtu.be URL (11 chars)', () => {
      render(<MultimediaForm {...defaultProps} />);
      const urlInput = screen.getByPlaceholderText(/https:\/\/www\.youtube\.com\/watch/i);
      // Use exactly 11 characters for the video ID (regex matches [a-zA-Z0-9_-]{11})
      fireEvent.change(urlInput, { target: { value: 'https://youtu.be/abc123DEF45' } });

      const embedInput = screen.getAllByPlaceholderText(/Auto-généré/i)[0] as HTMLInputElement;
      expect(embedInput.value).toBe('https://www.youtube.com/embed/abc123DEF45');
    });

    it('does not generate embed for non-YouTube URL', () => {
      render(<MultimediaForm {...defaultProps} />);
      const urlInput = screen.getByPlaceholderText(/https:\/\/www\.youtube\.com\/watch/i);
      const embedInput = screen.getAllByPlaceholderText(/Auto-généré/i)[0] as HTMLInputElement;

      fireEvent.change(urlInput, { target: { value: 'https://soundcloud.com/track/123' } });
      expect(embedInput.value).toBe('');
    });
  });

  describe('Form rendering', () => {
    it('renders all form sections', () => {
      render(<MultimediaForm {...defaultProps} />);
      expect(screen.getByText('Informations du Média')).toBeInTheDocument();
      expect(screen.getByText('Détails Techniques')).toBeInTheDocument();
      expect(screen.getByText('Publication & Visibilité')).toBeInTheDocument();
    });

    it('renders type selector with video default', () => {
      render(<MultimediaForm {...defaultProps} />);
      const selects = screen.getAllByRole('combobox');
      // First combobox should be the type selector with value 'video'
      expect(selects[0]).toHaveValue('video');
    });

    it('renders with initialData for edit mode', () => {
      const initialData = {
        id: 1,
        title: 'Test Video',
        description: 'A test video',
        type: 'podcast',
        external_url: 'https://example.com/audio.mp3',
        embed_url: '',
        thumbnail: 'https://example.com/thumb.jpg',
        duration: '12:30',
        is_featured: true,
        status: 'published',
      };

      render(<MultimediaForm {...defaultProps} initialData={initialData} isEdit />);
      expect(screen.getByDisplayValue('Test Video')).toBeInTheDocument();
      expect(screen.getByDisplayValue('A test video')).toBeInTheDocument();
      expect(screen.getByDisplayValue('https://example.com/audio.mp3')).toBeInTheDocument();
      expect(screen.getByDisplayValue('12:30')).toBeInTheDocument();
    });

    it('hides status field when showStatusField is false', () => {
      render(<MultimediaForm {...defaultProps} showStatusField={false} />);
      expect(screen.queryByText('Statut')).not.toBeInTheDocument();
    });

    it('shows status field by default', () => {
      render(<MultimediaForm {...defaultProps} />);
      expect(screen.getByText('Statut')).toBeInTheDocument();
    });

    it('renders featured checkbox', () => {
      render(<MultimediaForm {...defaultProps} />);
      expect(screen.getByText(/Mettre ce média à la une/)).toBeInTheDocument();
    });
  });

  describe('Form submission', () => {
    it('calls fetchFn with POST method on create', async () => {
      const user = userEvent.setup();
      mockFetchFn.mockResolvedValueOnce({ ok: true, json: async () => ({}) });

      render(<MultimediaForm {...defaultProps} />);

      const titleInput = screen.getByPlaceholderText(/Interview/i);
      await user.type(titleInput, 'New Video');

      const urlInput = screen.getByPlaceholderText(/https:\/\/www\.youtube\.com\/watch/i);
      await user.type(urlInput, 'https://youtube.com/watch?v=abc123DEF45');

      const submitBtn = screen.getByRole('button', { name: /Enregistrer le média/i });
      await user.click(submitBtn);

      await waitFor(() => {
        expect(mockFetchFn).toHaveBeenCalledWith(
          '/multimedia',
          expect.objectContaining({ method: 'POST' })
        );
      });
    });

    it('calls fetchFn with PUT method on edit', async () => {
      const user = userEvent.setup();
      mockFetchFn.mockResolvedValueOnce({ ok: true, json: async () => ({}) });

      const initialData = {
        id: 1,
        title: 'Old Title',
        external_url: 'https://example.com/video',
        embed_url: '',
        is_featured: false,
        status: 'draft',
      };
      render(<MultimediaForm {...defaultProps} initialData={initialData} isEdit />);

      const submitBtn = screen.getByRole('button', { name: /Mettre à jour/i });
      await user.click(submitBtn);

      await waitFor(() => {
        expect(mockFetchFn).toHaveBeenCalledWith(
          '/multimedia/1',
          expect.objectContaining({ method: 'PUT' })
        );
      });
    });

    it('shows error alert on failed submission', async () => {
      const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => {});
      const user = userEvent.setup();
      mockFetchFn.mockResolvedValueOnce({
        ok: false,
        json: async () => ({ message: 'Erreur serveur' }),
      });

      render(<MultimediaForm {...defaultProps} />);

      const titleInput = screen.getByPlaceholderText(/Interview/i);
      await user.type(titleInput, 'Test');

      const urlInput = screen.getByPlaceholderText(/https:\/\/www\.youtube\.com\/watch/i);
      await user.type(urlInput, 'https://youtube.com/watch?v=x');

      await user.click(screen.getByRole('button', { name: /Enregistrer le média/i }));

      await waitFor(() => {
        expect(alertMock).toHaveBeenCalledWith('Erreur serveur');
      });

      alertMock.mockRestore();
    });
  });
});
