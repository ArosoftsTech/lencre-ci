'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useEditor, EditorContent, Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import { adminFetch } from '@/lib/auth';

interface Category {
  id: number;
  name: string;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

import ActionModal from './ActionModal';

/**
 * Normalise un lien saisi dans l'éditeur :
 * - Si l'URL appartient au domaine lencre.ci (ou localhost), on extrait
 *   le chemin relatif pour éviter les 404 liés aux différences
 *   dev/production ou aux URLs absolues mal formées.
 * - Les URLs externes sont retournées telles quelles.
 */
function normalizeInternalLink(url: string): string {
  try {
    const parsed = new URL(url);
    const INTERNAL_HOSTS = ['lencre.ci', 'www.lencre.ci', 'localhost'];
    if (INTERNAL_HOSTS.some(host => parsed.hostname === host || parsed.hostname.endsWith('.' + host))) {
      // Retourner uniquement le chemin relatif (+ query + hash si présents)
      return parsed.pathname + parsed.search + parsed.hash;
    }
    return url;
  } catch {
    // URL relative ou invalide : on la retourne telle quelle
    return url;
  }
}

function EditorToolbar({
  editor,
  fetchFn,
}: {
  editor: Editor | null;
  fetchFn: typeof adminFetch;
}) {
  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'input';
    mode: 'image' | 'link';
    defaultValue: string;
  }>({
    isOpen: false,
    title: '',
    message: '',
    type: 'input',
    mode: 'image',
    defaultValue: '',
  });

  const [uploadingInlineImage, setUploadingInlineImage] = useState(false);

  if (!editor) return null;

  const handleOpenImagePrompt = () => {
    setModalConfig({
      isOpen: true,
      title: 'Insérer une image',
      message: 'Veuillez entrer l\'URL de l\'image :',
      type: 'input',
      mode: 'image',
      defaultValue: '',
    });
  };

  const handleOpenLinkPrompt = () => {
    const previousUrl = editor.getAttributes('link').href || '';
    setModalConfig({
      isOpen: true,
      title: 'Insérer un lien',
      message: 'Veuillez entrer l\'URL du lien :',
      type: 'input',
      mode: 'link',
      defaultValue: previousUrl,
    });
  };

  const handleModalConfirm = (value?: string) => {
    if (!value) {
      setModalConfig(prev => ({ ...prev, isOpen: false }));
      return;
    }

    if (modalConfig.mode === 'image') {
      editor.chain().focus().setImage({ src: value }).run();
    } else {
      // Normaliser les liens internes en chemins relatifs
      const normalizedUrl = normalizeInternalLink(value);
      const isExternal = normalizedUrl.startsWith('http://') || normalizedUrl.startsWith('https://');
      editor
        .chain()
        .focus()
        .extendMarkRange('link')
        .setLink({
          href: normalizedUrl,
          target: isExternal ? '_blank' : '_self',
        })
        .run();
    }

    setModalConfig(prev => ({ ...prev, isOpen: false }));
  };

  /**
   * Upload une image sélectionnée depuis le disque local vers Supabase Storage
   * via l'endpoint /media/upload, puis l'insère directement dans l'éditeur.
   */
  const handleInlineImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editor) return;

    setUploadingInlineImage(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetchFn('/media/upload', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Erreur lors de l\'upload de l\'image.');
        return;
      }

      const data = await res.json();
      if (data.url) {
        editor.chain().focus().setImage({ src: data.url }).run();
      }
    } catch (err) {
      console.error('Inline image upload error:', err);
      alert('Erreur réseau lors de l\'upload.');
    } finally {
      setUploadingInlineImage(false);
      // Réinitialiser l'input pour permettre de re-sélectionner le même fichier
      e.target.value = '';
    }
  };

  return (
    <>
      <div className="tiptap-editor__toolbar">
        <button type="button" onClick={() => editor.chain().focus().toggleBold().run()} className={editor.isActive('bold') ? 'is-active' : ''} title="Gras">
          <strong>B</strong>
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleItalic().run()} className={editor.isActive('italic') ? 'is-active' : ''} title="Italique">
          <em>I</em>
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} className={editor.isActive('heading', { level: 2 }) ? 'is-active' : ''} title="Titre H2">
          H2
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} className={editor.isActive('heading', { level: 3 }) ? 'is-active' : ''} title="Titre H3">
          H3
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleBulletList().run()} className={editor.isActive('bulletList') ? 'is-active' : ''} title="Liste à puces">
          • Liste
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleOrderedList().run()} className={editor.isActive('orderedList') ? 'is-active' : ''} title="Liste numérotée">
          1. Liste
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleBlockquote().run()} className={editor.isActive('blockquote') ? 'is-active' : ''} title="Citation">
          ❝ Citation
        </button>

        {/* Séparateur visuel */}
        <span className="tiptap-editor__toolbar-separator" aria-hidden="true" />

        {/* Insérer image via URL */}
        <button type="button" onClick={handleOpenImagePrompt} title="Insérer une image via URL">
          🖼️ Image URL
        </button>

        {/* Uploader une image depuis le disque local */}
        <label
          className={`tiptap-editor__upload-btn${uploadingInlineImage ? ' tiptap-editor__upload-btn--loading' : ''}`}
          title="Uploader une image depuis votre ordinateur"
          aria-label="Uploader une image"
        >
          {uploadingInlineImage ? '⏳ Upload...' : '📤 Uploader'}
          <input
            type="file"
            accept="image/*"
            onChange={handleInlineImageUpload}
            disabled={uploadingInlineImage}
            style={{ display: 'none' }}
          />
        </label>

        {/* Insérer lien */}
        <button type="button" onClick={handleOpenLinkPrompt} title="Insérer lien" className={editor.isActive('link') ? 'is-active' : ''}>
          🔗 Lien
        </button>
      </div>

      <ActionModal
        isOpen={modalConfig.isOpen}
        title={modalConfig.title}
        message={modalConfig.message}
        type="input"
        defaultValue={modalConfig.defaultValue}
        placeholder="https://..."
        confirmLabel="Insérer"
        confirmColor="#3b82f6"
        onConfirm={handleModalConfirm}
        onCancel={() => setModalConfig(prev => ({ ...prev, isOpen: false }))}
      />
    </>
  );
}

interface ArticleFormProps {
  articleId?: number;
  /** Fetch function: adminFetch for admin, redactionFetch wrap for redaction.
   * The fetchFn is responsible for full API routing (including prefixes).
   * Endpoint paths passed to fetchFn should NOT include apiPrefix. */
  fetchFn?: typeof adminFetch;
  /** Mode determines available features */
  mode?: 'admin' | 'redaction';
  /** Redirect path after save */
  redirectPath?: string;
}

export default function ArticleForm({
  articleId,
  fetchFn = adminFetch,
  mode = 'admin',
  redirectPath: redirectProp,
}: ArticleFormProps) {
  const router = useRouter();
  const isRedaction = mode === 'redaction';
  const redirectPath = redirectProp ?? (isRedaction ? '/redaction/articles' : '/admin/articles');

  // Core
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [categoryId, setCategoryId] = useState('');

  // Media
  const [featuredImage, setFeaturedImage] = useState('');
  const [creditPhoto, setCreditPhoto] = useState('');
  const [audioUrl, setAudioUrl] = useState('');

  // Flags (admin)
  const [isTrending, setIsTrending] = useState(false);
  const [isUrgent, setIsUrgent] = useState(false);

  // SEO (redaction)
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [metaKeywords, setMetaKeywords] = useState('');

  // System
  const [categories, setCategories] = useState<Category[]>([]);
  const [saving, setSaving] = useState(false);
  const [autoSlug, setAutoSlug] = useState(!articleId);
  const [allowSlugEdit, setAllowSlugEdit] = useState(!articleId);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [publishedAt, setPublishedAt] = useState<string | null>(null);

  // Redaction-only state
  const [articleStatus, setArticleStatus] = useState('draft');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [latestReview, setLatestReview] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [aiReport, setAiReport] = useState<any>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [isGeneratingSeo, setIsGeneratingSeo] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure(),
      Image.configure({
        HTMLAttributes: { class: 'editor-image' },
      }),
      Link.configure({
        openOnClick: false,
        // Pas de target/_blank global : on le définit dynamiquement
        // lors de l'insertion (liens internes = _self, liens externes = _blank)
        HTMLAttributes: {
          class: 'editor-link',
          rel: 'noopener noreferrer',
        },
      }),
    ],
    content: '',
    immediatelyRender: false,
  });

  const [isLoading, setIsLoading] = useState(!!articleId);

  useEffect(() => {
    // Load categories (public endpoint)
    fetch((process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000/api/v1') + '/categories')
      .then(r => r.json())
      .then(setCategories)
      .catch(err => console.error('Failed to load categories:', err));
  }, []);

  useEffect(() => {
    // Load article if editing
    if (articleId && editor) {
      setIsLoading(true);
      const endpoint = `/articles/${articleId}`;
      fetchFn(endpoint)
        .then(async (r) => {
          if (!r.ok) throw new Error('Article non trouvé');
          return r.json();
        })
        .then(article => {
          setTitle(article.title || '');
          setSlug(article.slug || '');
          setExcerpt(article.excerpt || '');
          setCategoryId(String(article.category_id || ''));
          setFeaturedImage(article.featured_image || '');
          setCreditPhoto(article.credit_photo || '');
          setAudioUrl(article.audio_url || '');
          setIsTrending(!!article.is_trending);
          setIsUrgent(!!article.is_urgent);
          setUpdatedAt(article.updated_at || null);
          setPublishedAt(article.published_at || null);

          if (isRedaction) {
            setMetaTitle(article.meta_title || '');
            setMetaDescription(article.meta_description || '');
            setMetaKeywords(Array.isArray(article.meta_keywords) ? article.meta_keywords.join(', ') : '');
            setArticleStatus(article.status);

            if (article.reviews && article.reviews.length > 0) {
              setLatestReview(article.reviews[article.reviews.length - 1]);
            }
            if (article.ai_analysis_reports && article.ai_analysis_reports.length > 0) {
              setAiReport(article.ai_analysis_reports[0]);
            }
          }

          if (article.content) {
            editor.commands.setContent(article.content);
          }

          setAutoSlug(false);
        })
        .catch(err => {
          console.error('Failed to load article:', err);
          alert('Impossible de charger l\'article. Il a peut-être été supprimé.');
        })
        .finally(() => setIsLoading(false));
    }
  }, [articleId, editor, fetchFn, isRedaction]);

  const handleTitleChange = useCallback((value: string) => {
    setTitle(value);
    if (autoSlug) setSlug(slugify(value));
  }, [autoSlug]);

  const handleSubmit = async (submitForReview?: boolean) => {
    // Validation côté client
    if (!title.trim()) {
      alert('Le titre de l\'article est requis.');
      return;
    }
    if (!categoryId) {
      alert('Veuillez sélectionner une catégorie.');
      return;
    }
    const rawContent = editor?.getHTML() || '';
    const textContent = editor?.getText() || '';
    if (!textContent.trim()) {
      alert('Le contenu de l\'article est requis.');
      return;
    }

    setSaving(true);

    const body: Record<string, unknown> = {
      title: title.trim(),
      excerpt,
      content: rawContent,
      category_id: parseInt(categoryId),
      featured_image: featuredImage || `https://picsum.photos/seed/${slug}/800/450`,
    };

    if (!articleId || allowSlugEdit) {
      body.slug = slug;
    }

    // Admin-only flags
    if (!isRedaction) {
      body.is_trending = isTrending;
      body.is_urgent = isUrgent;
    }

    // Redaction-only fields
    if (isRedaction) {
      body.credit_photo = creditPhoto;
      body.audio_url = audioUrl;
      body.meta_title = metaTitle;
      body.meta_description = metaDescription;
      body.meta_keywords = metaKeywords.split(',').map((k: string) => k.trim()).filter(Boolean);
      body.submit_for_review = !!submitForReview;
    }

    try {
      const method = articleId ? 'PUT' : 'POST';
      const endpoint = articleId ? `/articles/${articleId}` : '/articles';
      const res = await fetchFn(endpoint, {
        method,
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || err.message || 'Erreur lors de la sauvegarde');
        setSaving(false);
        return;
      }

      router.push(redirectPath);
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Erreur réseau lors de la sauvegarde');
      setSaving(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetchFn('/media/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      setFeaturedImage(data.url);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAiGenerateSummary = async () => {
    const content = editor?.getText() || '';
    if (!content || content.length < 50) {
      alert('Veuillez d\'abord rédiger au moins quelques paragraphes pour générer un résumé.');
      return;
    }

    setIsGeneratingSummary(true);
    try {
      const res = await fetchFn('/ai/generate-summary', {
        method: 'POST',
        body: JSON.stringify({ content }),
      });
      const data = await res.json();
      if (data.summary) setExcerpt(data.summary);
    } catch (err) {
      console.error('AI Summary error:', err);
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  const handleAiGenerateSeo = async () => {
    const content = editor?.getText() || '';
    if (!title || !content || content.length < 50) {
      alert('Veuillez renseigner le titre et le contenu pour générer le SEO.');
      return;
    }

    setIsGeneratingSeo(true);
    try {
      const res = await fetchFn('/ai/generate-seo', {
        method: 'POST',
        body: JSON.stringify({ title, content }),
      });
      const data = await res.json();
      if (data.meta_title) setMetaTitle(data.meta_title);
      if (data.meta_description) setMetaDescription(data.meta_description);
      if (data.meta_keywords) setMetaKeywords(data.meta_keywords);
    } catch (err) {
      console.error('AI SEO error:', err);
    } finally {
      setIsGeneratingSeo(false);
    }
  };

  const isLocked = isRedaction && ['published', 'review_pending', 'ai_review_pending'].includes(articleStatus);

  if (isLoading) {
    return (
      <div className="cms-loading-container" style={{ padding: '2rem', textAlign: 'center' }}>
        <p>Chargement des données de l'article...</p>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); handleSubmit(isRedaction ? false : undefined); }} className="cms-form">
      {articleId && (updatedAt || publishedAt) && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', background: '#f8fafc', border: '1px solid #e2e8f0', padding: '0.75rem 1rem', borderRadius: 8, marginBottom: '1.5rem', fontSize: '0.85rem', color: '#475569' }}>
          {publishedAt && (
            <span>
              <strong>Date de publication :</strong>{' '}
              {new Date(publishedAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
          {updatedAt && (
            <span>
              <strong>Dernière modification :</strong>{' '}
              {new Date(updatedAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
      )}

      {/* Redaction-only: Review / AI banners */}
      {isRedaction && latestReview && ['rejected', 'edit_requested'].includes(articleStatus) && (
        <div style={{ background: '#fffbeb', borderLeft: '4px solid #d97706', padding: '1rem', marginBottom: '1.5rem', borderRadius: 4 }}>
          <h4 style={{ color: '#b45309', marginBottom: '0.5rem' }}>
            {articleStatus === 'rejected' ? 'Article refusé' : 'Révisions demandées par l\'éditeur'}
          </h4>
          <p style={{ color: '#78350f', margin: 0 }}>Motif : {latestReview.motif}</p>
        </div>
      )}

      {isRedaction && aiReport && ['ai_corrections_required', 'ai_blocked'].includes(articleStatus) && (
        <div style={{ background: '#fff1f2', borderLeft: '4px solid #be123c', padding: '1rem', marginBottom: '1.5rem', borderRadius: 4 }}>
          <h4 style={{ color: '#9f1239', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            🤖 {articleStatus === 'ai_blocked' ? 'Publication bloquée par l\'IA' : 'Corrections requises par l\'IA'}
          </h4>
          <p style={{ color: '#881337', margin: 0, marginBottom: '1rem' }}>Score de fiabilité global : <strong>{aiReport.score}/100</strong></p>

          {aiReport.flags && aiReport.flags.length > 0 && (
            <ul style={{ color: '#881337', paddingLeft: '1.5rem', margin: 0 }}>
              {aiReport.flags.map((flag: any) => (
                <li key={flag.id} style={{ marginBottom: '0.5rem' }}>
                  <strong style={{ textTransform: 'uppercase' }}>{flag.severity} - {flag.flag_type}</strong>
                  {flag.paragraph_index ? ` (Paragraphe ${flag.paragraph_index})` : ''} : {flag.description}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {isRedaction && isLocked && (
        <div style={{ background: '#eff6ff', borderLeft: '4px solid #3b82f6', padding: '1rem', marginBottom: '1.5rem', borderRadius: 4 }}>
          <p style={{ color: '#1d4ed8', margin: 0 }}>
            {articleStatus === 'ai_review_pending'
              ? "🤖 L'article est en cours d'analyse par l'intelligence artificielle. Veuillez patienter..."
              : "Cet article est actuellement en lecture (ou publié). L'édition est bloquée."}
          </p>
        </div>
      )}

      <div style={isLocked ? { opacity: 0.7, pointerEvents: 'none' } : {}}>
        {/* TITLE */}
        <div className="cms-form__group">
          <label className="cms-form__label">Titre *</label>
          <input
            className="cms-form__input"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Titre de l'article"
            required
          />
        </div>

        {/* SLUG + CATEGORY */}
        <div className="cms-form__row">
          <div className="cms-form__group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
              <label className="cms-form__label" style={{ marginBottom: 0 }}>Slug (URL) *</label>
              {articleId && (
                <button
                  type="button"
                  onClick={() => setAllowSlugEdit((prev) => !prev)}
                  style={{ fontSize: '0.75rem', color: '#2563eb', textDecoration: 'underline' }}
                >
                  {allowSlugEdit ? 'Verrouiller le slug' : 'Modifier le slug'}
                </button>
              )}
            </div>
            <input
              className="cms-form__input"
              value={slug}
              onChange={(e) => { setSlug(e.target.value); setAutoSlug(false); }}
              readOnly={Boolean(articleId && !allowSlugEdit)}
              style={articleId && !allowSlugEdit ? { background: '#f8fafc', color: '#64748b' } : undefined}
              required
            />
          </div>
          <div className="cms-form__group">
            <label className="cms-form__label">Catégorie *</label>
            <select
              className="cms-form__select"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              required
            >
              <option value="">Sélectionner...</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* EXCERPT + AI summary (redaction) */}
        <div className="cms-form__group">
          {isRedaction ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '0.5rem' }}>
              <label className="cms-form__label" style={{ marginBottom: 0 }}>Extrait</label>
              <button type="button" onClick={handleAiGenerateSummary} disabled={isGeneratingSummary} className="ai-assist-btn">
                {isGeneratingSummary ? '⚡ Génération...' : '🤖 Générer avec l\'IA'}
              </button>
            </div>
          ) : (
            <label className="cms-form__label">Extrait</label>
          )}
          <textarea
            className="cms-form__textarea"
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Résumé court de l'article..."
            rows={3}
            style={{ minHeight: '80px' }}
          />
        </div>

        {/* MEDIA SECTION */}
        <h3 style={{ margin: '2rem 0 1rem', fontSize: '1.2rem', paddingBottom: '0.5rem', borderBottom: '1px solid #eee' }}>
          Média de couverture
        </h3>

        <div className="cms-form__group">
          <label className="cms-form__label">Image à la une</label>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <input
              className="cms-form__input"
              value={featuredImage}
              onChange={(e) => setFeaturedImage(e.target.value)}
              placeholder="URL de l'image ou uploader ci-dessous"
              style={{ flex: 1 }}
            />
            <label className="cms-btn cms-btn--secondary" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
              📁 Parcourir
              <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
            </label>
          </div>
          {featuredImage && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={featuredImage} alt="Aperçu" style={{ marginTop: '0.75rem', maxHeight: 200, borderRadius: 8, objectFit: 'cover' }} />
          )}
        </div>

        {/* Redaction-only: Credit photo + Audio */}
        {isRedaction && (
          <div className="cms-form__row">
            <div className="cms-form__group">
              <label className="cms-form__label">Crédit Photo</label>
              <input
                className="cms-form__input"
                value={creditPhoto}
                onChange={(e) => setCreditPhoto(e.target.value)}
                placeholder="Ex: AFP / Franck Fife"
              />
            </div>
            <div className="cms-form__group">
              <label className="cms-form__label">Fichier Audio</label>
              <input
                className="cms-form__input"
                value={audioUrl}
                onChange={(e) => setAudioUrl(e.target.value)}
                placeholder="URL du fichier podcast.mp3"
              />
            </div>
          </div>
        )}

        {/* CONTENT */}
        <h3 style={{ margin: '2rem 0 1rem', fontSize: '1.2rem', paddingBottom: '0.5rem', borderBottom: '1px solid #eee' }}>
          Corps de l'article
        </h3>
        <div className="cms-form__group">
          <div className="tiptap-editor">
            <EditorToolbar editor={editor} fetchFn={fetchFn} />
            <EditorContent editor={editor} />
          </div>
        </div>

        {/* Admin-only: Flags */}
        {!isRedaction && (
          <div className="cms-form__row">
            <div className="cms-form__checkbox">
              <input type="checkbox" id="trending" checked={isTrending} onChange={(e) => setIsTrending(e.target.checked)} />
              <label htmlFor="trending">Article tendance (Mon Griot)</label>
            </div>
            <div className="cms-form__checkbox">
              <input type="checkbox" id="urgent" checked={isUrgent} onChange={(e) => setIsUrgent(e.target.checked)} />
              <label htmlFor="urgent">Marquer comme urgent</label>
            </div>
          </div>
        )}

        {/* Redaction-only: SEO */}
        {isRedaction && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '2rem 0 1rem', paddingBottom: '0.5rem', borderBottom: '1px solid #eee' }}>
              <h3 style={{ margin: 0, fontSize: '1.2rem' }}>Référencement (SEO)</h3>
              <button type="button" onClick={handleAiGenerateSeo} disabled={isGeneratingSeo} className="ai-assist-btn">
                {isGeneratingSeo ? '⚡ Génération...' : '🤖 Optimiser avec l\'IA'}
              </button>
            </div>

            <div className="cms-form__group">
              <label className="cms-form__label">Meta Titre</label>
              <input
                className="cms-form__input"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                placeholder="Titre pour les moteurs de recherche (60 char.)"
                maxLength={60}
              />
            </div>
            <div className="cms-form__group">
              <label className="cms-form__label">Meta Description</label>
              <textarea
                className="cms-form__textarea"
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                placeholder="Description courte (160 char.)"
                rows={2}
                maxLength={160}
                style={{ minHeight: '60px' }}
              />
            </div>
            <div className="cms-form__group">
              <label className="cms-form__label">Mots-clés (séparés par des virgules)</label>
              <input
                className="cms-form__input"
                value={metaKeywords}
                onChange={(e) => setMetaKeywords(e.target.value)}
                placeholder="article, actualité, afrique"
              />
            </div>
          </>
        )}
      </div>

      {/* ACTIONS */}
      <div className="cms-form__actions" style={isRedaction ? { justifyContent: 'space-between' } : {}}>
        {isRedaction ? (
          <>
            <div>
              <button type="button" className="cms-btn cms-btn--secondary" onClick={() => router.push(redirectPath)} style={{ marginRight: '1rem' }}>
                Retour
              </button>
            </div>
            {!isLocked && (
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button type="button" onClick={() => handleSubmit(false)} className="cms-btn" style={{ background: '#e5e7eb', color: '#374151' }} disabled={saving}>
                  {saving ? '...' : '💾 Enregistrer le brouillon'}
                </button>
                <button type="button" onClick={() => handleSubmit(true)} className="cms-btn cms-btn--primary" style={{ background: '#3b82f6' }} disabled={saving}>
                  {saving ? 'En cours...' : '🚀 Soumettre à validation'}
                </button>
              </div>
            )}
          </>
        ) : (
          <>
            <button type="submit" className="cms-btn cms-btn--primary" disabled={saving}>
              {saving ? 'Enregistrement...' : (articleId ? 'Mettre à jour' : 'Publier')}
            </button>
            <button type="button" className="cms-btn cms-btn--secondary" onClick={() => router.push(redirectPath)}>
              Annuler
            </button>
          </>
        )}
      </div>
    </form>
  );
}
