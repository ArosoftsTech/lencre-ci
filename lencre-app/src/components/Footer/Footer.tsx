"use client";

import Link from 'next/link';
import Image from 'next/image';
import './Footer.css';

/**
 * Footer Component — L'Encre
 * 
 * Fond blanc avec 4 colonnes (logo/description, rubriques, à propos, newsletter/réseaux sociaux).
 */
export default function Footer() {
  const currentYear = new Date().getFullYear();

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
              L'information comme source de liberté par les journalistes ivoiriens. L'actualité qui fait avancer la Côte d'Ivoire en un seul endroit.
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
              <li><Link href="/mentions-legales" className="footer__link">Mentions légales</Link></li>
              <li><Link href="/confidentialite" className="footer__link">Politique de confidentialité</Link></li>
            </ul>
          </div>

          {/* Colonne 4: Newsletter & Réseaux */}
          <div className="footer__col">
            <h3 className="footer__col-title">Newsletter</h3>
            <p className="footer__newsletter-desc">
              Abonnez-vous à notre newsletter pour ne rien rater.
            </p>
            <form className="footer__newsletter-form" onSubmit={(e) => e.preventDefault()}>
              <input type="email" placeholder="Adresse e-mail" required className="footer__input" />
              <button type="submit" className="footer__btn">S'inscrire</button>
            </form>
            
            <div className="footer__socials">
              <a href="https://www.facebook.com/lencre.ci" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="footer__social-link">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
              </a>
              <a href="https://www.tiktok.com/@lencre.ci" target="_blank" rel="noopener noreferrer" aria-label="TikTok" className="footer__social-link">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>
                </svg>
              </a>
              <a href="https://twitter.com/lencre_ci" target="_blank" rel="noopener noreferrer" aria-label="X / Twitter" className="footer__social-link">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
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
