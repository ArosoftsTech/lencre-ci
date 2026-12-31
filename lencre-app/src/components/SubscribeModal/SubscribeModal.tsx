'use client';

import { useState } from 'react';
import { subscribeToNewsletter } from '@/lib/api';
import './SubscribeModal.css';

interface SubscribeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SubscribeModal({ isOpen, onClose }: SubscribeModalProps) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [website, setWebsite] = useState('');
  const [submittedState, setSubmittedState] = useState<'none' | 'success' | 'already' | 'partial'>('none');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const resetAndClose = () => {
    setSubmittedState('none');
    setFeedbackMessage('');
    setErrorMessage('');
    setEmail('');
    setName('');
    setWebsite('');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage('Veuillez saisir une adresse e-mail valide.');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      const { ok, data } = await subscribeToNewsletter({
        email: trimmedEmail,
        name: name.trim() || undefined,
        website,
      });

      if (!ok) {
        setErrorMessage(data.error || data.message || "Impossible d'enregistrer votre abonnement.");
        return;
      }

      if (data.already_subscribed) {
        setSubmittedState('already');
        setFeedbackMessage(
          data.message || 'Cette adresse e-mail est déjà inscrite à notre newsletter.'
        );
        return;
      }

      if (data.email_sent === false) {
        setSubmittedState('partial');
        setFeedbackMessage(
          data.message ||
            "Votre abonnement est enregistré, mais l'e-mail de confirmation n'a pas pu être envoyé."
        );
        return;
      }

      setSubmittedState('success');
      setFeedbackMessage(
        data.message ||
          'Merci, votre abonnement est enregistré. Un e-mail de confirmation vient de vous être envoyé.'
      );
    } catch {
      setErrorMessage('Erreur de connexion au serveur. Veuillez réessayer dans un instant.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="subscribe-modal__overlay" onClick={resetAndClose}>
      <div className="subscribe-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="subscribe-modal-title">
        {/* Bouton fermer */}
        <button className="subscribe-modal__close" onClick={resetAndClose} aria-label="Fermer">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        {submittedState === 'none' ? (
          <>
            {/* Header */}
            <div className="subscribe-modal__header">
              <div className="subscribe-modal__logo">
                <span className="subscribe-modal__logo-l">ℓ</span>
                <span className="subscribe-modal__logo-text">encre</span>
              </div>
              <h2 id="subscribe-modal-title" className="subscribe-modal__title">Restez informé</h2>
              <p className="subscribe-modal__subtitle">
                Recevez chaque jour les actualités les plus importantes directement dans votre boîte mail.
              </p>
            </div>

            {/* Formulaire */}
            <form className="subscribe-modal__form" onSubmit={handleSubmit} noValidate>
              {/* Champ piège anti-spam */}
              <input
                type="text"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="subscribe-modal__hp"
              />

              <div className="subscribe-modal__field">
                <label htmlFor="subscribe-name" className="subscribe-modal__label">
                  Nom complet (optionnel)
                </label>
                <input
                  id="subscribe-name"
                  type="text"
                  className="subscribe-modal__input"
                  placeholder="Ex: Jean Kouadio"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={loading}
                />
              </div>

              <div className="subscribe-modal__field">
                <label htmlFor="subscribe-email" className="subscribe-modal__label">
                  Adresse e-mail *
                </label>
                <input
                  id="subscribe-email"
                  type="email"
                  className="subscribe-modal__input"
                  placeholder="votre@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>

              {errorMessage && (
                <div className="subscribe-modal__error" role="alert">
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                className="subscribe-modal__submit"
                disabled={loading}
              >
                {loading ? (
                  <span className="subscribe-modal__spinner"></span>
                ) : (
                  "S'abonner gratuitement"
                )}
              </button>

              <p className="subscribe-modal__privacy">
                🔒 Vos données sont protégées. Désabonnement en un clic.
              </p>
            </form>

            {/* Avantages */}
            <div className="subscribe-modal__benefits">
              <div className="subscribe-modal__benefit">
                <span className="subscribe-modal__benefit-icon">📰</span>
                <span>Actualités exclusives</span>
              </div>
              <div className="subscribe-modal__benefit">
                <span className="subscribe-modal__benefit-icon">⚡</span>
                <span>Alertes en temps réel</span>
              </div>
              <div className="subscribe-modal__benefit">
                <span className="subscribe-modal__benefit-icon">🎯</span>
                <span>Contenus personnalisés</span>
              </div>
            </div>
          </>
        ) : (
          <div className="subscribe-modal__success" role="status" aria-live="polite">
            <div className="subscribe-modal__success-icon">
              {submittedState === 'already' ? 'ℹ️' : submittedState === 'partial' ? '⚠️' : '✅'}
            </div>
            <h2 className="subscribe-modal__success-title">
              {submittedState === 'already'
                ? 'Déjà inscrit'
                : submittedState === 'partial'
                  ? 'Inscription enregistrée'
                  : 'Bienvenue !'}
            </h2>
            <p className="subscribe-modal__success-text">{feedbackMessage}</p>
            <button
              type="button"
              onClick={resetAndClose}
              className="subscribe-modal__submit"
              style={{ marginTop: '20px' }}
            >
              Fermer
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
