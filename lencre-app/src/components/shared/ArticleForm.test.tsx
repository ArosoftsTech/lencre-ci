import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ArticleForm from './ArticleForm';

beforeAll(() => {
  if (typeof Range !== 'undefined' && !Range.prototype.getClientRects) {
    Range.prototype.getClientRects = () =>
      ({ length: 0, item: () => null, [Symbol.iterator]: function* () {} }) as unknown as DOMRectList;
    Range.prototype.getBoundingClientRect = () =>
      ({ top: 0, left: 0, bottom: 0, right: 0, width: 0, height: 0, x: 0, y: 0, toJSON: () => {} }) as DOMRect;
  }
  if (typeof Element !== 'undefined' && !Element.prototype.getClientRects) {
    Element.prototype.getClientRects = () =>
      ({ length: 0, item: () => null, [Symbol.iterator]: function* () {} }) as unknown as DOMRectList;
  }
  if (typeof document !== 'undefined' && !document.elementFromPoint) {
    document.elementFromPoint = () => null;
  }
});

// Shared router mock so tests can assert on push calls
const mockRouterPush = vi.fn();
const mockRouterBack = vi.fn();

// Mock next/navigation
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockRouterPush,
    back: mockRouterBack,
    replace: vi.fn(),
    prefetch: vi.fn(),
    refresh: vi.fn(),
    forward: vi.fn(),
  }),
}));

// Mock adminFetch (used as default fetchFn)
const mockAdminFetch = vi.fn();
vi.mock('@/lib/auth', () => ({
  adminFetch: (...args: any[]) => mockAdminFetch(...args),
  getToken: vi.fn(() => 'mock-token'),
}));

const mockCategories = [
  { id: 1, name: 'Politique' },
  { id: 2, name: 'Économie' },
  { id: 3, name: 'Sport' },
  { id: 4, name: 'Culture' },
];

function stubCategoriesFetch() {
  vi.stubGlobal('fetch', () =>
    Promise.resolve({
      ok: true,
      status: 200,
      json: async () => mockCategories,
    } as Response)
  );
}

function stubEmptyFetch() {
  vi.stubGlobal('fetch', () =>
    Promise.resolve({
      ok: true,
      status: 200,
      json: async () => [],
    } as Response)
  );
}

// Rich HTML content with >50 chars of text so the AI features can operate
const longContent = `
  <p>Le développement de l'intelligence artificielle transforme profondément le secteur des médias en Afrique. Les rédactions adoptent de nouveaux outils pour améliorer leur productivité et la qualité de leurs contenus. Cette révolution technologique soulève également des questions éthiques importantes concernant la désinformation et la vérification des faits.</p>
  <p>Dans ce contexte, il est essentiel de former les journalistes aux nouveaux outils numériques et de mettre en place des garde-fous pour garantir une utilisation responsable de ces technologies émergentes. Les médias africains ont l'opportunité de sauter des étapes et d'adopter directement les solutions les plus avancées.</p>
`;

describe('ArticleForm — Chargement des catégories', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('affiche l\'option vide "Sélectionner..." par défaut', async () => {
    stubCategoriesFetch();

    render(<ArticleForm />);

    await waitFor(() => {
      expect(screen.getByText('Sélectionner...')).toBeInTheDocument();
    });
  });

  it('affiche la liste des catégories chargées depuis l\'API', async () => {
    stubCategoriesFetch();

    render(<ArticleForm />);

    await waitFor(() => {
      expect(screen.getByText('Politique')).toBeInTheDocument();
      expect(screen.getByText('Économie')).toBeInTheDocument();
      expect(screen.getByText('Sport')).toBeInTheDocument();
      expect(screen.getByText('Culture')).toBeInTheDocument();
    });
  });

  it('affiche le selecteur de catégorie avec le label approprié', async () => {
    stubCategoriesFetch();

    render(<ArticleForm />);

    await waitFor(() => {
      const select = screen.getByRole('combobox');
      expect(select).toBeInTheDocument();
      expect(select).toHaveAttribute('required');
    });
  });

  it('permet de sélectionner une catégorie', async () => {
    const user = userEvent.setup();
    stubCategoriesFetch();

    render(<ArticleForm />);

    await waitFor(() => {
      expect(screen.getByText('Politique')).toBeInTheDocument();
    });

    const select = screen.getByRole('combobox');
    await user.selectOptions(select, '1');

    expect((screen.getByRole('option', { name: 'Politique' }) as HTMLOptionElement).selected).toBe(true);
  });

  it('gère l\'absence de catégories (tableau vide)', async () => {
    stubEmptyFetch();

    render(<ArticleForm />);

    await waitFor(() => {
      expect(screen.getByText('Sélectionner...')).toBeInTheDocument();
    });

    expect(screen.queryByText('Politique')).not.toBeInTheDocument();
    expect(screen.queryByText('Économie')).not.toBeInTheDocument();
  });
});

describe('ArticleForm — Gestion des erreurs de chargement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('ne bloque pas le rendu si le chargement des catégories échoue', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new Error('Network error')));

    render(<ArticleForm />);

    await waitFor(() => {
      expect(screen.getByText('Sélectionner...')).toBeInTheDocument();
    });

    expect(screen.getByPlaceholderText("Titre de l'article")).toBeInTheDocument();
  });
});

describe('ArticleForm — Catégories en mode rédaction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('affiche les catégories en mode redaction', async () => {
    stubCategoriesFetch();

    render(<ArticleForm mode="redaction" fetchFn={mockAdminFetch} />);

    await waitFor(() => {
      expect(screen.getByText('Politique')).toBeInTheDocument();
      expect(screen.getByText('Sport')).toBeInTheDocument();
    });
  });
});

describe('ArticleForm — Chargement d\'un article existant avec catégorie', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('pré-sélectionne la catégorie de l\'article chargé', async () => {
    stubCategoriesFetch();

    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 42,
        title: 'Article test',
        slug: 'article-test',
        category_id: 3, // Sport
        content: '<p>Contenu</p>',
        status: 'draft',
      }),
    });

    render(<ArticleForm articleId={42} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Article test')).toBeInTheDocument();
    });

    const sportOption = screen.getByRole('option', { name: 'Sport' }) as HTMLOptionElement;
    expect(sportOption.selected).toBe(true);

    const politiqueOption = screen.getByRole('option', { name: 'Politique' }) as HTMLOptionElement;
    expect(politiqueOption.selected).toBe(false);
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// AI FEATURES TESTS
// ──────────────────────────────────────────────────────────────────────────────

describe('ArticleForm — Fonctionnalités IA (mode Rédaction)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    stubCategoriesFetch();
  });

  describe('Génération de résumé (handleAiGenerateSummary)', () => {
    it('affiche le bouton Générer avec l\'IA dans la section Extrait', async () => {
      render(<ArticleForm mode="redaction" fetchFn={mockAdminFetch} />);

      await waitFor(() => {
        expect(screen.getByText('🤖 Générer avec l\'IA')).toBeInTheDocument();
      });
    });

    it('appelle le endpoint /ai/generate-summary avec le contenu et met à jour l\'extrait', async () => {
      const user = userEvent.setup();

      // Load an article with enough content so editor.getText() returns >50 chars
      mockAdminFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 20,
          title: 'Article IA',
          slug: 'article-ia',
          content: longContent,
          category_id: 1,
          status: 'draft',
        }),
      });

      // Mock the AI summary response
      mockAdminFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ summary: 'Résumé généré par intelligence artificielle.' }),
      });

      render(
        <ArticleForm articleId={20} mode="redaction" fetchFn={mockAdminFetch} />
      );

      // Wait for article to load
      await waitFor(() => {
        expect(screen.getByDisplayValue('Article IA')).toBeInTheDocument();
      });

      // Click the AI summary button
      const aiBtn = screen.getByText('🤖 Générer avec l\'IA');
      await user.click(aiBtn);

      // Verify the API call
      await waitFor(() => {
        expect(mockAdminFetch).toHaveBeenCalledWith('/ai/generate-summary', {
          method: 'POST',
          body: expect.stringContaining('content'),
        });
      });

      // Verify the excerpt was updated
      await waitFor(() => {
        expect(
          screen.getByDisplayValue('Résumé généré par intelligence artificielle.')
        ).toBeInTheDocument();
      });
    });

    it('affiche une alerte si le contenu est trop court (< 50 caractères)', async () => {
      const user = userEvent.setup();
      const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

      // Load article with short content
      mockAdminFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 21,
          title: 'Article court',
          slug: 'article-court',
          content: '<p>Court</p>',
          category_id: 1,
          status: 'draft',
        }),
      });

      render(
        <ArticleForm articleId={21} mode="redaction" fetchFn={mockAdminFetch} />
      );

      await waitFor(() => {
        expect(screen.getByDisplayValue('Article court')).toBeInTheDocument();
      });

      const aiBtn = screen.getByText('🤖 Générer avec l\'IA');
      await user.click(aiBtn);

      await waitFor(() => {
        expect(alertSpy).toHaveBeenCalledWith(
          expect.stringContaining('quelques paragraphes')
        );
      });

      alertSpy.mockRestore();
    });

    it('passe en état de chargement pendant la génération', async () => {
      const user = userEvent.setup();

      mockAdminFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 22,
          title: 'Article loading',
          slug: 'article-loading',
          content: longContent,
          category_id: 1,
          status: 'draft',
        }),
      });

      // Leave pending to keep loading state
      mockAdminFetch.mockReturnValueOnce(new Promise(() => {}));

      render(
        <ArticleForm articleId={22} mode="redaction" fetchFn={mockAdminFetch} />
      );

      await waitFor(() => {
        expect(screen.getByDisplayValue('Article loading')).toBeInTheDocument();
      });

      const aiBtn = screen.getByText('🤖 Générer avec l\'IA');
      await user.click(aiBtn);

      // Check for loading text - use getAllByText to handle potential ambiguity
      await waitFor(() => {
        const loadingEls = screen.getAllByText('⚡ Génération...');
        expect(loadingEls.length).toBeGreaterThanOrEqual(1);
        loadingEls.forEach(el => expect(el).toBeDisabled());
      });
    });

    it('gère l\'échec de l\'appel API IA sans bloquer le formulaire', async () => {
      const user = userEvent.setup();
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      mockAdminFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 23,
          title: 'Article résilient',
          slug: 'article-resilient',
          content: longContent,
          category_id: 1,
          status: 'draft',
        }),
      });

      // AI API rejects
      mockAdminFetch.mockRejectedValueOnce(new Error('IA service unavailable'));

      render(
        <ArticleForm articleId={23} mode="redaction" fetchFn={mockAdminFetch} />
      );

      await waitFor(() => {
        expect(screen.getByDisplayValue('Article résilient')).toBeInTheDocument();
      });

      // Excerpt should be empty initially
      const textarea = screen.getByPlaceholderText("Résumé court de l'article...");
      expect(textarea).toHaveValue('');

      const aiBtn = screen.getByText('🤖 Générer avec l\'IA');
      await user.click(aiBtn);

      // Wait for the error to be handled (catch block runs)
      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalledWith('AI Summary error:', expect.any(Error));
      });

      // Excerpt should remain unchanged
      expect(textarea).toHaveValue('');

      // Button should be restored (not in loading state)
      expect(screen.getByText('🤖 Générer avec l\'IA')).toBeInTheDocument();

      consoleSpy.mockRestore();
    });
  });

  describe('Optimisation SEO (handleAiGenerateSeo)', () => {
    it('affiche le bouton Optimiser avec l\'IA dans la section SEO', async () => {
      render(<ArticleForm mode="redaction" fetchFn={mockAdminFetch} />);

      await waitFor(() => {
        expect(screen.getByText('🤖 Optimiser avec l\'IA')).toBeInTheDocument();
      });
    });

    it('appelle le endpoint /ai/generate-seo et met à jour les champs SEO', async () => {
      const user = userEvent.setup();

      mockAdminFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 30,
          title: 'Article SEO',
          slug: 'article-seo',
          content: longContent,
          category_id: 1,
          status: 'draft',
          meta_title: '',
          meta_description: '',
          meta_keywords: [],
        }),
      });

      mockAdminFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          meta_title: 'Titre SEO optimisé',
          meta_description: 'Description SEO optimisée pour le référencement',
          meta_keywords: 'ia, référencement, seo, article',
        }),
      });

      render(
        <ArticleForm articleId={30} mode="redaction" fetchFn={mockAdminFetch} />
      );

      await waitFor(() => {
        expect(screen.getByDisplayValue('Article SEO')).toBeInTheDocument();
      });

      const seoBtn = screen.getByText('🤖 Optimiser avec l\'IA');
      await user.click(seoBtn);

      // Verify API call
      await waitFor(() => {
        expect(mockAdminFetch).toHaveBeenCalledWith('/ai/generate-seo', {
          method: 'POST',
          body: expect.stringContaining('Article SEO'),
        });
      });

      // Verify SEO fields updated
      await waitFor(() => {
        expect(screen.getByDisplayValue('Titre SEO optimisé')).toBeInTheDocument();
        expect(
          screen.getByDisplayValue('Description SEO optimisée pour le référencement')
        ).toBeInTheDocument();
        expect(screen.getByDisplayValue('ia, référencement, seo, article')).toBeInTheDocument();
      });
    });

    it('affiche une alerte si le titre est manquant', async () => {
      const user = userEvent.setup();
      const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

      // Load article with content but no title in the form
      mockAdminFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 31,
          title: '',
          slug: 'sans-titre',
          content: longContent,
          category_id: 1,
          status: 'draft',
        }),
      });

      render(
        <ArticleForm articleId={31} mode="redaction" fetchFn={mockAdminFetch} />
      );

      await waitFor(() => {
        // Wait for form to render (loading finished)
        expect(screen.queryByText('Chargement des données')).not.toBeInTheDocument();
      });

      const seoBtn = screen.getByText('🤖 Optimiser avec l\'IA');
      await user.click(seoBtn);

      await waitFor(() => {
        expect(alertSpy).toHaveBeenCalledWith(
          expect.stringContaining('titre')
        );
      });

      alertSpy.mockRestore();
    });

    it('passe en état de chargement pendant l\'optimisation SEO', async () => {
      const user = userEvent.setup();

      mockAdminFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 32,
          title: 'Article SEO loading',
          slug: 'article-seo-loading',
          content: longContent,
          category_id: 1,
          status: 'draft',
        }),
      });

      // Leave pending to keep loading state
      mockAdminFetch.mockReturnValueOnce(new Promise(() => {}));

      render(
        <ArticleForm articleId={32} mode="redaction" fetchFn={mockAdminFetch} />
      );

      await waitFor(() => {
        expect(screen.getByDisplayValue('Article SEO loading')).toBeInTheDocument();
      });

      const seoBtn = screen.getByText('🤖 Optimiser avec l\'IA');
      await user.click(seoBtn);

      // Check for loading text
      await waitFor(() => {
        const loadingEls = screen.getAllByText('⚡ Génération...');
        expect(loadingEls.length).toBeGreaterThanOrEqual(1);
        loadingEls.forEach(el => expect(el).toBeDisabled());
      });
    });

    it('gère l\'échec de l\'appel API SEO sans bloquer le formulaire', async () => {
      const user = userEvent.setup();
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      mockAdminFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 34,
          title: 'Article SEO résilient',
          slug: 'article-seo-resilient',
          content: longContent,
          category_id: 1,
          status: 'draft',
          meta_title: '',
          meta_description: '',
          meta_keywords: [],
        }),
      });

      // AI API rejects
      mockAdminFetch.mockRejectedValueOnce(new Error('SEO service unavailable'));

      render(
        <ArticleForm articleId={34} mode="redaction" fetchFn={mockAdminFetch} />
      );

      await waitFor(() => {
        expect(screen.getByDisplayValue('Article SEO résilient')).toBeInTheDocument();
      });

      // SEO fields should be empty initially
      const metaTitleInput = screen.getByPlaceholderText('Titre pour les moteurs de recherche (60 char.)');
      expect(metaTitleInput).toHaveValue('');

      const seoBtn = screen.getByText('🤖 Optimiser avec l\'IA');
      await user.click(seoBtn);

      // Wait for the error to be handled (catch block runs)
      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalledWith('AI SEO error:', expect.any(Error));
      });

      // SEO fields should remain unchanged
      expect(metaTitleInput).toHaveValue('');

      // Button should be restored (not in loading state)
      expect(screen.getByText('🤖 Optimiser avec l\'IA')).toBeInTheDocument();

      consoleSpy.mockRestore();
    });

    it('affiche une alerte si le contenu est trop court pour le SEO', async () => {
      const user = userEvent.setup();
      const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

      // Load article with empty content and a title
      mockAdminFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 33,
          title: 'Titre présent',
          slug: 'titre-present',
          content: '<p>Court</p>',  // < 50 chars after stripping HTML
          category_id: 1,
          status: 'draft',
        }),
      });

      render(
        <ArticleForm articleId={33} mode="redaction" fetchFn={mockAdminFetch} />
      );

      await waitFor(() => {
        expect(screen.getByDisplayValue('Titre présent')).toBeInTheDocument();
      });

      const seoBtn = screen.getByText('🤖 Optimiser avec l\'IA');
      await user.click(seoBtn);

      await waitFor(() => {
        expect(alertSpy).toHaveBeenCalledWith(
          expect.stringMatching(/contenu|rédiger|paragraphes/i)
        );
      });

      alertSpy.mockRestore();
    });
  });

  describe('Visibilité des boutons IA', () => {
    it('affiche les boutons IA uniquement en mode rédaction', () => {
      render(<ArticleForm mode="admin" />);

      // Les boutons IA ne doivent pas être présents en mode admin
      expect(screen.queryByText('🤖 Générer avec l\'IA')).not.toBeInTheDocument();
      expect(screen.queryByText('🤖 Optimiser avec l\'IA')).not.toBeInTheDocument();

      // Le label Extrait doit être standard (sans bouton IA)
      expect(screen.getByText('Extrait')).toBeInTheDocument();
    });

    it('affiche les boutons IA en mode rédaction', async () => {
      render(<ArticleForm mode="redaction" fetchFn={mockAdminFetch} />);

      await waitFor(() => {
        expect(screen.getByText('🤖 Générer avec l\'IA')).toBeInTheDocument();
        expect(screen.getByText('🤖 Optimiser avec l\'IA')).toBeInTheDocument();
      });
    });
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// INTEGRATION TESTS — SOUMISSION DU FORMULAIRE
// ──────────────────────────────────────────────────────────────────────────────

async function fillFormBasics(user: ReturnType<typeof userEvent.setup>) {
  const titleInput = screen.getByPlaceholderText("Titre de l'article");
  await user.type(titleInput, 'Nouvel article test');

  // Slug should auto-generate from title
  await screen.findByDisplayValue('nouvel-article-test');

  const select = screen.getByRole('combobox');
  await user.selectOptions(select, '2'); // Économie

  const editorTextbox = screen
    .getAllByRole('textbox')
    .find((el) => el.classList.contains('ProseMirror'));
  if (!editorTextbox) throw new Error('TipTap editor textbox not found');
  await user.click(editorTextbox);
  await user.type(editorTextbox, 'Contenu de test pour la validation du formulaire.');
}

describe('ArticleForm — Soumission mode Admin', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAdminFetch.mockReset();
  });

  it('envoie une requête POST pour un nouvel article', async () => {
    const user = userEvent.setup();
    stubCategoriesFetch();
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ id: 1, title: 'Nouvel article test' }),
    });

    render(<ArticleForm />);

    await waitFor(() => {
      expect(screen.getByText('Politique')).toBeInTheDocument();
    });

    await fillFormBasics(user);

    // Submit the form
    const submitBtn = screen.getByText('Publier');
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mockAdminFetch).toHaveBeenCalled();
    });

    // Verify POST method and endpoint
    const callArgs = mockAdminFetch.mock.calls[0];
    expect(callArgs[0]).toBe('/articles');
    expect(callArgs[1].method).toBe('POST');

    // Verify body contains required fields
    const body = JSON.parse(callArgs[1].body);
    expect(body.title).toBe('Nouvel article test');
    expect(body.slug).toBeTruthy();
    expect(body.category_id).toBe(2);
    expect(body.featured_image).toBeTruthy();

    // Admin-only flags should be included with default false
    expect(body.is_trending).toBe(false);
    expect(body.is_urgent).toBe(false);

    // Redaction-only fields should NOT be present
    expect(body.submit_for_review).toBeUndefined();
    expect(body.meta_title).toBeUndefined();

    // Should redirect to /admin/articles
    expect(mockRouterPush).toHaveBeenCalledWith('/admin/articles');
  });

  it('envoie une requête PUT pour modifier un article existant', async () => {
    const user = userEvent.setup();
    stubCategoriesFetch();

    // Mock article load (useEffect for articleId)
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 5,
        title: 'Article original',
        slug: 'article-original',
        content: '<p>Contenu original</p>',
        category_id: 1,
        status: 'draft',
      }),
    });

    // Mock update response
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ id: 5, title: 'Article modifié' }),
    });

    render(<ArticleForm articleId={5} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Article original')).toBeInTheDocument();
    });

    // Modify title
    const titleInput = screen.getByDisplayValue('Article original');
    await user.clear(titleInput);
    await user.type(titleInput, 'Article modifié');

    const submitBtn = screen.getByText('Mettre à jour');
    await user.click(submitBtn);

    const putCall = await waitFor(() => {
      const call = mockAdminFetch.mock.calls.find(
        ([endpoint, opts]: any[]) => endpoint === '/articles/5' && opts?.method === 'PUT'
      );
      expect(call).toBeDefined();
      return call;
    });
    const body = JSON.parse(putCall![1].body);
    expect(body.title).toBe('Article modifié');
  });

  it('affiche une alerte en cas d\'erreur API', async () => {
    const user = userEvent.setup();
    stubCategoriesFetch();

    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    mockAdminFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ message: 'Le slug est déjà pris' }),
    });

    render(<ArticleForm />);

    await waitFor(() => {
      expect(screen.getByText('Politique')).toBeInTheDocument();
    });

    await fillFormBasics(user);

    const submitBtn = screen.getByText('Publier');
    await user.click(submitBtn);

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Le slug est déjà pris');
    });

    alertSpy.mockRestore();
  });
});

describe('ArticleForm — Soumission mode Rédaction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAdminFetch.mockReset();
  });

  it('enregistre un brouillon (submit_for_review = false)', async () => {
    const user = userEvent.setup();
    stubCategoriesFetch();

    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ id: 2, title: 'Brouillon' }),
    });

    render(<ArticleForm mode="redaction" fetchFn={mockAdminFetch} redirectPath="/redaction/articles" />);

    await waitFor(() => {
      expect(screen.getByText('Politique')).toBeInTheDocument();
    });

    await fillFormBasics(user);

    const draftBtn = screen.getByText('💾 Enregistrer le brouillon');
    await user.click(draftBtn);

    await waitFor(() => {
      expect(mockAdminFetch).toHaveBeenCalled();
    });

    const callArgs = mockAdminFetch.mock.calls[0];
    expect(callArgs[0]).toBe('/articles');
    expect(callArgs[1].method).toBe('POST');

    const body = JSON.parse(callArgs[1].body);
    expect(body.title).toBe('Nouvel article test');
    expect(body.category_id).toBe(2);
    expect(body.submit_for_review).toBe(false);

    // Redirection
    expect(mockRouterPush).toHaveBeenCalledWith('/redaction/articles');
  });

  it('soumet à validation (submit_for_review = true)', async () => {
    const user = userEvent.setup();
    stubCategoriesFetch();

    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ id: 3, title: 'À valider' }),
    });

    render(<ArticleForm mode="redaction" fetchFn={mockAdminFetch} redirectPath="/redaction/articles" />);

    await waitFor(() => {
      expect(screen.getByText('Politique')).toBeInTheDocument();
    });

    await fillFormBasics(user);

    const submitBtn = screen.getByText('🚀 Soumettre à validation');
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mockAdminFetch).toHaveBeenCalled();
    });

    const callArgs = mockAdminFetch.mock.calls[0];
    const body = JSON.parse(callArgs[1].body);
    expect(body.submit_for_review).toBe(true);
  });

  it('inclut les champs spécifiques à la rédaction (credit_photo, audio_url, SEO)', async () => {
    const user = userEvent.setup();
    stubCategoriesFetch();

    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ id: 4 }),
    });

    render(<ArticleForm mode="redaction" fetchFn={mockAdminFetch} />);

    await waitFor(() => {
      expect(screen.getByText('Politique')).toBeInTheDocument();
    });

    await fillFormBasics(user);

    // Remplir les champs rédaction
    const creditInput = screen.getByPlaceholderText('Ex: AFP / Franck Fife');
    await user.type(creditInput, 'AFP');

    const audioInput = screen.getByPlaceholderText('URL du fichier podcast.mp3');
    await user.type(audioInput, 'https://example.com/podcast.mp3');

    // SEO fields - scroll down to them
    const metaTitleInput = screen.getByPlaceholderText('Titre pour les moteurs de recherche (60 char.)');
    await user.type(metaTitleInput, 'Meta titre test');

    const metaDescInput = screen.getByPlaceholderText('Description courte (160 char.)');
    await user.type(metaDescInput, 'Meta description test');

    const metaKeywordsInput = screen.getByPlaceholderText('article, actualité, afrique');
    await user.type(metaKeywordsInput, 'test, démo, example');

    // Submit as draft
    const draftBtn = screen.getByText('💾 Enregistrer le brouillon');
    await user.click(draftBtn);

    await waitFor(() => {
      expect(mockAdminFetch).toHaveBeenCalled();
    });

    const body = JSON.parse(mockAdminFetch.mock.calls[0][1].body);
    expect(body.credit_photo).toBe('AFP');
    expect(body.audio_url).toBe('https://example.com/podcast.mp3');
    expect(body.meta_title).toBe('Meta titre test');
    expect(body.meta_description).toBe('Meta description test');
    expect(body.meta_keywords).toEqual(['test', 'démo', 'example']);

    // Admin-only flags should NOT be present
    expect(body.is_trending).toBeUndefined();
    expect(body.is_urgent).toBeUndefined();
  });

  it('met à jour un article existant en mode rédaction avec PUT', async () => {
    const user = userEvent.setup();
    stubCategoriesFetch();

    // Article load mock
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 10,
        title: 'Brouillon à améliorer',
        slug: 'brouillon-a-ameliorer',
        content: '<p>Contenu initial</p>',
        category_id: 4,
        status: 'draft',
        meta_title: '',
        meta_description: '',
        meta_keywords: [],
      }),
    });

    // Update mock
    mockAdminFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ id: 10 }),
    });

    render(
      <ArticleForm
        articleId={10}
        mode="redaction"
        fetchFn={mockAdminFetch}
        redirectPath="/redaction/articles"
      />
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('Brouillon à améliorer')).toBeInTheDocument();
    });

    // Change category from Culture (4) to Sport (3)
    const select = screen.getByRole('combobox');
    await user.selectOptions(select, '3');

    // Submit for review
    const submitBtn = screen.getByText('🚀 Soumettre à validation');
    await user.click(submitBtn);

    const putCall = await waitFor(() => {
      const call = mockAdminFetch.mock.calls.find(
        ([endpoint, opts]: any[]) => endpoint === '/articles/10' && opts?.method === 'PUT'
      );
      expect(call).toBeDefined();
      return call;
    });
    const body = JSON.parse(putCall![1].body);
    expect(body.category_id).toBe(3);
    expect(body.submit_for_review).toBe(true);
  });
});
