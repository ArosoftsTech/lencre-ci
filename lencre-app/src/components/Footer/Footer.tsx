'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { subscribeToNewsletter } from '@/lib/api';
import { SOCIAL_LINKS } from '@/lib/constants';
import './Footer.css';

/**
 * Footer Component — L'Encre
 *
 * Fond blanc avec 4 colonnes (logo/description, rubriques, à propos, newsletter/réseaux sociaux).
 */
export default function Footer() {
  const currentYear = new Date().getFullYear();
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setFeedback({ type: 'error', text: 'Veuillez saisir une adresse e-mail valide.' });
      return;
    }

    setLoading(true);
    setFeedback(null);

    try {
      const { ok, data } = await subscribeToNewsletter({
        email: trimmed,
        website,
      });

      if (!ok) {
        setFeedback({
          type: 'error',
          text: data.error || data.message || "Impossible d'enregistrer votre inscription.",
        });
      } else if (data.already_subscribed) {
        setFeedback({
          type: 'info',
          text: data.message || 'Cette adresse e-mail est déjà inscrite à notre newsletter.',
        });
      } else {
        setFeedback({
          type: data.email_sent === false ? 'info' : 'success',
          text:
            data.message ||
            'Merci, votre abonnement est enregistré. Un e-mail de confirmation vient de vous être envoyé.',
        });
        setEmail('');
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'Erreur de connexion au serveur. Veuillez réessayer dans un instant.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <footer className="footer" role="contentinfo">
      <div className="footer__container container">
        <div className="footer__grid">
          {/* Colonne 1: Logo & Description */}
          <div className="footer__col">
            <Link href="/" className="footer__logo" aria-label="L'Encre - Accueil">
              <Image src="/images/logo-encre.png" alt="L'Encre" width={180} height={54} className="footer__logo-img" />
            </Link>
            <p className="footer__description">
              L&apos;information comme source de liberté par les journalistes ivoiriens. L&apos;actualité qui fait avancer la Côte d&apos;Ivoire en un seul endroit.
            </p>
          </div>

          {/* Colonne 2: Rubriques */}
          <div className="footer__col">
            <h3 className="footer__col-title">Rubriques</h3>
            <ul className="footer__menu">
              <li><Link href="/mon-griot" className="footer__link">Le griot</Link></li>
              <li><Link href="/eco-politique" className="footer__link">Eco et Politique</Link></li>
              <li><Link href="/societe-culture" className="footer__link">Société et Culture</Link></li>
              <li><Link href="/sante-sport" className="footer__link">Santé et Sport</Link></li>
              <li><Link href="/video-audio" className="footer__link">Video et Audio</Link></li>
            </ul>
          </div>

          {/* Colonne 3: À propos */}
          <div className="footer__col">
            <h3 className="footer__col-title">À propos</h3>
            <ul className="footer__menu">
              <li><Link href="/contact" className="footer__link">Nous contacter</Link></li>
              <li><Link href="/confidentialite" className="footer__link">Politique de confidentialité</Link></li>
            </ul>
          </div>

          {/* Colonne 4: Newsletter & Réseaux */}
          <div className="footer__col">
            <h3 className="footer__col-title">Newsletter</h3>
            <p className="footer__newsletter-desc">
              Abonnez-vous à notre newsletter pour ne rien rater.
            </p>
            <form className="footer__newsletter-form" onSubmit={handleSubscribe} noValidate>
              {/* Champ piège anti-spam */}
              <input
                type="text"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="footer__hp"
              />
              <input
                type="email"
                placeholder="Adresse e-mail"
                aria-label="Adresse e-mail pour la newsletter"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
                className="footer__input"
              />
              <button type="submit" className="footer__btn" disabled={loading}>
                {loading ? 'Inscription...' : "S'inscrire"}
              </button>
              {feedback && (
                <p
                  role="status"
                  aria-live="polite"
                  className={`footer__feedback footer__feedback--${feedback.type}`}
                >
                  {feedback.text}
                </p>
              )}
            </form>

            <div className="footer__socials">
              <a
                href={SOCIAL_LINKS.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook de L'Encre"
                className="footer__social-link"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
              </a>
              <a
                href={SOCIAL_LINKS.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok de L'Encre"
                className="footer__social-link"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
                </svg>
              </a>
              <a
                href={SOCIAL_LINKS.youtube}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chaîne YouTube de L'Encre"
                className="footer__social-link"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>
              <a
                href={SOCIAL_LINKS.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp de L'Encre"
                className="footer__social-link"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="footer__bottom">
          <p className="footer__copyright">
            © {currentYear} Lencre.ci - Tous droits réservés.
          </p>
        </div>
      </div>
    </footer>
  );
}
