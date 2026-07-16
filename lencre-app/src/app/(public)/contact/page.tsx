'use client';

import { useState } from 'react';
import './page.css';

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    // Simulation d'envoi — à connecter à une vraie API si nécessaire
    await new Promise(r => setTimeout(r, 1200));
    setSubmitting(false);
    setSubmitted(true);
  };

  return (
    <>
      {/* Hero */}
      <div className="contact-page__hero">
        <div className="container">
          <span className="contact-page__hero-tag">Contact</span>
          <h1 className="contact-page__hero-title">Nous contacter</h1>
          <p className="contact-page__hero-subtitle">
            Une question, un signalement, un partenariat ? Notre équipe est disponible
            pour vous répondre dans les meilleurs délais.
          </p>
        </div>
      </div>

      {/* Corps */}
      <div className="contact-page__body">
        <div className="container">
          <div className="contact-page__grid">

            {/* ── Colonne gauche : Coordonnées ── */}
            <div>
              <div className="contact-card">
                <h2 className="contact-card__title">Nos coordonnées</h2>

                <ul className="contact-info-list">
                  {/* Téléphone */}
                  <li className="contact-info-item">
                    <div className="contact-info-item__icon contact-info-item__icon--phone">
                      📞
                    </div>
                    <div className="contact-info-item__content">
                      <span className="contact-info-item__label">Téléphone</span>
                      <a
                        href="tel:+2250777738988"
                        className="contact-info-item__value"
                        aria-label="Appeler L'Encre"
                      >
                        07 77 73 89 88
                      </a>
                    </div>
                  </li>

                  {/* WhatsApp */}
                  <li className="contact-info-item">
                    <div className="contact-info-item__icon contact-info-item__icon--whatsapp">
                      💬
                    </div>
                    <div className="contact-info-item__content">
                      <span className="contact-info-item__label">WhatsApp</span>
                      <a
                        href="https://wa.me/2250777738988"
                        className="contact-info-item__value"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Contacter L'Encre sur WhatsApp"
                      >
                        07 77 73 89 88
                      </a>
                    </div>
                  </li>

                  {/* Email */}
                  <li className="contact-info-item">
                    <div className="contact-info-item__icon contact-info-item__icon--email">
                      ✉️
                    </div>
                    <div className="contact-info-item__content">
                      <span className="contact-info-item__label">E-mail</span>
                      <a
                        href="mailto:infos@lencre.ci"
                        className="contact-info-item__value"
                        aria-label="Envoyer un e-mail à L'Encre"
                      >
                        infos@lencre.ci
                      </a>
                    </div>
                  </li>

                  {/* Adresse */}
                  <li className="contact-info-item">
                    <div className="contact-info-item__icon contact-info-item__icon--address">
                      📍
                    </div>
                    <div className="contact-info-item__content">
                      <span className="contact-info-item__label">Localisation</span>
                      <span className="contact-info-item__value contact-info-item__value--plain">
                        Abidjan, Côte d&apos;Ivoire
                      </span>
                    </div>
                  </li>
                </ul>

                {/* Boutons CTA rapides */}
                <div className="contact-cta-group">
                  <a
                    href="https://wa.me/2250777738988"
                    className="contact-cta-btn contact-cta-btn--whatsapp"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Écrire sur WhatsApp"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                    </svg>
                    Écrire sur WhatsApp
                  </a>
                  <a
                    href="mailto:infos@lencre.ci"
                    className="contact-cta-btn contact-cta-btn--email"
                    aria-label="Envoyer un e-mail"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
                    </svg>
                    Envoyer un e-mail
                  </a>
                </div>

                {/* Réseaux sociaux */}
                <div className="contact-socials-section">
                  <p className="contact-socials-title">Suivez-nous</p>
                  <div className="contact-socials-grid">
                    <a
                      href="https://www.facebook.com/lencre.ci"
                      className="contact-social-link contact-social-link--facebook"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Facebook L'Encre"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                      </svg>
                      Facebook
                    </a>
                    <a
                      href="https://www.tiktok.com/@lencre.ci"
                      className="contact-social-link contact-social-link--tiktok"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="TikTok L'Encre"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>
                      </svg>
                      TikTok
                    </a>
                    <a
                      href="https://twitter.com/lencre_ci"
                      className="contact-social-link contact-social-link--twitter"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="X / Twitter L'Encre"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                      </svg>
                      X / Twitter
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Colonne droite : Formulaire ── */}
            <div>
              <div className="contact-form-card">
                <h2 className="contact-card__title">Nous écrire</h2>

                {submitted ? (
                  <div className="contact-form__success">
                    <div className="contact-form__success-icon">✅</div>
                    <h3 className="contact-form__success-title">Message envoyé !</h3>
                    <p className="contact-form__success-text">
                      Merci pour votre message. Notre équipe vous répondra dans les plus brefs délais à l&apos;adresse <strong>{formData.email}</strong>.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit}>
                    <div className="contact-form__group">
                      <label htmlFor="contact-name" className="contact-form__label">Nom complet *</label>
                      <input
                        id="contact-name"
                        name="name"
                        type="text"
                        required
                        className="contact-form__input"
                        placeholder="Jean Kouamé"
                        value={formData.name}
                        onChange={handleChange}
                      />
                    </div>

                    <div className="contact-form__group">
                      <label htmlFor="contact-email" className="contact-form__label">Adresse e-mail *</label>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        required
                        className="contact-form__input"
                        placeholder="vous@exemple.com"
                        value={formData.email}
                        onChange={handleChange}
                      />
                    </div>

                    <div className="contact-form__group">
                      <label htmlFor="contact-subject" className="contact-form__label">Objet</label>
                      <select
                        id="contact-subject"
                        name="subject"
                        className="contact-form__select"
                        value={formData.subject}
                        onChange={handleChange}
                      >
                        <option value="">Sélectionner un objet</option>
                        <option value="information">Demande d&apos;information</option>
                        <option value="partenariat">Partenariat / Publicité</option>
                        <option value="presse">Accréditation presse</option>
                        <option value="signalement">Signalement / Correction</option>
                        <option value="autre">Autre</option>
                      </select>
                    </div>

                    <div className="contact-form__group">
                      <label htmlFor="contact-message" className="contact-form__label">Message *</label>
                      <textarea
                        id="contact-message"
                        name="message"
                        required
                        className="contact-form__textarea"
                        placeholder="Écrivez votre message ici..."
                        value={formData.message}
                        onChange={handleChange}
                      />
                    </div>

                    <button type="submit" className="contact-form__submit" disabled={submitting}>
                      {submitting ? '⏳ Envoi en cours...' : '📨 Envoyer le message'}
                    </button>
                  </form>
                )}
              </div>
            </div>

          </div>
        </div>
      </div>
    </>
  );
}
