'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Pause,
  Play,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { resolveUniversityContent } from '../lib/cmsDefaults';
import { gsap, prefersReducedMotion } from '../lib/gsap';
import {
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  parseYouTubeVideoId,
} from '../lib/media';
import { getAlternatingEventCardTheme } from '../lib/cardTheme';
import type { AppRoute } from '../lib/routes';
import { BreakingNewsTicker } from './BreakingNewsTicker';
import { CampusMapSection } from './CampusMapSection';
import { EditTriggerButton } from './EditTriggerButton';
import { MotionCard, MotionReveal } from './MotionPrimitives';
import {
  HeroSummarySkeleton,
  MediaGridSkeleton,
  NoticeListSkeleton,
} from './PustSkeletons';
import { ResilientImage } from './ResilientImage';
import { ScrollableFilterBar } from './ScrollableFilterBar';
import type {
  AboutContentRecord,
  BannerSlideRecord,
  GalleryItemRecord,
  NoticeRecord,
  PublicationRecord,
  UniversityProfile,
  ViceChancellorRecord,
} from '../types/pust';

interface HomePageProps {
  bannerSlides?: BannerSlideRecord[];
  profile: UniversityProfile | null;
  aboutSections: AboutContentRecord[];
  vcProfiles: ViceChancellorRecord[];
  galleryItems: GalleryItemRecord[];
  publications: PublicationRecord[];
  notices: NoticeRecord[];
  loadingData?: boolean;
  dataError?: string | null;
  onRetry?: () => void;
  onNavigate: (route: AppRoute | string) => void;
  onSelectNotice: (notice: NoticeRecord) => void;
}

const NEWS_EVENT_CATS: Array<'All' | GalleryItemRecord['category']> = [
  'All',
  'Convocation',
  'Academic Event',
  'Festival',
  'Campus Life',
];

const NOTICE_CATS: Array<'All' | NoticeRecord['category']> = [
  'All',
  'Admission',
  'Examination',
  'Academic',
  'General',
];

export function HomePage({
  bannerSlides = [],
  profile,
  aboutSections,
  vcProfiles,
  galleryItems,
  publications,
  notices,
  loadingData = false,
  dataError = null,
  onRetry,
  onSelectNotice,
}: HomePageProps) {
  const resolved = useMemo(
    () => (profile ? resolveUniversityContent(profile) : null),
    [profile]
  );
  const institutionalLinksEyebrow = resolved?.institutionalLinksEyebrow ?? '';
  const institutionalLinksHeading = resolved?.institutionalLinksHeading ?? '';
  const institutionalLinks = resolved?.institutionalLinks ?? [];
  const upcomingSeminars = resolved?.upcomingSeminars ?? [];
  const [showPreviousVcs, setShowPreviousVcs] = useState(false);
  const [showFullVcMessage, setShowFullVcMessage] = useState(false);
  const [noticeCategory, setNoticeCategory] =
    useState<'All' | NoticeRecord['category']>('All');
  const [pubDeptFilter, setPubDeptFilter] = useState<string>('ALL');
  const [eventCategory, setEventCategory] =
    useState<'All' | GalleryItemRecord['category']>('All');
  const [activeMedia, setActiveMedia] = useState<GalleryItemRecord | null>(null);

  const slides = bannerSlides;

  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [bannerPaused, setBannerPaused] = useState(false);
  const [bannerUserPaused, setBannerUserPaused] = useState(false);
  const [fullViewSlide, setFullViewSlide] = useState<BannerSlideRecord | null>(null);

  const bannerStageRef = useRef<HTMLDivElement>(null);
  const prevSlideIdxRef = useRef(activeSlideIdx);
  const bannerSwipeRef = useRef<{ x: number; y: number } | null>(null);
  const lightboxSwipeRef = useRef<{ x: number; y: number } | null>(null);
  const mediaCloseRef = useRef<HTMLButtonElement>(null);
  const lightboxCloseRef = useRef<HTMLButtonElement>(null);
  const modalReturnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setActiveSlideIdx((prev) => (prev >= slides.length ? 0 : prev));
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1 || bannerPaused || bannerUserPaused || fullViewSlide) return;
    if (prefersReducedMotion()) return;
    const timer = window.setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [slides.length, bannerPaused, bannerUserPaused, fullViewSlide]);

  // GSAP subtle zoom-settle on banner slide transition
  useEffect(() => {
    if (prevSlideIdxRef.current === activeSlideIdx) return;
    prevSlideIdxRef.current = activeSlideIdx;
    const stage = bannerStageRef.current;
    if (!stage || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        stage,
        { scale: 1.03 },
        { scale: 1, duration: 0.7, ease: 'power2.out', clearProps: 'transform' }
      );
    }, bannerStageRef);

    return () => ctx.revert();
  }, [activeSlideIdx]);

  const currentSlide = slides[activeSlideIdx] || slides[0] || null;

  useEffect(() => {
    if (!activeMedia && !fullViewSlide) return;
    modalReturnFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const frame = window.requestAnimationFrame(() => {
      if (fullViewSlide) {
        lightboxCloseRef.current?.focus();
      } else if (activeMedia) {
        mediaCloseRef.current?.focus();
      }
    });
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (fullViewSlide) setFullViewSlide(null);
        if (activeMedia) setActiveMedia(null);
        return;
      }
      if (fullViewSlide && slides.length > 1) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          const idx = slides.findIndex((s) => s.id === fullViewSlide.id);
          const nextIdx = idx >= 0 ? (idx + 1) % slides.length : 0;
          setFullViewSlide(slides[nextIdx]);
          setActiveSlideIdx(nextIdx);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          const idx = slides.findIndex((s) => s.id === fullViewSlide.id);
          const prevIdx = idx >= 0 ? (idx - 1 + slides.length) % slides.length : 0;
          setFullViewSlide(slides[prevIdx]);
          setActiveSlideIdx(prevIdx);
        }
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown);
      modalReturnFocusRef.current?.focus();
    };
  }, [activeMedia, fullViewSlide, slides]);

  const filteredNotices =
    noticeCategory === 'All'
      ? notices
      : notices.filter((n) => n.category === noticeCategory);
  const featuredNotices = filteredNotices.slice(0, 4);

  const currentVc = vcProfiles.find((v) => v.isCurrent) || vcProfiles[0] || null;
  const previousVcs = vcProfiles
    .filter((v) => !v.isCurrent)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const ourUniversity =
    aboutSections.find((s) => s.slug === 'our-university') || aboutSections[0] || null;

  const pubDeptFilters = useMemo(
    () => ['ALL', ...Array.from(new Set(publications.map((p) => p.departmentCode)))],
    [publications]
  );

  const visiblePublications = useMemo(() => {
    const list =
      pubDeptFilter === 'ALL'
        ? publications
        : publications.filter((p) => p.departmentCode === pubDeptFilter);
    return list.slice(0, 4);
  }, [publications, pubDeptFilter]);

  const visibleEvents =
    eventCategory === 'All'
      ? galleryItems
      : galleryItems.filter((g) => g.category === eventCategory);

  const vcParagraphs = (currentVc?.message || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const vcClosingLine =
    vcParagraphs.length > 1 && vcParagraphs[vcParagraphs.length - 1].startsWith('Long Live')
      ? vcParagraphs[vcParagraphs.length - 1]
      : null;
  const vcBodyParagraphs = vcClosingLine ? vcParagraphs.slice(0, -1) : vcParagraphs;

  return (
    <main className="flex-1 bg-[var(--app-bg)]">
      {dataError && (
        <div className="bg-[var(--app-danger-bg)] border-b border-[var(--app-danger-border)] py-3">
          <div className="pust-container flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--app-danger-text)]">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[var(--app-danger)] shrink-0" />
              <span>{dataError}</span>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold bg-[var(--app-surface)] border border-[var(--app-danger-border)] text-[var(--app-danger-text)] hover:brightness-95 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry
              </button>
            )}
          </div>
        </div>
      )}

      <BreakingNewsTicker
        notices={notices}
        galleryItems={galleryItems}
        seminars={upcomingSeminars}
        loading={loadingData}
        onSelectNotice={onSelectNotice}
        onSelectEvent={(item) => setActiveMedia(item)}
      />

      {/* 1. Full-Width Banner & Institutional Hero */}
      <section
        id="banner"
        className="editable-region relative bg-[var(--app-bg)] border-b border-[var(--app-border)] scroll-mt-28 overflow-x-clip"
      >
        {/* Ambient Layered Atmospheric Spotlights Behind Hero */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[440px] sm:h-[580px] overflow-hidden"
        >
          <div className="absolute -top-28 left-1/4 w-[420px] h-[340px] rounded-full bg-[var(--app-chip-emerald-bg)]/55 blur-3xl opacity-75" />
          <div className="absolute -top-20 right-1/4 w-[380px] h-[320px] rounded-full bg-[var(--app-chip-cerulean-bg)]/50 blur-3xl opacity-70" />
          <div className="absolute top-16 left-1/2 -translate-x-1/2 w-[320px] h-[240px] rounded-full bg-[var(--app-chip-gold-bg)]/35 blur-3xl opacity-60" />
        </div>

        {/* Page-Aligned Full-Width Campus Banner Carousel */}
        <div
          className="relative z-10 pust-container pt-3 sm:pt-7"
          onMouseEnter={() => setBannerPaused(true)}
          onMouseLeave={() => setBannerPaused(false)}
          onFocusCapture={() => setBannerPaused(true)}
          onBlurCapture={() => setBannerPaused(false)}
        >
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label="University campus highlights"
            onKeyDown={(e) => {
              if (slides.length <= 1) return;
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                setActiveSlideIdx((prev) => (prev + 1) % slides.length);
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                setActiveSlideIdx((prev) => (prev - 1 + slides.length) % slides.length);
              }
            }}
            onTouchStart={(e) => {
              setBannerPaused(true);
              if (e.touches.length === 1) {
                bannerSwipeRef.current = {
                  x: e.touches[0].clientX,
                  y: e.touches[0].clientY,
                };
              }
            }}
            onTouchCancel={() => {
              bannerSwipeRef.current = null;
              setBannerPaused(false);
            }}
            onTouchEnd={(e) => {
              const start = bannerSwipeRef.current;
              bannerSwipeRef.current = null;
              setBannerPaused(false);
              if (!start || slides.length <= 1 || e.changedTouches.length === 0) return;
              const dx = e.changedTouches[0].clientX - start.x;
              const dy = e.changedTouches[0].clientY - start.y;
              if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.1) {
                setActiveSlideIdx((prev) =>
                  dx < 0 ? (prev + 1) % slides.length : (prev - 1 + slides.length) % slides.length
                );
              }
            }}
            className="group relative w-full aspect-[16/10] min-h-[215px] sm:aspect-auto sm:h-[320px] md:h-[400px] lg:h-[480px] xl:h-[520px] 2xl:h-[540px] overflow-hidden rounded-2xl border border-[var(--app-border-strong)]/80 ring-1 ring-inset ring-white/15 bg-slate-900 shadow-[var(--app-shadow-lg)] touch-pan-y select-none"
          >
            {loadingData && !currentSlide ? (
              <div className="w-full h-full bg-[var(--app-surface-2)]" />
            ) : currentSlide ? (
              <>
                <AnimatePresence initial={false}>
                  <motion.div
                    key={currentSlide.id}
                    initial={{ opacity: 0.4 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0.4 }}
                    transition={{ duration: 0.18 }}
                    className="absolute inset-0 w-full h-full"
                  >
                    <div ref={bannerStageRef} className="w-full h-full">
                      <ResilientImage
                        src={currentSlide.imageUrl}
                        alt={
                          currentSlide.alt ||
                          currentSlide.caption ||
                          'Pabna University of Science and Technology campus banner'
                        }
                        containerClassName="w-full h-full"
                        frameClassName="bg-slate-900"
                        className="w-full h-full object-cover"
                        priority
                      />
                    </div>
                  </motion.div>
                </AnimatePresence>

                <div className="absolute inset-x-0 top-0 z-10 px-3 sm:px-6 pt-3 sm:pt-4 flex items-center justify-between gap-3 pointer-events-none">
                  <div className="pointer-events-auto">
                    <EditTriggerButton
                      target={{ kind: 'banner', slideId: currentSlide.id }}
                      label="Edit Banner"
                      variant="overlay"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setFullViewSlide(currentSlide)}
                    aria-label={`View full image: ${currentSlide.caption}`}
                    className="pointer-events-auto ml-auto inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-xl sm:rounded-lg bg-slate-950/75 backdrop-blur-md text-white text-[11px] sm:text-xs font-medium border border-white/20 shadow-md opacity-95 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 hover:bg-slate-950 active:scale-95 transition-all duration-150 cursor-pointer whitespace-nowrap"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span className="hidden min-[360px]:inline">View Full</span>
                  </button>
                </div>

                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-transparent pt-12 pb-3.5 px-3.5 sm:pt-16 sm:pb-4.5 sm:px-6 text-white">
                  <div className="flex items-end justify-between gap-3">
                    <p className="text-xs sm:text-sm md:text-base font-serif italic text-white leading-snug line-clamp-2 text-left drop-shadow-xs max-w-3xl pointer-events-none">
                      {currentSlide.caption}
                    </p>
                    {slides.length > 1 && (
                      <div
                        className="flex items-center gap-2.5 sm:gap-3 shrink-0"
                        aria-label="Banner slide controls"
                      >
                        <div className="hidden sm:flex items-center gap-1">
                          {slides.map((s, idx) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => setActiveSlideIdx(idx)}
                              aria-label={`View slide ${idx + 1}: ${s.caption}`}
                              aria-current={idx === activeSlideIdx ? 'true' : undefined}
                              className="py-1.5 px-0.5 inline-flex items-center justify-center cursor-pointer group/dot"
                            >
                              <span
                                className={`block h-1.5 rounded-xs transition-all ${
                                  idx === activeSlideIdx
                                    ? 'w-7 bg-amber-300'
                                    : 'w-3 bg-white/40 group-hover/dot:bg-white/75'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                        <span className="font-mono text-[11px] font-semibold tabular-nums text-amber-200 shrink-0 pointer-events-none">
                          {String(activeSlideIdx + 1).padStart(2, '0')} /{' '}
                          {String(slides.length).padStart(2, '0')}
                        </span>
                        <button
                          type="button"
                          onClick={() => setBannerUserPaused((p) => !p)}
                          aria-pressed={bannerUserPaused}
                          aria-label={bannerUserPaused ? 'Resume campus banner slideshow' : 'Pause campus banner slideshow'}
                          title={bannerUserPaused ? 'Resume slideshow' : 'Pause slideshow'}
                          className="hidden sm:inline-flex w-7 h-7 min-w-[28px] min-h-[28px] items-center justify-center rounded-md bg-white/10 hover:bg-white/20 border border-white/20 text-white transition-colors cursor-pointer shrink-0"
                        >
                          {bannerUserPaused ? (
                            <Play className="w-3 h-3" />
                          ) : (
                            <Pause className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {slides.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)
                      }
                      aria-label="Previous banner slide"
                      className="hidden sm:inline-flex absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 items-center justify-center rounded-xl bg-slate-950/75 backdrop-blur-md border border-white/15 text-white hover:bg-slate-950/95 active:scale-95 opacity-90 lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100 transition-all duration-200 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSlideIdx((prev) => (prev + 1) % slides.length)}
                      aria-label="Next banner slide"
                      className="hidden sm:inline-flex absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 items-center justify-center rounded-xl bg-slate-950/75 backdrop-blur-md border border-white/15 text-white hover:bg-slate-950/95 active:scale-95 opacity-90 lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100 transition-all duration-200 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </>
            ) : (
              <div className="relative w-full h-full">
                <ResilientImage
                  src=""
                  alt="No banner slides published"
                  containerClassName="w-full h-full"
                  className="w-full h-full"
                />
                <EditTriggerButton
                  target={{ kind: 'banner' }}
                  label="Add Banner Slide"
                  icon="add"
                  variant="overlay"
                  className="absolute top-4 left-4 z-10"
                />
              </div>
            )}
          </div>
        </div>

        {/* University Headline, CTAs & Operational Utility Ribbon */}
        <div className="relative z-10 pust-container pt-4 pb-6 sm:pt-11 sm:pb-14">
          <div className="space-y-4 sm:space-y-6 text-center max-w-5xl mx-auto">
            {loadingData && !profile ? (
              <HeroSummarySkeleton />
            ) : profile ? (
              <div className="space-y-3 sm:space-y-4">
                <div
                  data-gsap-hero
                  className="flex flex-wrap items-center justify-center gap-3"
                >
                  <p className="text-xs font-semibold tracking-[0.08em] text-[var(--app-accent-text)]">
                    {profile.heroEyebrow ||
                      (profile.convocationDate
                        ? `Rajapur, Pabna-6600 · First Convocation: ${profile.convocationDate}`
                        : 'Rajapur, Pabna-6600')}
                  </p>
                  <EditTriggerButton
                    target={{ kind: 'hero-profile' }}
                    label="Edit Hero & Stats"
                    variant="compact"
                  />
                </div>
                <h1
                  data-gsap-hero
                  className="font-serif text-fluid-hero font-semibold tracking-tight text-[var(--app-text)] max-w-5xl mx-auto"
                >
                  {profile.heroTitle}
                </h1>
                {profile.heroSubtitle && (
                  <p
                    data-gsap-hero
                    className="text-fluid-lead text-[var(--app-text-secondary)] max-w-4xl mx-auto line-clamp-2 sm:line-clamp-none"
                  >
                    {profile.heroSubtitle}
                  </p>
                )}
              </div>
            ) : (
              <div className="p-6 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] space-y-2 text-center">
                <h1 className="font-serif text-fluid-h2 font-semibold text-[var(--app-text)]">
                  Pabna University of Science and Technology
                </h1>
                <p className="text-fluid-body text-[var(--app-text-secondary)]">
                  University profile summary is currently unavailable.
                </p>
              </div>
            )}

            <div
              data-gsap-hero
              className="grid grid-cols-2 sm:flex sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-2 sm:gap-3 pt-0.5 max-w-md sm:max-w-none mx-auto"
            >
              <Link
                href="/dashboard"
                className="group col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-2 min-h-[46px] sm:min-h-[44px] px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-lg text-sm font-semibold btn-primary-sheen active:scale-[0.99] transition-all duration-200 sm:whitespace-nowrap shrink-0"
              >
                <span>Open Digital Campus Dashboard</span>
                <ArrowRight className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/academics/departments"
                className="inline-flex items-center justify-center text-center min-h-[46px] sm:min-h-[44px] px-2.5 sm:px-5 py-2 sm:py-3 rounded-xl sm:rounded-lg text-xs sm:text-sm font-semibold border border-[var(--app-chip-cerulean-border)] bg-[var(--app-chip-cerulean-bg)]/65 text-[var(--app-chip-cerulean-fg)] hover:bg-[var(--app-chip-cerulean-bg)] active:scale-[0.99] transition-all leading-tight sm:whitespace-nowrap shrink-0"
              >
                {profile?.departmentsCount
                  ? `Explore ${profile.departmentsCount} Depts`
                  : 'Departments'}
              </Link>
              <Link
                href="/verify"
                className="group inline-flex items-center justify-center text-center min-h-[46px] sm:min-h-[44px] gap-1.5 px-2.5 sm:px-4 py-2 sm:py-3 rounded-xl sm:rounded-lg text-xs sm:text-sm font-semibold border border-[var(--app-chip-gold-border)]/80 bg-[var(--app-chip-gold-bg)]/55 text-[var(--app-chip-gold-fg)] hover:bg-[var(--app-chip-gold-bg)] active:scale-[0.99] transition-all leading-tight sm:whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-4 h-4 text-[var(--app-chip-gold-fg)] shrink-0" />
                <span>Verify Document</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-70 group-hover:opacity-100 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </div>
          </div>

          {/* Operational Utility Ribbon (Multi-Hue Institutional Fact Strip) */}
          {profile && (
            <MotionReveal distance={22} delay={0.04}>
              <dl className="mt-5 sm:mt-9 grid grid-cols-2 lg:grid-cols-4 gap-px bg-[var(--app-border)] rounded-2xl border border-[var(--app-border)] shadow-[var(--app-shadow)] overflow-hidden">
                <div className="border-t-2 border-t-[var(--app-chip-emerald-border)] bg-[var(--app-surface)] bg-gradient-to-br from-[var(--app-chip-emerald-bg)]/52 via-[var(--app-surface)] to-[var(--app-surface)] px-3.5 py-3 sm:px-5 sm:py-4 flex flex-col gap-0.5 sm:gap-1">
                  <dt className="text-[11px] sm:text-xs font-medium text-[var(--app-text-muted)]">
                    Established
                  </dt>
                  <dd className="font-mono tabular-nums text-xs sm:text-sm font-semibold text-[var(--app-chip-emerald-fg)]">
                    {profile.establishedYear} · Act No. 43 of 2001
                  </dd>
                </div>
                <div className="border-t-2 border-t-[var(--app-chip-cerulean-border)] bg-[var(--app-surface)] bg-gradient-to-br from-[var(--app-chip-cerulean-bg)]/52 via-[var(--app-surface)] to-[var(--app-surface)] px-3.5 py-3 sm:px-5 sm:py-4 flex flex-col gap-0.5 sm:gap-1">
                  <dt className="text-[11px] sm:text-xs font-medium text-[var(--app-text-muted)]">
                    Academic Scope
                  </dt>
                  <dd className="font-mono tabular-nums text-xs sm:text-sm font-semibold text-[var(--app-chip-cerulean-fg)]">
                    {profile.facultiesCount} Faculties · {profile.departmentsCount} Departments
                  </dd>
                </div>
                <div className="border-t-2 border-t-[var(--app-chip-violet-border)] bg-[var(--app-surface)] bg-gradient-to-br from-[var(--app-chip-violet-bg)]/52 via-[var(--app-surface)] to-[var(--app-surface)] px-3.5 py-3 sm:px-5 sm:py-4 flex flex-col gap-0.5 sm:gap-1">
                  <dt className="text-[11px] sm:text-xs font-medium text-[var(--app-text-muted)]">
                    Campus Community
                  </dt>
                  <dd className="font-mono tabular-nums text-xs sm:text-sm font-semibold text-[var(--app-chip-violet-fg)]">
                    {profile.facultyMembersCount} Faculty · ~{profile.studentsCount.toLocaleString('en-US')} Students
                  </dd>
                </div>
                <div className="border-t-2 border-t-[var(--app-chip-gold-border)] bg-[var(--app-surface)] bg-gradient-to-br from-[var(--app-chip-gold-bg)]/58 via-[var(--app-surface)] to-[var(--app-surface)] px-3.5 py-3 sm:px-5 sm:py-4 flex flex-col gap-0.5 sm:gap-1">
                  <dt className="text-[11px] sm:text-xs font-medium text-[var(--app-text-muted)]">
                    {profile.convocationDate ? 'First Convocation' : 'University Campus'}
                  </dt>
                  <dd className="font-mono tabular-nums text-xs sm:text-sm font-semibold text-[var(--app-chip-gold-fg)]">
                    {profile.convocationDate
                      ? `${profile.convocationDate} · Rajapur`
                      : 'Rajapur, Pabna-6600'}
                  </dd>
                </div>
              </dl>
            </MotionReveal>
          )}
        </div>
      </section>

      {/* 2. Notice Board & Digital Services Directory (Immediate Service After Hero) */}
      <section
        id="notice-board"
        className="bg-[var(--app-surface)] border-b border-[var(--app-border)] py-8 sm:py-12 lg:py-14 scroll-mt-28"
      >
        <div className="pust-container grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          <div className="lg:col-span-8 editable-region space-y-5 min-w-0">
            <MotionReveal>
              <div className="space-y-4">
                <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4">
                  <div>
                    <p className="text-xs font-semibold tracking-wide text-[var(--app-accent-text)]">
                      Notice Board
                    </p>
                    <h2 className="font-serif text-fluid-h2 font-semibold text-[var(--app-text)] mt-1">
                      Recent University Circulars
                    </h2>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <EditTriggerButton
                      target={{ kind: 'notice', notice: null }}
                      label="Add Notice"
                      icon="add"
                      variant="compact"
                    />
                    <Link
                      href="/notices"
                      className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--app-accent-text)] hover:underline whitespace-nowrap shrink-0"
                    >
                      All Notices
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[var(--app-accent)]/60 via-[var(--app-info)]/35 to-[var(--app-border)]/40"
                  />
                </div>

                <ScrollableFilterBar
                  variant="tray"
                  role="group"
                  aria-label="Filter circulars by category"
                  className="p-1 rounded-lg bg-[var(--app-surface-2)] border border-[var(--app-border)]"
                  trackClassName="gap-1"
                >
                  {NOTICE_CATS.map((cat) => {
                    const active = noticeCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setNoticeCategory(cat)}
                        aria-pressed={active}
                        className={`min-h-[44px] sm:min-h-[36px] px-3.5 sm:px-3 py-1.5 rounded-lg sm:rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] shadow-2xs'
                            : 'border border-transparent text-[var(--app-text-muted)] hover:text-[var(--app-text)]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </ScrollableFilterBar>
                <span className="sr-only" aria-live="polite">
                  Showing {featuredNotices.length} circular{featuredNotices.length === 1 ? '' : 's'} for category {noticeCategory}.
                </span>
              </div>
            </MotionReveal>

            {loadingData && notices.length === 0 ? (
              <NoticeListSkeleton rows={4} />
            ) : (
              <MotionReveal key={`notice-list-${noticeCategory}`} distance={22} delay={0.04}>
                <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] shadow-[var(--app-shadow)] overflow-hidden">
                  {featuredNotices.length > 0 && (
                    <div className="hidden lg:grid lg:grid-cols-12 lg:gap-4 px-5 py-3 bg-gradient-to-r from-[var(--app-chip-primary-bg)]/40 via-[var(--app-surface-2)] to-[var(--app-chip-cerulean-bg)]/40 border-b border-[var(--app-border)] text-xs font-semibold text-[var(--app-text-secondary)] items-center">
                      <div className="lg:col-span-3">Date &amp; Category</div>
                      <div className="lg:col-span-6">Official Circular</div>
                      <div className="lg:col-span-3 text-right">Memo &amp; Action</div>
                    </div>
                  )}
                  <div className="divide-y divide-[var(--app-border)]">
                    {featuredNotices.length === 0 ? (
                      <div className="p-8 text-center space-y-3">
                        <p className="text-sm text-[var(--app-text-muted)] text-center">
                          No circulars currently listed under{' '}
                          <span className="font-medium text-[var(--app-text)]">{noticeCategory}</span>.
                        </p>
                        <button
                          type="button"
                          onClick={() => setNoticeCategory('All')}
                          className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl sm:rounded-lg text-xs font-medium border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-accent-text)] hover:border-[var(--app-accent-border)] transition-colors cursor-pointer"
                        >
                          Show All Circulars
                        </button>
                      </div>
                    ) : (
                      featuredNotices.map((notice, idx) => {
                        const isLead = idx === 0;
                        const catColorClass =
                          notice.category === 'Admission'
                            ? 'text-[var(--app-chip-cerulean-fg)]'
                            : notice.category === 'Examination'
                            ? 'text-[var(--app-chip-gold-fg)]'
                            : notice.category === 'Academic'
                            ? 'text-[var(--app-chip-emerald-fg)]'
                            : 'text-[var(--app-chip-violet-fg)]';
                        return (
                          <div
                            key={notice.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => onSelectNotice(notice)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                onSelectNotice(notice);
                              }
                            }}
                            className={`w-full text-left px-4 py-3 sm:px-5 sm:py-4 transition-colors grid grid-cols-1 lg:grid-cols-12 gap-y-2 lg:gap-x-4 items-start group cursor-pointer ${
                              isLead
                                ? 'bg-gradient-to-r from-[var(--app-chip-primary-bg)]/28 to-[var(--app-surface)] hover:from-[var(--app-chip-primary-bg)]/45'
                                : 'bg-[var(--app-surface)] hover:bg-[var(--app-surface-2)]/70'
                            }`}
                          >
                            {/* Left: Date & Category */}
                            <div className="lg:col-span-3 flex flex-row lg:flex-col items-center lg:items-start justify-between lg:justify-start gap-2 lg:gap-1 pt-0.5 font-mono text-xs tabular-nums">
                              <span className="text-[var(--app-text-secondary)] font-medium whitespace-nowrap">
                                {notice.publishedAt}
                              </span>
                              <span className={`font-semibold tracking-wide text-[11px] leading-tight ${catColorClass}`}>
                                {notice.category}
                              </span>
                            </div>

                            {/* Center: Circular Title & Left-Aligned Summary */}
                            <div className="lg:col-span-6 min-w-0 space-y-1">
                              {(isLead || notice.pinned || notice.visibility === 'registered') && (
                                <p className="font-mono text-[11px] text-[var(--app-text-faint)] flex flex-wrap items-center gap-x-2 gap-y-0.5 text-left">
                                  {notice.pinned ? (
                                    <span className="font-semibold text-[var(--app-accent-text)]">
                                      Pinned Circular
                                    </span>
                                  ) : isLead ? (
                                    <span className="font-semibold text-[var(--app-accent-text)]">
                                      Latest Circular
                                    </span>
                                  ) : null}
                                  {(notice.pinned || isLead) &&
                                    notice.visibility === 'registered' && (
                                      <span aria-hidden="true">·</span>
                                    )}
                                  {notice.visibility === 'registered' && (
                                    <span className="font-semibold text-[var(--app-warning-text)]">
                                      Members Only
                                    </span>
                                  )}
                                </p>
                              )}
                              <h3
                                className={`font-serif font-semibold text-[var(--app-text)] group-hover:text-[var(--app-accent-text)] transition-colors leading-snug text-left [text-wrap:pretty] ${
                                  isLead ? 'text-base sm:text-lg' : 'text-base'
                                }`}
                              >
                                {notice.title}
                              </h3>
                              <p className="text-xs sm:text-sm text-[var(--app-text-muted)] leading-relaxed line-clamp-1 sm:line-clamp-2">
                                {notice.summary}
                              </p>
                            </div>

                            {/* Right: Memo Reference & Action */}
                            <div className="lg:col-span-3 min-w-0 self-stretch pt-2 border-t border-[var(--app-border)] lg:border-0 lg:pt-0.5 flex flex-row lg:flex-col items-center lg:items-end justify-between gap-2 font-mono text-xs tabular-nums">
                              <span className="min-w-0 truncate lg:whitespace-normal font-medium text-[var(--app-text-secondary)] lg:text-right break-words">
                                {notice.referenceNo}
                              </span>
                              <div className="flex items-center gap-2.5 shrink-0">
                                <EditTriggerButton
                                  target={{ kind: 'notice', notice }}
                                  label="Edit"
                                  variant="compact"
                                />
                                <span className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-[var(--app-accent-text)] whitespace-nowrap">
                                  Read
                                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </MotionReveal>
            )}
          </div>

          <aside className="lg:col-span-4 editable-region space-y-5 min-w-0">
            <MotionReveal>
              <div className="flex items-end justify-between gap-4 pb-4 border-b border-[var(--app-border)]">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[var(--app-accent-text)]">
                    {institutionalLinksEyebrow || 'Digital Services & Directory'}
                  </p>
                  <h2 className="font-serif text-fluid-h2 font-semibold text-[var(--app-text)] mt-1">
                    {institutionalLinksHeading || 'Institutional Sections'}
                  </h2>
                </div>
                <EditTriggerButton
                  target={{ kind: 'institutional-links' }}
                  label="Edit Links"
                  variant="compact"
                />
              </div>
            </MotionReveal>

            {loadingData && !profile ? (
              <NoticeListSkeleton rows={4} />
            ) : institutionalLinks.length === 0 ? (
              <div className="p-6 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] text-sm text-[var(--app-text-muted)]">
                No institutional directory links configured yet.
              </div>
            ) : (
              <MotionReveal distance={22} delay={0.04}>
                <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] shadow-[var(--app-shadow)] overflow-hidden">
                  <div className="divide-y divide-[var(--app-border)]">
                    {institutionalLinks.map((item, idx) => {
                      const linkHoverTones = [
                        'hover:bg-[var(--app-chip-emerald-bg)]/45 group-hover:text-[var(--app-chip-emerald-fg)]',
                        'hover:bg-[var(--app-chip-cerulean-bg)]/45 group-hover:text-[var(--app-chip-cerulean-fg)]',
                        'hover:bg-[var(--app-chip-violet-bg)]/45 group-hover:text-[var(--app-chip-violet-fg)]',
                        'hover:bg-[var(--app-chip-gold-bg)]/45 group-hover:text-[var(--app-chip-gold-fg)]',
                        'hover:bg-[var(--app-chip-teal-bg)]/45 group-hover:text-[var(--app-chip-teal-fg)]',
                      ] as const;
                      const titleTones = [
                        'text-[var(--app-chip-emerald-fg)]',
                        'text-[var(--app-chip-cerulean-fg)]',
                        'text-[var(--app-chip-violet-fg)]',
                        'text-[var(--app-chip-gold-fg)]',
                        'text-[var(--app-chip-teal-fg)]',
                      ] as const;
                      const toneIdx = idx % linkHoverTones.length;
                      return (
                        <Link
                          key={item.id}
                          href={item.route}
                          className={`w-full min-h-[52px] text-left px-4 py-2.5 sm:px-5 sm:py-3 bg-[var(--app-surface)] ${linkHoverTones[toneIdx]} transition-colors flex items-center justify-between gap-3 group cursor-pointer`}
                        >
                          <div className="min-w-0">
                            <h3 className={`font-serif text-[15px] font-semibold ${titleTones[toneIdx]} transition-colors truncate`}>
                              {item.title}
                            </h3>
                            <p className="text-xs text-[var(--app-text-muted)] mt-0.5 leading-snug line-clamp-1">
                              {item.desc}
                            </p>
                          </div>
                          <ArrowRight className={`w-4 h-4 ${titleTones[toneIdx]} opacity-70 group-hover:opacity-100 group-hover:translate-x-1 shrink-0 transition-all duration-200`} />
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </MotionReveal>
            )}
          </aside>
        </div>
      </section>

      {/* 3. Vice-Chancellor's Welcome Message & About PUST */}
      <section
        id="vc-message"
        className="bg-transparent py-8 sm:py-12 lg:py-14 scroll-mt-28"
      >
        <div className="pust-container space-y-5 sm:space-y-6">
          {/* Unified Card: VC Portrait, Credentials & Concise Welcome Address */}
          {loadingData && vcProfiles.length === 0 ? (
            <HeroSummarySkeleton />
          ) : currentVc ? (
            <MotionReveal>
              <article className="editable-region rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] shadow-[var(--app-shadow)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
                {/* Left: Portrait & Chancellery Dossier */}
                <div className="lg:col-span-4 bg-gradient-to-br from-[var(--app-chip-primary-bg)]/48 via-[var(--app-surface-2)] to-[var(--app-chip-cerulean-bg)]/38 border-b lg:border-b-0 lg:border-r border-[var(--app-border)] p-4 sm:p-6 lg:p-8 flex flex-col gap-4 sm:gap-5">
                  <div className="flex flex-row lg:flex-col items-center lg:items-stretch gap-3.5 sm:gap-5">
                    <div className="w-24 sm:w-32 lg:w-full shrink-0 overflow-hidden rounded-xl border border-[var(--app-accent-border)] bg-[var(--app-surface)] shadow-sm">
                      <ResilientImage
                        src={currentVc.photoUrl || ''}
                        alt={currentVc.name}
                        frameClassName="bg-[var(--app-surface-2)]"
                        className="w-full aspect-[3/4] object-cover object-top"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1 text-left">
                      <p className="text-[11px] sm:text-xs font-semibold text-[var(--app-accent-text)]">
                        Office of the Vice-Chancellor
                      </p>
                      <h3 className="font-serif text-lg sm:text-xl font-semibold text-[var(--app-text)] leading-snug">
                        {currentVc.name}
                      </h3>
                      <p className="text-xs font-medium text-[var(--app-chip-cerulean-fg)]">
                        Honorable Vice-Chancellor
                      </p>
                    </div>
                  </div>

                  <dl className="divide-y divide-[var(--app-border)] border-t border-[var(--app-border)] text-xs">
                    <div className="py-2 sm:py-2.5 flex items-baseline justify-between gap-3">
                      <dt className="text-[var(--app-text-muted)] font-medium shrink-0">
                        Tenure
                      </dt>
                      <dd className="font-mono font-semibold text-[var(--app-chip-gold-fg)] text-right tabular-nums">
                        {currentVc.tenure}
                      </dd>
                    </div>
                    {currentVc.email && (
                      <div className="py-2 sm:py-2.5 flex flex-col gap-0.5">
                        <dt className="text-[var(--app-text-faint)] font-medium">
                          Official Email
                        </dt>
                        <dd className="font-mono font-semibold text-[var(--app-accent-text)] break-words">
                          <a href={`mailto:${currentVc.email}`} className="hover:underline">
                            {currentVc.email}
                          </a>
                        </dd>
                      </div>
                    )}
                    {currentVc.phone && (
                      <div className="py-2 sm:py-2.5 flex items-baseline justify-between gap-3">
                        <dt className="text-[var(--app-text-faint)] font-medium shrink-0">
                          Telephone
                        </dt>
                        <dd className="font-mono text-[var(--app-text-secondary)] text-right tabular-nums">
                          <a
                            href={`tel:${currentVc.phone.replace(/\s+/g, '')}`}
                            className="hover:text-[var(--app-text)]"
                          >
                            {currentVc.phone}
                          </a>
                        </dd>
                      </div>
                    )}
                    <div className="pt-2.5 sm:pt-3">
                      <Link
                        href="/administration/vc-office"
                        className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-accent-text)] hover:underline whitespace-nowrap"
                      >
                        <span>Visit Vice-Chancellor Office</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </dl>
                </div>

                {/* Right: Editorial Welcome Address (Concise Default + Expandable Full Text) */}
                <div className="lg:col-span-8 p-4 sm:p-8 lg:p-10 flex flex-col justify-between gap-5 sm:gap-6">
                  <div className="space-y-4 sm:space-y-5">
                    <header className="pb-4 border-b border-[var(--app-border)] space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs font-semibold text-[var(--app-accent-text)]">
                          Chancellery Address · Rajapur, Pabna-6600
                        </p>
                        <EditTriggerButton
                          target={{ kind: 'vc' }}
                          label="Edit VC Profile & Message"
                          variant="compact"
                        />
                      </div>
                      <h2 className="font-serif text-fluid-h2 font-semibold text-[var(--app-text)] leading-tight">
                        Message from the Vice-Chancellor
                      </h2>
                    </header>

                    {vcBodyParagraphs.length > 0 ? (
                      <div className="space-y-3.5">
                        <div className="space-y-4 flow-root prose-justify pust-prose-measure text-fluid-body text-[var(--app-text-secondary)] leading-[1.75]">
                          {(showFullVcMessage ? vcBodyParagraphs : vcBodyParagraphs.slice(0, 1)).map(
                            (paragraph, idx) => (
                              <p
                                key={idx}
                                className={
                                  idx === 0
                                    ? 'first-letter:font-serif first-letter:text-[2.5rem] sm:first-letter:text-[3.1rem] first-letter:font-semibold first-letter:float-left first-letter:mr-2.5 sm:first-letter:mr-3 first-letter:mt-1 first-letter:leading-[0.82] first-letter:text-[var(--app-accent-text)]'
                                    : ''
                                }
                              >
                                {paragraph}
                              </p>
                            )
                          )}
                        </div>
                        {vcBodyParagraphs.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setShowFullVcMessage((prev) => !prev)}
                            aria-expanded={showFullVcMessage}
                            className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--app-border-strong)] bg-[var(--app-surface-2)]/70 text-[var(--app-accent-text)] hover:border-[var(--app-accent-border)] transition-colors cursor-pointer"
                          >
                            <span>{showFullVcMessage ? 'Show Less' : 'Read Full Address'}</span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform duration-150 ${
                                showFullVcMessage ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-[var(--app-text-muted)]">
                        No welcome message published for this profile yet.
                      </p>
                    )}
                  </div>

                  <footer className="pt-4 border-t border-[var(--app-border)] flex flex-wrap items-baseline justify-between gap-3">
                    {vcClosingLine ? (
                      <p className="font-serif italic text-base sm:text-lg font-medium text-[var(--app-text)] text-left">
                        {vcClosingLine}
                      </p>
                    ) : (
                      <span className="font-mono text-[11px] tracking-wide text-[var(--app-text-faint)]">
                        Chancellery · Rajapur Campus
                      </span>
                    )}
                    <span className="font-mono text-xs text-[var(--app-text-faint)]">
                      {currentVc.title}
                    </span>
                  </footer>
                </div>
              </article>
            </MotionReveal>
          ) : (
            <div className="editable-region rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface-2)] p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-wide text-[var(--app-accent-text)]">
                  Office of the Vice-Chancellor
                </p>
                <p className="text-sm text-[var(--app-text-muted)] mt-1">
                  Vice-Chancellor profile is not currently published.
                </p>
              </div>
              <EditTriggerButton
                target={{ kind: 'vc' }}
                label="Add VC Profile"
                icon="add"
                variant="compact"
              />
            </div>
          )}

          {/* Vice-Chancellor History (Collapsible Archive) */}
          <MotionReveal delay={0.04}>
            <div className="editable-region rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] shadow-[var(--app-shadow)] overflow-hidden">
              <div className="px-4 sm:px-6 py-3.5 bg-[var(--app-surface-2)]/50 border-b border-[var(--app-border)] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[var(--app-text-faint)]">
                    Institutional Leadership Archive
                    {profile?.establishedYear ? ` · ${profile.establishedYear} – Present` : ''}
                  </p>
                  <h3 className="font-serif text-fluid-h3 font-semibold text-[var(--app-text)] mt-0.5">
                    Vice-Chancellor History ({previousVcs.length} Former Vice-Chancellors)
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <EditTriggerButton
                    target={{ kind: 'vc', vcId: 'new-former' }}
                    label="Add Former VC"
                    icon="add"
                    variant="compact"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPreviousVcs((prev) => !prev)}
                    aria-expanded={showPreviousVcs}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] sm:min-h-[38px] rounded-xl sm:rounded-lg text-xs font-semibold border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-accent-text)] hover:bg-[var(--app-accent)] hover:text-[var(--app-accent-ink)] hover:border-[var(--app-accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {showPreviousVcs ? 'Hide History' : 'Show History'}
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        showPreviousVcs ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>
              </div>

              <AnimatePresence initial={false}>
                {showPreviousVcs && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="divide-y divide-[var(--app-border)]"
                  >
                    {previousVcs.length === 0 ? (
                      <p className="text-sm text-[var(--app-text-muted)] px-6 py-5">
                        No former Vice-Chancellor records archived yet.
                      </p>
                    ) : (
                      previousVcs.map((vc, idx) => (
                        <div
                          key={vc.id}
                          className="px-4 py-4 sm:px-6 sm:py-5 hover:bg-[var(--app-surface-2)]/50 transition-colors space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                              <span className="font-mono text-xs font-semibold tabular-nums text-[var(--app-accent-text)]">
                                {String(idx + 1).padStart(2, '0')} · {vc.tenure}
                              </span>
                              <span className="text-xs font-medium text-[var(--app-text-faint)]">
                                {vc.title}
                              </span>
                            </div>
                            <EditTriggerButton
                              target={{ kind: 'vc', vcId: vc.id }}
                              label="Edit"
                              variant="compact"
                            />
                          </div>
                          <h4 className="font-serif text-base font-semibold text-[var(--app-text)] leading-snug">
                            {vc.name}
                          </h4>
                          <p className="text-xs sm:text-[13px] text-[var(--app-text-secondary)] leading-relaxed pt-0.5">
                            {vc.message}
                          </p>
                        </div>
                      ))
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </MotionReveal>

          {/* About PUST Brief & Sub-Topic Links */}
          <MotionReveal>
            <div className="editable-region rounded-2xl border border-[var(--app-border)] card-surface-gradient bg-gradient-to-br from-[var(--app-chip-teal-bg)]/35 via-[var(--app-surface)] to-[var(--app-chip-cerulean-bg)]/25 shadow-[var(--app-shadow)] p-4 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-4 space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[var(--app-accent-text)]">
                      About PUST
                    </p>
                    <h3 className="font-serif text-fluid-h3 font-semibold text-[var(--app-text)] mt-1 leading-snug">
                      {ourUniversity?.title || 'About the University'}
                    </h3>
                  </div>
                  <EditTriggerButton
                    target={{ kind: 'about', slug: 'our-university' }}
                    label="Edit About"
                    variant="compact"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[var(--app-border)] text-xs font-semibold">
                  <Link
                    href="/about/our-university"
                    className="min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-xl border border-[var(--app-chip-emerald-border)]/70 bg-[var(--app-chip-emerald-bg)]/55 hover:bg-[var(--app-chip-emerald-bg)] text-[var(--app-chip-emerald-fg)] inline-flex items-center justify-between gap-1.5 hover:-translate-y-0.5 transition-all whitespace-nowrap"
                  >
                    <span className="truncate">Our University</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </Link>
                  <Link
                    href="/about/mission-vision"
                    className="min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-xl border border-[var(--app-chip-cerulean-border)]/70 bg-[var(--app-chip-cerulean-bg)]/50 hover:bg-[var(--app-chip-cerulean-bg)] text-[var(--app-chip-cerulean-fg)] inline-flex items-center justify-between gap-1.5 hover:-translate-y-0.5 transition-all whitespace-nowrap"
                  >
                    <span className="truncate">Mission &amp; Vision</span>
                    <ArrowRight className="w-3 h-3 shrink-0 opacity-75" />
                  </Link>
                  <Link
                    href="/about/history"
                    className="min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-xl border border-[var(--app-chip-gold-border)]/70 bg-[var(--app-chip-gold-bg)]/50 hover:bg-[var(--app-chip-gold-bg)] text-[var(--app-chip-gold-fg)] inline-flex items-center justify-between gap-1.5 hover:-translate-y-0.5 transition-all whitespace-nowrap"
                  >
                    <span className="truncate">History</span>
                    <ArrowRight className="w-3 h-3 shrink-0 opacity-75" />
                  </Link>
                  <Link
                    href="/about/plans"
                    className="min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-xl border border-[var(--app-chip-violet-border)]/70 bg-[var(--app-chip-violet-bg)]/50 hover:bg-[var(--app-chip-violet-bg)] text-[var(--app-chip-violet-fg)] inline-flex items-center justify-between gap-1.5 hover:-translate-y-0.5 transition-all whitespace-nowrap"
                  >
                    <span className="truncate">Strategic Plans</span>
                    <ArrowRight className="w-3 h-3 shrink-0 opacity-75" />
                  </Link>
                </div>
              </div>
              <div className="lg:col-span-8 pt-3.5 border-t lg:pt-0 lg:border-t-0 lg:border-l border-[var(--app-border)] lg:pl-8">
                {ourUniversity ? (
                  <p className="text-fluid-body text-[var(--app-text-secondary)] leading-relaxed line-clamp-3">
                    {ourUniversity.body}
                  </p>
                ) : loadingData ? (
                  <HeroSummarySkeleton />
                ) : (
                  <p className="text-sm text-[var(--app-text-muted)]">
                    University overview content is not currently published.
                  </p>
                )}
              </div>
            </div>
          </MotionReveal>
        </div>
      </section>

      {/* 4. Recent Publications & Official Journals (2-Column Desktop Split) */}
      <section
        id="recent-publications"
        className="bg-[var(--app-surface)] border-t border-b border-[var(--app-border)] py-8 sm:py-12 lg:py-14 scroll-mt-28"
      >
        <div className="pust-container grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          <div className="lg:col-span-8 editable-region space-y-6 min-w-0">
            <MotionReveal>
              <div className="space-y-4">
                <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4">
                  <div>
                    <p className="text-xs font-semibold tracking-wide text-[var(--app-accent-text)]">
                      Faculty Research Output
                    </p>
                    <h2 className="font-serif text-fluid-h2 font-semibold text-[var(--app-text)] mt-1">
                      Recent Publications
                    </h2>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <EditTriggerButton
                      target={{ kind: 'publication', publication: null }}
                      label="Add Publication"
                      icon="add"
                      variant="compact"
                    />
                    <Link
                      href="/academics/publications"
                      className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--app-accent-text)] hover:underline whitespace-nowrap shrink-0"
                    >
                      All Publications
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[var(--app-info)]/60 via-[var(--app-chip-violet-fg)]/35 to-[var(--app-border)]/40"
                  />
                </div>

                <ScrollableFilterBar
                  variant="tray"
                  role="group"
                  aria-label="Filter publications by department"
                  className="p-1 rounded-lg bg-[var(--app-surface-2)] border border-[var(--app-border)]"
                  trackClassName="gap-1"
                >
                  {pubDeptFilters.map((code) => {
                    const active = pubDeptFilter === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setPubDeptFilter(code)}
                        aria-pressed={active}
                        className={`min-h-[44px] sm:min-h-[36px] px-3.5 sm:px-3 py-1.5 text-xs font-mono font-semibold rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] shadow-2xs'
                            : 'border border-transparent text-[var(--app-text-muted)] hover:text-[var(--app-text)]'
                        }`}
                      >
                        {code}
                      </button>
                    );
                  })}
                </ScrollableFilterBar>
                <span className="sr-only" aria-live="polite">
                  Showing {visiblePublications.length} publication{visiblePublications.length === 1 ? '' : 's'} for {pubDeptFilter === 'ALL' ? 'all departments' : pubDeptFilter}.
                </span>
              </div>
            </MotionReveal>

            <MotionReveal key={`pub-list-${pubDeptFilter}`} distance={22} delay={0.04}>
              <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] shadow-[var(--app-shadow)] overflow-hidden">
                {visiblePublications.length > 0 && (
                  <div className="hidden lg:grid lg:grid-cols-12 lg:gap-4 px-5 py-3 bg-gradient-to-r from-[var(--app-chip-cerulean-bg)]/42 via-[var(--app-surface-2)] to-[var(--app-chip-violet-bg)]/36 border-b border-[var(--app-border)] text-xs font-semibold text-[var(--app-text-secondary)] items-center">
                    <div className="lg:col-span-3">Year &amp; Dept</div>
                    <div className="lg:col-span-6">Publication &amp; Authors</div>
                    <div className="lg:col-span-3 text-right">Index &amp; Action</div>
                  </div>
                )}
                <div className="divide-y divide-[var(--app-border)]">
                  {visiblePublications.length === 0 ? (
                    <p className="px-6 py-6 text-sm text-[var(--app-text-muted)]">
                      No peer-reviewed publications found for the selected department.
                    </p>
                  ) : (
                    visiblePublications.map((pub, pubIdx) => {
                      const externalUrl =
                        pub.url || (pub.doi ? `https://doi.org/${pub.doi}` : undefined);
                      const deptColors = [
                        'text-[var(--app-chip-cerulean-fg)]',
                        'text-[var(--app-chip-emerald-fg)]',
                        'text-[var(--app-chip-violet-fg)]',
                        'text-[var(--app-chip-gold-fg)]',
                      ] as const;
                      const deptColor = deptColors[pubIdx % deptColors.length];
                      return (
                        <article
                          key={pub.id}
                          className="px-4 py-3.5 sm:px-5 sm:py-4.5 bg-[var(--app-surface)] hover:bg-[var(--app-surface-2)]/70 transition-colors grid grid-cols-1 lg:grid-cols-12 gap-y-2 lg:gap-x-4 items-start"
                        >
                          {/* Left: Year & Department */}
                          <div className="lg:col-span-3 flex flex-row lg:flex-col items-center lg:items-start justify-between lg:justify-start gap-2 lg:gap-1 pt-0.5 font-mono text-xs tabular-nums">
                            <span className="text-[var(--app-text-secondary)] font-semibold whitespace-nowrap">
                              {pub.year}
                            </span>
                            <span className={`font-semibold uppercase tracking-wide text-[11px] leading-tight ${deptColor}`}>
                              {pub.departmentCode} · {pub.domain}
                            </span>
                          </div>

                          {/* Center: Title, Authors & Venue */}
                          <div className="lg:col-span-6 min-w-0 space-y-1">
                            <h3 className="font-serif text-base font-semibold text-[var(--app-text)] leading-snug text-left [text-wrap:pretty]">
                              {pub.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-[var(--app-text-secondary)] leading-relaxed">
                              <span className="text-[var(--app-text-faint)]">Authors:</span> {pub.authors}
                            </p>
                            {pub.venue && (
                              <p className="text-xs text-[var(--app-text-muted)] leading-relaxed">
                                <span className="text-[var(--app-text-faint)]">Venue:</span> {pub.venue}
                              </p>
                            )}
                          </div>

                          {/* Right: DOI / Index & Action */}
                          <div className="lg:col-span-3 min-w-0 self-stretch pt-2.5 border-t border-[var(--app-border)] lg:border-0 lg:pt-0.5 flex flex-row lg:flex-col items-center lg:items-end justify-between gap-2 font-mono text-xs tabular-nums">
                            <span className="min-w-0 truncate lg:whitespace-normal font-medium text-[var(--app-text-muted)] lg:text-right break-all">
                              {pub.doi ? `DOI: ${pub.doi}` : `${pub.departmentCode} Indexed`}
                            </span>
                            <div className="flex items-center gap-2.5 shrink-0">
                              <EditTriggerButton
                                target={{ kind: 'publication', publication: pub }}
                                label="Edit"
                                variant="compact"
                              />
                              {externalUrl ? (
                                <a
                                  href={externalUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 font-sans text-xs font-semibold text-[var(--app-accent-text)] hover:underline whitespace-nowrap"
                                >
                                  {pub.doi ? 'Open DOI' : 'View Paper'}
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </a>
                              ) : (
                                <Link
                                  href="/academics/publications"
                                  className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 font-sans text-xs font-semibold text-[var(--app-accent-text)] hover:underline whitespace-nowrap"
                                >
                                  Details
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            </MotionReveal>
          </div>

          {/* Official PUST Journals Side Column */}
          <aside className="lg:col-span-4 editable-region space-y-5 min-w-0">
            <MotionReveal>
              <div className="relative flex flex-wrap items-end justify-between gap-3 pb-4">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[var(--app-accent-text)]">
                    University Periodicals
                  </p>
                  <h2 className="font-serif text-fluid-h2 font-semibold text-[var(--app-text)] mt-1">
                    Official PUST Journals
                  </h2>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <EditTriggerButton
                    target={{ kind: 'journals' }}
                    label="Edit Journals"
                    variant="compact"
                  />
                  <Link
                    href="/academics/journals"
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 text-xs font-semibold text-[var(--app-accent-text)] hover:underline whitespace-nowrap shrink-0"
                  >
                    All
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[var(--app-chip-gold-fg)]/55 via-[var(--app-accent)]/35 to-[var(--app-border)]/40"
                />
              </div>
            </MotionReveal>

            <MotionReveal distance={22} delay={0.04}>
              <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] shadow-[var(--app-shadow)] overflow-hidden divide-y divide-[var(--app-border)]">
                {loadingData && !profile ? (
                  <div className="p-6">
                    <NoticeListSkeleton rows={3} />
                  </div>
                ) : (profile?.journals ?? []).length === 0 ? (
                  <p className="px-6 py-6 text-sm text-[var(--app-text-muted)]">
                    No university journals are currently listed.
                  </p>
                ) : (
                  (profile?.journals ?? []).map((journal, jIdx) => {
                    const issueTones = [
                      'text-[var(--app-chip-emerald-fg)]',
                      'text-[var(--app-chip-cerulean-fg)]',
                      'text-[var(--app-chip-violet-fg)]',
                    ] as const;
                    return (
                      <div
                        key={journal.id}
                        className="px-4 py-3.5 sm:px-5 sm:py-4 space-y-1.5 bg-[var(--app-surface)] hover:bg-[var(--app-surface-2)]/50 transition-colors"
                      >
                        <p className="font-mono text-[11px] font-medium text-[var(--app-chip-gold-fg)] tabular-nums">
                          {journal.issn}
                        </p>
                        <h3 className="font-serif text-[15px] font-semibold text-[var(--app-text)] text-left leading-snug">
                          {journal.title}
                        </h3>
                        <p className="text-xs text-[var(--app-text-muted)] leading-relaxed">
                          {journal.scope}
                        </p>
                        <p className={`text-xs font-semibold text-left ${issueTones[jIdx % issueTones.length]}`}>
                          {journal.currentIssue}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </MotionReveal>
          </aside>
        </div>
      </section>

      {/* 5. News and Events */}
      <section
        id="news-events"
        className="bg-transparent py-8 sm:py-12 lg:py-14 scroll-mt-28"
      >
        <div className="editable-region pust-container space-y-5 sm:space-y-6">
          <MotionReveal>
            <div className="space-y-6">
              <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[var(--app-accent-text)]">
                    Campus Chronicles &amp; Seminars
                  </p>
                  <h2 className="font-serif text-fluid-h2 font-semibold text-[var(--app-text)] mt-1">
                    News and Events
                  </h2>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <EditTriggerButton
                    target={{ kind: 'gallery', item: null }}
                    label="Add Event"
                    icon="add"
                    variant="compact"
                  />
                  <Link
                    href="/gallery"
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--app-accent-text)] hover:underline whitespace-nowrap shrink-0 group"
                  >
                    Full Archive
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                </div>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[var(--app-chip-violet-fg)]/55 via-[var(--app-accent)]/40 to-[var(--app-border)]/40"
                />
              </div>

              <ScrollableFilterBar
                variant="tray"
                role="group"
                aria-label="Filter news and events by category"
                className="p-1 rounded-lg bg-[var(--app-surface-2)] border border-[var(--app-border)]"
                trackClassName="gap-1"
              >
                {NEWS_EVENT_CATS.map((cat) => {
                  const active = eventCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setEventCategory(cat)}
                      aria-pressed={active}
                      className={`min-h-[44px] sm:min-h-[36px] px-3.5 sm:px-3 py-1.5 rounded-lg sm:rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] shadow-2xs'
                          : 'border border-transparent text-[var(--app-text-muted)] hover:text-[var(--app-text)]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </ScrollableFilterBar>
              <span className="sr-only" aria-live="polite">
                Showing {Math.min(4, visibleEvents.length)} event{visibleEvents.length === 1 ? '' : 's'} under {eventCategory}.
              </span>
            </div>
          </MotionReveal>

          {loadingData && galleryItems.length === 0 ? (
            <MediaGridSkeleton count={4} />
          ) : visibleEvents.length === 0 ? (
            <div className="p-8 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] text-center space-y-3">
              <p className="text-sm text-[var(--app-text-muted)]">
                No news or campus events currently listed
                {eventCategory !== 'All' ? ` under ${eventCategory}` : ''}.
              </p>
              {eventCategory !== 'All' && (
                <button
                  type="button"
                  onClick={() => setEventCategory('All')}
                  className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl sm:rounded-lg text-xs font-medium border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-accent-text)] hover:border-[var(--app-accent-border)] transition-colors cursor-pointer"
                >
                  Show All Categories
                </button>
              )}
            </div>
          ) : (
            <div
              key={`events-grid-${eventCategory}`}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5"
            >
              {(() => {
                const categoryCounts: Record<string, number> = {};
                return visibleEvents.slice(0, 4).map((item, idx) => {
                  const occIdx = categoryCounts[item.category] ?? 0;
                  categoryCounts[item.category] = occIdx + 1;
                  const eventTheme = getAlternatingEventCardTheme(item.category, occIdx);
                  const ytId = item.mediaType === 'video' ? parseYouTubeVideoId(item.mediaUrl) : null;
                  const thumbUrl = ytId ? getYouTubeThumbnailUrl(ytId) : item.mediaUrl;
                  const isMobileLead = idx === 0;
                  return (
                    <MotionCard
                      key={item.id}
                      delay={idx * 0.06}
                      role="button"
                      tabIndex={0}
                      onClick={() => setActiveMedia(item)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveMedia(item);
                        }
                      }}
                      className={`text-left rounded-xl border ${eventTheme.cardClass} hover:-translate-y-0.5 hover:shadow-[var(--app-hover-shadow)] transition-all duration-200 active:scale-[0.99] group cursor-pointer flex overflow-hidden ${
                        isMobileLead ? 'flex-col' : 'flex-row sm:flex-col items-stretch'
                      }`}
                    >
                      <div
                        className={`relative overflow-hidden bg-slate-900 ${
                          isMobileLead
                            ? 'w-full aspect-[16/9] sm:aspect-[4/3]'
                            : 'w-[110px] min-[400px]:w-[128px] shrink-0 aspect-[4/3] sm:w-full sm:aspect-[4/3]'
                        }`}
                      >
                        <ResilientImage
                          src={thumbUrl}
                          alt={item.title}
                          containerClassName="w-full h-full"
                          frameClassName="bg-slate-900"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-950/45 via-slate-950/15 to-transparent"
                        />
                        <EditTriggerButton
                          target={{ kind: 'gallery', item }}
                          label="Edit"
                          variant="overlay"
                          className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 z-10"
                        />
                        {item.mediaType === 'video' && (
                          <span className="absolute inset-0 flex items-center justify-center bg-slate-950/35 text-white pointer-events-none">
                            <PlayCircle
                              className={`${
                                isMobileLead ? 'w-10 h-10' : 'w-8 h-8 sm:w-10 sm:h-10'
                              } transition-transform duration-200 group-hover:scale-110`}
                            />
                          </span>
                        )}
                      </div>
                      <div
                        className={`min-w-0 flex-1 flex flex-col ${
                          isMobileLead
                            ? 'p-4 sm:p-5 space-y-1.5'
                            : 'p-3 sm:p-5 justify-center sm:justify-start space-y-1 sm:space-y-1.5'
                        }`}
                      >
                        <p
                          className={`font-mono text-[10.5px] sm:text-[11px] tabular-nums font-semibold ${eventTheme.accentClass}`}
                        >
                          {item.category} · {item.eventDate}
                          {item.visibility === 'registered' && (
                            <span className="text-[var(--app-warning-text)] font-semibold"> · Members Only</span>
                          )}
                        </p>
                        <h3
                          className={`font-serif font-semibold text-[var(--app-text)] group-hover:text-[var(--app-accent-text)] transition-colors text-left leading-snug ${
                            isMobileLead
                              ? 'text-base'
                              : 'text-[14px] sm:text-base line-clamp-2 sm:line-clamp-none'
                          }`}
                        >
                          {item.title}
                        </h3>
                        <p
                          className={`text-xs sm:text-[13px] text-[var(--app-text-muted)] leading-relaxed line-clamp-2 ${
                            isMobileLead ? '' : 'hidden sm:block'
                          }`}
                        >
                          {item.description}
                        </p>
                      </div>
                    </MotionCard>
                  );
                });
              })()}
            </div>
          )}

          {/* Scheduled University Seminars & Milestones */}
          <MotionReveal distance={26} delay={0.04}>
            <div className="editable-region rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] shadow-[var(--app-shadow)] overflow-hidden">
              <div className="px-4 sm:px-6 py-4 bg-gradient-to-r from-[var(--app-chip-cerulean-bg)]/45 via-[var(--app-chip-violet-bg)]/30 to-[var(--app-chip-gold-bg)]/35 border-b border-[var(--app-border)] flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--app-chip-cerulean-fg)]">
                  Upcoming Seminars, Workshops &amp; Academic Milestones
                </p>
                <div className="flex items-center gap-3">
                  <EditTriggerButton
                    target={{ kind: 'seminars' }}
                    label="Edit Seminars"
                    variant="compact"
                  />
                  <Link
                    href="/academics/seminars"
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center text-xs font-semibold text-[var(--app-accent-text)] hover:underline whitespace-nowrap"
                  >
                    All Seminars &amp; Workshops →
                  </Link>
                </div>
              </div>
              {upcomingSeminars.length === 0 ? (
                <p className="px-6 py-5 text-sm text-[var(--app-text-muted)]">
                  No upcoming seminars or workshops are currently scheduled.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--app-border)]">
                  {upcomingSeminars.map((ev, idx) => (
                    <div
                      key={ev.id}
                      className={`px-4 py-3.5 sm:px-5 sm:py-4 space-y-1.5 bg-[var(--app-surface)] hover:bg-[var(--app-surface-2)]/65 transition-colors ${
                        idx >= 2 ? 'md:border-t lg:border-t-0 border-[var(--app-border)]' : ''
                      }`}
                    >
                      <p className="font-mono text-xs font-semibold tabular-nums text-[var(--app-accent-text)]">
                        {ev.date} · {ev.organizer}
                      </p>
                      <h3 className="font-serif text-base font-semibold text-[var(--app-text)] leading-snug">
                        {ev.title}
                      </h3>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </MotionReveal>
        </div>
      </section>

      {/* 6. Interactive Campus Map & Building Directory */}
      <CampusMapSection />

      {/* Media Preview Modal */}
      <AnimatePresence>
        {activeMedia && (() => {
          const activeYtId =
            activeMedia.mediaType === 'video' ? parseYouTubeVideoId(activeMedia.mediaUrl) : null;
          return (
            <motion.div
              key="home-media-modal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-0 sm:p-4"
              role="dialog"
              aria-modal="true"
              aria-label={activeMedia.title}
              onClick={() => setActiveMedia(null)}
            >
              <motion.div
                initial={{ opacity: 0, y: 14, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.99 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="w-full max-w-2xl rounded-t-3xl sm:rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] shadow-2xl max-h-[92dvh] overflow-y-auto overscroll-contain"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-[var(--app-surface-2)]">
                  <span aria-hidden="true" className="w-10 h-1 rounded-full bg-[var(--app-border-strong)]" />
                </div>
                <div className="flex items-start justify-between gap-4 px-4 sm:px-5 pt-2.5 pb-3.5 sm:py-4 border-b border-[var(--app-border)] bg-[var(--app-surface-2)]">
                  <div>
                    <p className="font-mono text-xs text-[var(--app-accent-text)] tabular-nums">
                      {activeMedia.category} ·{' '}
                      {activeYtId ? 'YOUTUBE' : activeMedia.mediaType.toUpperCase()} ·{' '}
                      {activeMedia.eventDate}
                      {activeMedia.visibility === 'registered' ? ' · REGISTERED MEMBERS ONLY' : ''}
                    </p>
                    <h3 className="font-serif text-lg sm:text-xl font-medium text-[var(--app-text)] mt-0.5 text-left">
                      {activeMedia.title}
                    </h3>
                  </div>
                  <button
                    ref={mediaCloseRef}
                    type="button"
                    onClick={() => setActiveMedia(null)}
                    aria-label="Close media modal"
                    className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[var(--app-text-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-surface-3)] active:scale-95 transition-all cursor-pointer shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-5 space-y-4">
                  {activeYtId ? (
                    <iframe
                      src={getYouTubeEmbedUrl(activeYtId)}
                      title={activeMedia.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full aspect-video rounded-xl border border-[var(--app-border)] bg-black"
                    />
                  ) : activeMedia.mediaUrl.endsWith('.mp4') || activeMedia.mediaUrl.endsWith('.webm') ? (
                    <video src={activeMedia.mediaUrl} controls className="w-full aspect-video rounded-xl bg-black" />
                  ) : (
                    <ResilientImage
                      src={activeMedia.mediaUrl}
                      alt={activeMedia.title}
                      className="w-full aspect-video object-cover rounded-xl"
                    />
                  )}
                  <p className="text-sm text-[var(--app-text-secondary)] leading-relaxed">{activeMedia.description}</p>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* Banner Full Image Lightbox Modal */}
      <AnimatePresence>
        {fullViewSlide && (() => {
          const slidePos = slides.findIndex((s) => s.id === fullViewSlide.id);
          const displayIdx = slidePos >= 0 ? slidePos : activeSlideIdx;
          const stepLightbox = (delta: number) => {
            if (slides.length <= 1) return;
            const nextIdx = (displayIdx + delta + slides.length) % slides.length;
            setFullViewSlide(slides[nextIdx]);
            setActiveSlideIdx(nextIdx);
          };

          return (
            <motion.div
              key="banner-lightbox-modal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-xs p-2.5 sm:p-8"
              role="dialog"
              aria-modal="true"
              aria-label="Full banner image view"
              onClick={() => setFullViewSlide(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="relative w-full max-w-5xl rounded-2xl bg-slate-950 border border-white/15 shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  ref={lightboxCloseRef}
                  type="button"
                  onClick={() => setFullViewSlide(null)}
                  aria-label="Close full image view"
                  className="absolute top-3 right-3 z-20 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-slate-950/80 text-white border border-white/20 hover:bg-white hover:text-slate-900 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>

                <div
                  onTouchStart={(e) => {
                    if (e.touches.length === 1) {
                      lightboxSwipeRef.current = {
                        x: e.touches[0].clientX,
                        y: e.touches[0].clientY,
                      };
                    }
                  }}
                  onTouchCancel={() => {
                    lightboxSwipeRef.current = null;
                  }}
                  onTouchEnd={(e) => {
                    const start = lightboxSwipeRef.current;
                    lightboxSwipeRef.current = null;
                    if (!start || slides.length <= 1 || e.changedTouches.length === 0) return;
                    const dx = e.changedTouches[0].clientX - start.x;
                    const dy = e.changedTouches[0].clientY - start.y;
                    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.1) {
                      stepLightbox(dx < 0 ? 1 : -1);
                    }
                  }}
                  className="relative flex items-center justify-center bg-black max-h-[75dvh] sm:max-h-[80vh] touch-pan-y select-none"
                >
                  <ResilientImage
                    src={fullViewSlide.imageUrl}
                    alt={fullViewSlide.alt || fullViewSlide.caption}
                    containerClassName="w-full flex items-center justify-center bg-black"
                    frameClassName="bg-black"
                    className="max-h-[75dvh] sm:max-h-[80vh] w-auto max-w-full object-contain"
                  />

                  {slides.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => stepLightbox(-1)}
                        aria-label="Previous campus photo"
                        className="hidden sm:inline-flex absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 min-w-[44px] min-h-[44px] items-center justify-center rounded-full bg-slate-950/75 text-white border border-white/20 hover:bg-white hover:text-slate-950 transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => stepLightbox(1)}
                        aria-label="Next campus photo"
                        className="hidden sm:inline-flex absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 min-w-[44px] min-h-[44px] items-center justify-center rounded-full bg-slate-950/75 text-white border border-white/20 hover:bg-white hover:text-slate-950 transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </>
                  )}
                </div>

                <div className="px-5 py-3.5 bg-slate-950 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-white">
                  <p className="text-xs sm:text-sm font-serif italic text-white/95 leading-snug text-left">
                    {fullViewSlide.caption}
                  </p>
                  <div className="flex items-center gap-3 font-mono text-[11px] text-white/70 shrink-0 tabular-nums">
                    {slides.length > 1 && (
                      <span className="text-amber-200 font-semibold">
                        {String(displayIdx + 1).padStart(2, '0')} /{' '}
                        {String(slides.length).padStart(2, '0')}
                      </span>
                    )}
                    <span>Press ESC or × to close</span>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </main>
  );
}
