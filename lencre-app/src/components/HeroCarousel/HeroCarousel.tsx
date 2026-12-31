'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { HOME_SLIDESHOW_MAX } from '@/lib/constants';
import './HeroCarousel.css';

interface HeroSlide {
  id: number;
  title: string;
  excerpt: string;
  slug: string;
  featured_image: string;
  author: { name: string };
  category: { name: string; slug: string; color_code: string };
  published_at?: string;
  created_at: string;
}

interface TrendItem {
  id: number;
  title: string;
  slug: string;
  featured_image: string;
  category: { name: string; slug: string };
  published_at?: string;
  created_at?: string;
}

interface HeroCarouselProps {
  slides: HeroSlide[];
  trends: TrendItem[];
  essentielDate?: string;
}

function formatAbidjanTime(dateInput?: string): string {
  const date = new Date(dateInput || new Date().toISOString());
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Africa/Abidjan',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

function getTodayAbidjanDayMonth(): string {
  const parts = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Africa/Abidjan',
    day: '2-digit',
    month: '2-digit',
  }).formatToParts(new Date());
  const day = parts.find((p) => p.type === 'day')?.value || '01';
  const month = parts.find((p) => p.type === 'month')?.value || '01';
  return `${day}/${month}`;
}

export default function HeroCarousel({ slides, trends, essentielDate }: HeroCarouselProps) {
  const visibleSlides = slides.slice(0, HOME_SLIDESHOW_MAX);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const totalSlides = visibleSlides.length;

  const goToSlide = useCallback((index: number) => {
    setActiveIndex(index);
  }, []);

  const nextSlide = useCallback(() => {
    if (totalSlides <= 1) return;
    setActiveIndex((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const prevSlide = useCallback(() => {
    if (totalSlides <= 1) return;
    setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  // Auto-advance every 5 seconds
  useEffect(() => {
    if (isPaused || totalSlides <= 1) return;
    const timer = setInterval(nextSlide, 5000);
    return () => clearInterval(timer);
  }, [isPaused, nextSlide, totalSlides]);

  // Reset activeIndex if slides shrink
  useEffect(() => {
    if (activeIndex >= totalSlides && totalSlides > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, totalSlides]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || totalSlides <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const deltaX = endX - touchStartX.current;
    touchStartX.current = null;

    if (Math.abs(deltaX) >= 40) {
      if (deltaX < 0) {
        nextSlide();
      } else {
        prevSlide();
      }
    }
  };

  const currentSlide = visibleSlides[activeIndex];
  if (!currentSlide) return null;

  // Elapsed time
  const publishDate = new Date(currentSlide.published_at || currentSlide.created_at);
  const elapsed = Math.max(0, Date.now() - publishDate.getTime());
  const hours = Math.floor(elapsed / (1000 * 60 * 60));
  const timeAgo = hours < 1 ? "Il y a moins d'1 heure" : hours < 24 ? `Il y a ${hours}h` : `Il y a ${Math.floor(hours / 24)}j`;

  const displayDate = essentielDate || getTodayAbidjanDayMonth();

  return (
    <section className="hero-carousel" aria-label="À la une">
      <div className="container">
        <div className="hero-carousel__grid">
          {/* ====== Slider principal ====== */}
          <div
            className="hero-carousel__main"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onFocus={() => setIsPaused(true)}
            onBlur={() => setIsPaused(false)}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            role="region"
            aria-roledescription="diaporama"
            aria-label="À la une"
          >
            {visibleSlides.map((slide, index) => (
              <Link
                key={slide.id}
                href={`/${slide.category.slug}/${slide.slug}`}
                className={`hero-carousel__slide ${index === activeIndex ? 'hero-carousel__slide--active' : ''}`}
                aria-hidden={index !== activeIndex}
                tabIndex={index === activeIndex ? 0 : -1}
              >
                <Image
                  src={slide.featured_image}
                  alt={slide.title}
                  fill
                  className="hero-carousel__slide-img"
                  style={{ objectFit: 'cover' }}
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  priority={index === 0}
                  loading={index === 0 ? undefined : 'lazy'}
                />
                <div className="hero-carousel__slide-overlay"></div>
                <div className="hero-carousel__slide-content">
                  <span className="hero-carousel__badge">
                    {slide.category.name.toUpperCase()}
                  </span>
                  <h2 className="hero-carousel__slide-title">{slide.title}</h2>
                  <p className="hero-carousel__slide-excerpt">{slide.excerpt}</p>
                  <div className="hero-carousel__slide-meta">
                    Par {slide.author.name} • {timeAgo}
                  </div>
                </div>
              </Link>
            ))}

            {/* Flèches Précédent / Suivant */}
            {totalSlides > 1 && (
              <>
                <button
                  type="button"
                  className="hero-carousel__nav hero-carousel__nav--prev"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    prevSlide();
                  }}
                  aria-label="Article précédent"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="15 18 9 12 15 6" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="hero-carousel__nav hero-carousel__nav--next"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    nextSlide();
                  }}
                  aria-label="Article suivant"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              </>
            )}

            {/* Indicateurs de progression (points/barres) */}
            <div className="hero-carousel__indicators" role="tablist" aria-label="Sélectionner une diapositive">
              {visibleSlides.map((slide, index) => (
                <button
                  key={slide.id}
                  type="button"
                  className={`hero-carousel__indicator ${index === activeIndex ? 'hero-carousel__indicator--active' : ''}`}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    goToSlide(index);
                  }}
                  aria-label={`Diapositive ${index + 1} sur ${totalSlides}`}
                  aria-selected={index === activeIndex}
                  role="tab"
                >
                  <span className="hero-carousel__indicator-fill"></span>
                </button>
              ))}
            </div>

            {/* Compteur de slide */}
            <div className="hero-carousel__counter">
              <span className="hero-carousel__counter-current">{String(activeIndex + 1).padStart(2, '0')}</span>
              <span className="hero-carousel__counter-sep">/</span>
              <span className="hero-carousel__counter-total">{String(totalSlides).padStart(2, '0')}</span>
            </div>
          </div>

          {/* ====== Sidebar "Essentiel de l'actu" (Timeline du jour Africa/Abidjan) ====== */}
          <aside className="hero-carousel__sidebar">
            <div className="hero-carousel__sidebar-header">
              <h3>Essentiel de l&apos;actu</h3>
              <span className="hero-carousel__sidebar-date" aria-label={`Date du jour : ${displayDate}`}>
                {displayDate}
              </span>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="hero-carousel__header-arrow">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </div>
            <ul className="hero-carousel__trend-list">
              {trends.slice(0, 4).map((trend) => {
                const time = formatAbidjanTime(trend.published_at || trend.created_at);

                return (
                  <li key={trend.id} className="hero-carousel__trend-item">
                    <Link href={`/${trend.category?.slug || 'actualite'}/${trend.slug}`} className="hero-carousel__trend-link">
                      <div className="hero-carousel__trend-badge">
                        {time}
                      </div>
                      <div className="hero-carousel__trend-info">
                        <h4 className="hero-carousel__trend-title">{trend.title}</h4>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}
