'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import SubscribeModal from '@/components/SubscribeModal/SubscribeModal';
import { SOCIAL_LINKS } from '@/lib/constants';
import './Header.css';

const mainNav = [
  { label: 'Le griot', href: '/mon-griot' },
  { label: 'Eco et Politique', href: '/eco-politique' },
  { label: 'Etude et Emploi', href: '/etude-et-emploi' },
  { label: 'Société et Culture', href: '/societe-culture' },
  { label: 'Santé et Sport', href: '/sante-sport' },
  { label: 'Video et Audio', href: '/video-audio' },
];

function SocialIcons({ linkClassName }: { linkClassName: string }) {
  return (
    <>
      <a
        href={SOCIAL_LINKS.facebook}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Facebook de L'Encre"
        className={linkClassName}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      </a>
      <a
        href={SOCIAL_LINKS.tiktok}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="TikTok de L'Encre"
        className={linkClassName}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
        </svg>
      </a>
      <a
        href={SOCIAL_LINKS.youtube}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chaîne YouTube de L'Encre"
        className={linkClassName}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      </a>
      <a
        href={SOCIAL_LINKS.whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp de L'Encre"
        className={linkClassName}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
      </a>
    </>
  );
}

/**
 * Header Component — L'Encre
 */
export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSubscribeOpen, setIsSubscribeOpen] = useState(false);

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  // Verrouiller le défilement du corps quand le menu est ouvert
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  // Fermer le menu avec la touche Échap
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, []);

  return (
    <header className="header" role="banner">
      {/* Barre supérieure */}
      <div className="header__top">
        <div className="header__top-inner container">
          {/* Logo */}
          <Link href="/" className="header__logo" aria-label="L'Encre - Accueil">
            <Image src="/images/logo-encre.png" alt="L'Encre" width={180} height={50} className="header__logo-img" />
          </Link>

          {/* Recherche & Abonnement (Centre) */}
          <div className="header__center">
            <Link href="/recherche" className="header__search" aria-label="Rechercher">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </Link>
            <button
              className="header__subscribe-btn"
              onClick={() => setIsSubscribeOpen(true)}
            >
              S&apos;abonner
            </button>
          </div>

          {/* Réseaux sociaux + Burger */}
          <div className="header__actions">
            <div className="header__socials">
              <SocialIcons linkClassName="header__social-link" />
            </div>

            {/* Burger mobile */}
            <button
              className={`header__burger ${mobileMenuOpen ? 'header__burger--active' : ''}`}
              onClick={toggleMobileMenu}
              aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              aria-expanded={mobileMenuOpen}
            >
              <span></span>
              <span></span>
              <span></span>
            </button>
          </div>
        </div>
      </div>

      {/* Ligne rouge de séparation */}
      <div className="header__red-line"></div>

      {/* Navigation desktop */}
      <nav className="header__nav-primary" aria-label="Menu principal">
        <div className="header__nav-inner container">
          <div className="header__nav-links">
            {mainNav.map((item) => (
              <Link key={item.href} href={item.href} className="header__nav-link">
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </nav>

      {/* Navigation mobile (Drawer) */}
      <div
        className={`header__mobile-menu ${mobileMenuOpen ? 'header__mobile-menu--open' : ''}`}
        aria-hidden={!mobileMenuOpen}
      >
        <div className="header__mobile-menu-overlay" onClick={toggleMobileMenu}></div>
        <nav
          className="header__mobile-menu-panel"
          aria-label="Menu de navigation mobile"
          tabIndex={mobileMenuOpen ? 0 : -1}
        >
          <div className="header__mobile-header">
            <h3 className="header__mobile-title">Menu</h3>
            <button
              className="header__mobile-close"
              onClick={toggleMobileMenu}
              aria-label="Fermer le menu"
            >
              ✕
            </button>
          </div>
          <div className="header__mobile-section">
            {mainNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="header__mobile-link"
                onClick={toggleMobileMenu}
              >
                <span className="header__mobile-link-text">{item.label}</span>
                <svg className="header__mobile-link-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </Link>
            ))}
            <div className="header__mobile-footer">
              <div className="header__mobile-socials" aria-label="Réseaux sociaux de L'Encre">
                <SocialIcons linkClassName="header__social-link" />
              </div>
              <button
                className="header__mobile-subscribe"
                onClick={() => {
                  toggleMobileMenu();
                  setIsSubscribeOpen(true);
                }}
              >
                S&apos;abonner à L&apos;Encre
              </button>
            </div>
          </div>
        </nav>
      </div>

      {/* Modal d'abonnement */}
      <SubscribeModal
        isOpen={isSubscribeOpen}
        onClose={() => setIsSubscribeOpen(false)}
      />
    </header>
  );
}
