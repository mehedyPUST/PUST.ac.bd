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
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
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
  const [noticeCategory, setNoticeCategory] =
    useState<'All' | NoticeRecord['category']>('All');
  const [pubDeptFilter, setPubDeptFilter] = useState<string>('ALL');
  const [eventCategory, setEventCategory] =
    useState<'All' | GalleryItemRecord['category']>('All');
  const [activeMedia, setActiveMedia] = useState<GalleryItemRecord | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const slides = bannerSlides;

  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [bannerPaused, setBannerPaused] = useState(false);
  const [fullViewSlide, setFullViewSlide] = useState<BannerSlideRecord | null>(null);

  const bannerStageRef = useRef<HTMLDivElement>(null);
  const prevSlideIdxRef = useRef(activeSlideIdx);

  useEffect(() => {
    setActiveSlideIdx((prev) => (prev >= slides.length ? 0 : prev));
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1 || bannerPaused || fullViewSlide) return;
    if (prefersReducedMotion()) return;
    const timer = window.setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [slides.length, bannerPaused, fullViewSlide]);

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
    return () => document.removeEventListener('keydown', onKeyDown);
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
  const missionVision = aboutSections.find((s) => s.slug === 'mission-vision') || null;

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
        <div className="bg-red-50 dark:bg-red-950/60 border-b border-red-200 dark:border-red-900/70 py-3">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-3 text-sm text-red-900 dark:text-red-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0" />
              <span>{dataError}</span>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-zinc-900 border border-red-300 dark:border-red-800 text-red-800 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950 cursor-pointer"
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
        className="editable-region bg-gradient-to-b from-[var(--app-surface)] via-[var(--app-bg)] to-[var(--app-surface-2)] border-b border-zinc-200 dark:border-zinc-800 scroll-mt-28 overflow-x-clip"
      >
        {/* Page-Aligned Full-Width Campus Banner Carousel */}
        <div
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7"
          onMouseEnter={() => setBannerPaused(true)}
          onMouseLeave={() => setBannerPaused(false)}
          onFocusCapture={() => setBannerPaused(true)}
          onBlurCapture={() => setBannerPaused(false)}
        >
          <div className="group relative w-full h-[240px] sm:h-[340px] md:h-[420px] lg:h-[480px] overflow-hidden rounded-xl border border-stone-200 dark:border-zinc-800 bg-slate-900 shadow-[0_20px_48px_-24px_rgba(28,25,23,0.24)] dark:shadow-2xl">
            {loadingData && !currentSlide ? (
              <div className="w-full h-full bg-stone-200 dark:bg-zinc-800 animate-pulse" />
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

                <div className="absolute inset-x-0 top-0 z-10 px-4 sm:px-6 pt-4 flex items-center justify-between gap-3 pointer-events-none">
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
                    className="pointer-events-auto ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/80 text-white text-xs font-medium border border-white/20 shadow-md opacity-95 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 hover:bg-slate-950 transition-opacity duration-150 cursor-pointer whitespace-nowrap"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    View Full
                  </button>
                </div>

                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-transparent pt-14 pb-4 px-4 sm:px-6 text-white">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <p className="text-xs sm:text-sm md:text-base font-serif italic text-white leading-snug line-clamp-2 text-left drop-shadow-xs max-w-3xl pointer-events-none">
                      {currentSlide.caption}
                    </p>
                    {slides.length > 1 && (
                      <div
                        className="flex items-center gap-3 shrink-0"
                        aria-label="Banner slide controls"
                      >
                        <div className="flex items-center gap-1">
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
                        <span className="font-mono text-[11px] font-semibold tabular-nums text-amber-200 shrink-0">
                          {String(activeSlideIdx + 1).padStart(2, '0')} /{' '}
                          {String(slides.length).padStart(2, '0')}
                        </span>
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
                      className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded-lg bg-slate-950/70 backdrop-blur-xs border border-white/15 text-white hover:bg-slate-950/90 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto focus-visible:opacity-100 focus-visible:pointer-events-auto transition-all duration-200 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSlideIdx((prev) => (prev + 1) % slides.length)}
                      aria-label="Next banner slide"
                      className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded-lg bg-slate-950/70 backdrop-blur-xs border border-white/15 text-white hover:bg-slate-950/90 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto focus-visible:opacity-100 focus-visible:pointer-events-auto transition-all duration-200 cursor-pointer"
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-10 sm:pb-14">
          <div className="space-y-6 text-center max-w-4xl mx-auto">
            {loadingData && !profile ? (
              <HeroSummarySkeleton />
            ) : profile ? (
              <div className="space-y-4">
                <div
                  data-gsap-hero
                  className="flex flex-wrap items-center justify-center gap-3"
                >
                  <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-pust-700 dark:text-emerald-400">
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
                  className="font-serif text-fluid-hero font-semibold tracking-tight text-slate-950 dark:text-zinc-50 max-w-4xl mx-auto"
                >
                  {profile.heroTitle}
                </h1>
                {profile.heroSubtitle && (
                  <p
                    data-gsap-hero
                    className="text-fluid-lead text-slate-700 dark:text-zinc-300 max-w-3xl mx-auto"
                  >
                    {profile.heroSubtitle}
                  </p>
                )}
              </div>
            ) : (
              <div className="p-6 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-2 text-center">
                <h1 className="font-serif text-fluid-h2 font-semibold text-slate-950 dark:text-zinc-50">
                  Pabna University of Science and Technology
                </h1>
                <p className="text-fluid-body text-slate-700 dark:text-zinc-300">
                  University profile summary is currently unavailable.
                </p>
              </div>
            )}

            <div
              data-gsap-hero
              className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center justify-center gap-2 sm:gap-3 pt-1 max-w-md sm:max-w-none mx-auto"
            >
              <Link
                href="/portal"
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center min-h-[44px] px-5 py-3 rounded-lg text-sm font-semibold btn-primary-sheen transition-all duration-200 whitespace-nowrap shrink-0"
              >
                Open Digital Campus Portal
              </Link>
              <Link
                href="/academics/departments"
                className="inline-flex items-center justify-center text-center min-h-[44px] px-2.5 sm:px-5 py-2.5 sm:py-3 rounded-lg text-[11.5px] sm:text-sm font-semibold border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 hover:border-pust-700 hover:text-pust-800 dark:hover:border-emerald-500 dark:hover:text-emerald-300 transition-all duration-200 leading-tight whitespace-nowrap shrink-0"
              >
                {profile?.departmentsCount
                  ? `Explore ${profile.departmentsCount} Departments`
                  : 'Explore Departments'}
              </Link>
              <Link
                href="/verify"
                className="group inline-flex items-center justify-center text-center min-h-[44px] gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-2.5 sm:py-3 rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 hover:border-pust-700 hover:text-pust-900 dark:hover:border-emerald-500 dark:hover:text-emerald-300 text-[11.5px] sm:text-sm font-semibold transition-colors leading-tight whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <span>Verify Document</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-pust-700 dark:text-emerald-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </div>
          </div>

          {/* Operational Utility Ribbon (4-Column Horizontal Fact Bar on Desktop) */}
          {profile && (
            <MotionReveal distance={22} delay={0.04}>
              <dl className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-stone-200 dark:divide-zinc-800 rounded-2xl border border-stone-200 dark:border-zinc-800 card-surface-gradient overflow-hidden">
                <div className="px-5 py-4 flex flex-col gap-1 sm:border-b lg:border-b-0 border-stone-200 dark:border-zinc-800">
                  <dt className="text-[11px] uppercase tracking-[0.14em] text-stone-500 dark:text-zinc-400 font-semibold">
                    Established
                  </dt>
                  <dd className="font-mono tabular-nums text-sm font-semibold text-slate-950 dark:text-zinc-100">
                    {profile.establishedYear} · Act No. 43 of 2001
                  </dd>
                </div>
                <div className="px-5 py-4 flex flex-col gap-1 sm:border-b lg:border-b-0 border-stone-200 dark:border-zinc-800">
                  <dt className="text-[11px] uppercase tracking-[0.14em] text-stone-500 dark:text-zinc-400 font-semibold">
                    Academic Scope
                  </dt>
                  <dd className="font-mono tabular-nums text-sm font-semibold text-slate-950 dark:text-zinc-100">
                    {profile.facultiesCount} Faculties · {profile.departmentsCount} Departments
                  </dd>
                </div>
                <div className="px-5 py-4 flex flex-col gap-1">
                  <dt className="text-[11px] uppercase tracking-[0.14em] text-stone-500 dark:text-zinc-400 font-semibold">
                    Campus Community
                  </dt>
                  <dd className="font-mono tabular-nums text-sm font-semibold text-slate-950 dark:text-zinc-100">
                    {profile.facultyMembersCount} Faculty · ~{profile.studentsCount.toLocaleString('en-US')} Students
                  </dd>
                </div>
                <div className="px-5 py-4 flex flex-col gap-1">
                  <dt className="text-[11px] uppercase tracking-[0.14em] text-stone-500 dark:text-zinc-400 font-semibold">
                    {profile.convocationDate ? 'First Convocation' : 'University Campus'}
                  </dt>
                  <dd className="font-mono tabular-nums text-sm font-semibold text-pust-800 dark:text-emerald-300">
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

      {/* 2. Vice-Chancellor's Welcome Message & History */}
      <section
        id="vc-message"
        className="bg-[var(--app-surface)] border-b border-stone-200 dark:border-zinc-800 py-14 lg:py-16 scroll-mt-28"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Unified Card: VC Portrait, Credentials & Welcome Message */}
          {loadingData && vcProfiles.length === 0 ? (
            <HeroSummarySkeleton />
          ) : currentVc ? (
            <MotionReveal>
              <article className="editable-region rounded-2xl card-surface-gradient border border-stone-200 dark:border-zinc-800 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
                {/* Left: Portrait & Chancellery Dossier */}
                <div className="lg:col-span-4 card-surface-gradient-alt border-b lg:border-b-0 lg:border-r border-stone-200 dark:border-zinc-800 p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div className="space-y-5">
                    <div className="max-w-[240px] mx-auto lg:max-w-none overflow-hidden rounded-xl border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900">
                      <ResilientImage
                        src={currentVc.photoUrl || ''}
                        alt={currentVc.name}
                        frameClassName="bg-stone-100 dark:bg-zinc-800"
                        className="w-full aspect-[3/4] object-cover object-top"
                      />
                    </div>

                    <div className="space-y-1.5 text-center lg:text-left">
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-pust-700 dark:text-emerald-400">
                        Office of the Vice-Chancellor
                      </p>
                      <h3 className="font-serif text-xl font-semibold text-slate-950 dark:text-zinc-50 leading-snug">
                        {currentVc.name}
                      </h3>
                      <p className="text-xs font-medium text-stone-600 dark:text-zinc-400">
                        Honorable Vice-Chancellor
                      </p>
                    </div>
                  </div>

                  <dl className="divide-y divide-stone-200 dark:divide-zinc-800 border-t border-stone-200 dark:border-zinc-800 text-xs">
                    <div className="py-2.5 flex items-center justify-between gap-3">
                      <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                        Tenure
                      </dt>
                      <dd className="font-mono font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                        {currentVc.tenure}
                      </dd>
                    </div>
                    {currentVc.email && (
                      <div className="py-2.5 flex flex-col gap-0.5">
                        <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                          Official Email
                        </dt>
                        <dd className="font-mono font-semibold text-pust-800 dark:text-emerald-300 break-all">
                          <a href={`mailto:${currentVc.email}`} className="hover:underline">
                            {currentVc.email}
                          </a>
                        </dd>
                      </div>
                    )}
                    {currentVc.phone && (
                      <div className="py-2.5 flex items-center justify-between gap-3">
                        <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                          Telephone
                        </dt>
                        <dd className="font-mono text-slate-800 dark:text-zinc-200 tabular-nums">
                          <a
                            href={`tel:${currentVc.phone.replace(/\s+/g, '')}`}
                            className="hover:text-slate-950 dark:hover:text-white"
                          >
                            {currentVc.phone}
                          </a>
                        </dd>
                      </div>
                    )}
                    <div className="pt-3">
                      <Link
                        href="/administration/vc-office"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-pust-800 dark:text-emerald-300 hover:underline whitespace-nowrap"
                      >
                        <span>Visit Vice-Chancellor Office</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </dl>
                </div>

                {/* Right: Editorial Welcome Address */}
                <div className="lg:col-span-8 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-8">
                  <div className="space-y-6">
                    <header className="pb-5 border-b border-stone-200 dark:border-zinc-800 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-pust-700 dark:text-emerald-400">
                          Chancellery Address · Rajapur, Pabna-6600
                        </p>
                        <EditTriggerButton
                          target={{ kind: 'vc' }}
                          label="Edit VC Profile & Message"
                          variant="compact"
                        />
                      </div>
                      <h2 className="font-serif text-fluid-h2 font-semibold text-slate-950 dark:text-zinc-50 leading-tight">
                        Message from the Vice-Chancellor
                      </h2>
                    </header>

                    {vcBodyParagraphs.length > 0 ? (
                      <div className="space-y-4 flow-root prose-justify text-fluid-body text-slate-800 dark:text-zinc-200 leading-[1.82]">
                        {vcBodyParagraphs.map((paragraph, idx) => (
                          <p
                            key={idx}
                            className={
                              idx === 0
                                ? 'first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:float-left first-letter:mr-3.5 first-letter:mt-1 first-letter:leading-[0.84] first-letter:text-pust-800 dark:first-letter:text-emerald-400'
                                : ''
                            }
                          >
                            {paragraph}
                          </p>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-700 dark:text-zinc-300 text-left">
                        No welcome message published for this profile yet.
                      </p>
                    )}
                  </div>

                  <footer className="pt-5 border-t border-stone-200 dark:border-zinc-800 flex flex-wrap items-baseline justify-between gap-3">
                    {vcClosingLine ? (
                      <p className="font-serif italic text-lg font-medium text-slate-950 dark:text-zinc-100 text-left">
                        {vcClosingLine}
                      </p>
                    ) : (
                      <span className="font-mono text-[11px] uppercase tracking-widest text-stone-500 dark:text-zinc-400">
                        Chancellery · Rajapur Campus
                      </span>
                    )}
                    <span className="font-mono text-xs text-stone-500 dark:text-zinc-400">
                      {currentVc.title}
                    </span>
                  </footer>
                </div>
              </article>
            </MotionReveal>
          ) : (
            <div className="editable-region rounded-2xl border border-stone-200 dark:border-zinc-800 bg-[var(--app-surface-2)] p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-pust-800 dark:text-emerald-400">
                  Office of the Vice-Chancellor
                </p>
                <p className="text-sm text-slate-600 dark:text-zinc-400 mt-1 text-left">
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

          {/* Vice-Chancellor History (Directly below the VC Picture & Message Card) */}
          <MotionReveal delay={0.04}>
            <div className="editable-region rounded-2xl border border-stone-200 dark:border-zinc-800 card-surface-gradient-alt overflow-hidden">
              <div className="px-6 py-4 bg-[var(--app-surface)] border-b border-stone-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-xs font-semibold uppercase tracking-widest text-stone-500 dark:text-zinc-400">
                    Institutional Leadership Archive
                    {profile?.establishedYear ? ` · ${profile.establishedYear} – Present` : ''}
                  </p>
                  <h3 className="font-serif text-fluid-h3 font-semibold text-slate-950 dark:text-zinc-50 mt-0.5">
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-pust-800 dark:text-emerald-300 hover:bg-pust-800 hover:text-white hover:border-pust-800 dark:hover:bg-emerald-600 dark:hover:border-emerald-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                    className="p-6 grid grid-cols-1 gap-4"
                  >
                    {previousVcs.length === 0 ? (
                      <p className="text-sm text-slate-600 dark:text-zinc-400 col-span-full py-2 text-left">
                        No former Vice-Chancellor records archived yet.
                      </p>
                    ) : (
                      previousVcs.map((vc, idx) => (
                        <MotionCard
                          key={vc.id}
                          delay={idx * 0.05}
                          className="rounded-xl border border-stone-200 dark:border-zinc-800 card-surface-gradient hover:border-pust-700/45 dark:hover:border-emerald-500/45 p-6 space-y-2 flex flex-col justify-between transition-colors"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-mono text-xs font-semibold tabular-nums text-pust-800 dark:text-emerald-300">
                                {String(idx + 1).padStart(2, '0')} · {vc.tenure}
                              </span>
                              <EditTriggerButton
                                target={{ kind: 'vc', vcId: vc.id }}
                                label="Edit"
                                variant="compact"
                              />
                            </div>
                            <h4 className="font-serif text-base font-semibold text-slate-950 dark:text-zinc-50 leading-snug">
                              {vc.name}
                            </h4>
                            <p className="text-xs font-mono font-medium uppercase tracking-wider text-stone-500 dark:text-zinc-400 text-left">
                              {vc.title}
                            </p>
                            <p className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed pt-0.5 text-left">
                              {vc.message}
                            </p>
                          </div>
                        </MotionCard>
                      ))
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </MotionReveal>

          {/* About PUST Brief & Sub-Topic Links (1-Column Stack) */}
          <MotionReveal>
            <div className="editable-region rounded-2xl border border-stone-200 dark:border-zinc-800 card-surface-gradient-alt p-6 sm:p-8 grid grid-cols-1 gap-5">
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs font-semibold uppercase tracking-widest text-gold-700 dark:text-orange-400">
                      About PUST
                    </p>
                    <h3 className="font-serif text-fluid-h3 font-semibold text-slate-950 dark:text-zinc-50 mt-1">
                      {ourUniversity?.title || 'About the University'}
                    </h3>
                  </div>
                  <EditTriggerButton
                    target={{ kind: 'about', slug: 'our-university' }}
                    label="Edit About"
                    variant="compact"
                  />
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1 text-xs font-semibold">
                  <Link
                    href="/about/our-university"
                    className="text-pust-800 dark:text-emerald-300 hover:underline whitespace-nowrap"
                  >
                    Our University →
                  </Link>
                  <Link
                    href="/about/mission-vision"
                    className="text-slate-800 dark:text-zinc-200 hover:text-pust-800 dark:hover:text-emerald-300 transition-colors whitespace-nowrap"
                  >
                    Mission &amp; Vision
                  </Link>
                  <Link
                    href="/about/history"
                    className="text-slate-800 dark:text-zinc-200 hover:text-pust-800 dark:hover:text-emerald-300 transition-colors whitespace-nowrap"
                  >
                    History
                  </Link>
                  <Link
                    href="/about/plans"
                    className="text-slate-800 dark:text-zinc-200 hover:text-pust-800 dark:hover:text-emerald-300 transition-colors whitespace-nowrap"
                  >
                    Strategic Plans
                  </Link>
                </div>
              </div>
              <div className="space-y-3 pt-4 border-t border-stone-200 dark:border-zinc-800">
                {ourUniversity ? (
                  <p className="text-fluid-body text-slate-800 dark:text-zinc-200 line-clamp-3 prose-justify">
                    {ourUniversity.body}
                  </p>
                ) : loadingData ? (
                  <HeroSummarySkeleton />
                ) : (
                  <p className="text-sm text-slate-700 dark:text-zinc-300 text-left">
                    University overview content is not currently published.
                  </p>
                )}
                {missionVision && (
                  <p className="text-xs sm:text-[13px] text-slate-700 dark:text-zinc-300 leading-relaxed line-clamp-2 pt-3 border-t border-stone-200 dark:border-zinc-800 text-left">
                    {missionVision.body.replace(/^Our Mission\s*\n/i, '')}
                  </p>
                )}
              </div>
            </div>
          </MotionReveal>
        </div>
      </section>

      {/* 3. Notice Board & Institutional Directory (2-Column Editorial Split on Desktop) */}
      <section
        id="notice-board"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16 scroll-mt-28"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <div className="lg:col-span-8 editable-region space-y-5 min-w-0">
            <MotionReveal>
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-stone-200 dark:border-zinc-800">
                  <div>
                    <p className="font-mono text-xs font-semibold uppercase tracking-widest text-pust-700 dark:text-emerald-400">
                      Notice Board
                    </p>
                    <h2 className="font-serif text-fluid-h2 font-semibold text-slate-950 dark:text-zinc-50 mt-1">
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
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-pust-800 dark:text-emerald-300 hover:underline whitespace-nowrap shrink-0"
                    >
                      All Notices
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                <div
                  className="flex flex-nowrap overflow-x-auto no-scrollbar sm:inline-flex sm:flex-wrap gap-1 p-1 rounded-lg bg-stone-100 dark:bg-zinc-900 border border-stone-200/80 dark:border-zinc-800 max-w-full"
                  role="group"
                  aria-label="Filter circulars by category"
                >
                  {NOTICE_CATS.map((cat) => {
                    const active = noticeCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setNoticeCategory(cat)}
                        className={`relative px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'text-slate-950 dark:text-zinc-50'
                            : 'text-stone-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="home-notice-cat-pill"
                            transition={
                              shouldReduceMotion
                                ? { duration: 0 }
                                : { type: 'spring', stiffness: 460, damping: 36 }
                            }
                            aria-hidden="true"
                            className="absolute inset-0 rounded-md bg-white dark:bg-zinc-800 shadow-xs"
                          />
                        )}
                        <span className="relative z-10">{cat}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </MotionReveal>

            {loadingData && notices.length === 0 ? (
              <NoticeListSkeleton rows={4} />
            ) : (
              <MotionReveal key={`notice-list-${noticeCategory}`} distance={22} delay={0.04}>
                <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 card-surface-gradient overflow-hidden">
                  {featuredNotices.length > 0 && (
                    <div className="hidden lg:grid lg:grid-cols-12 lg:gap-4 px-5 py-3 bg-[var(--app-surface-2)] border-b border-stone-200 dark:border-zinc-800 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 items-center">
                      <div className="lg:col-span-3">Date &amp; Category</div>
                      <div className="lg:col-span-6">Official Circular</div>
                      <div className="lg:col-span-3 text-right">Memo &amp; Action</div>
                    </div>
                  )}
                  <div className="divide-y divide-stone-200 dark:divide-zinc-800">
                    {featuredNotices.length === 0 ? (
                      <div className="p-8 text-center space-y-3">
                        <p className="text-sm text-slate-600 dark:text-zinc-400 text-center">
                          No circulars currently listed under{' '}
                          <span className="font-medium text-slate-900 dark:text-zinc-100">{noticeCategory}</span>.
                        </p>
                        <button
                          type="button"
                          onClick={() => setNoticeCategory('All')}
                          className="px-4 py-2 rounded-lg text-xs font-medium border border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-800 text-pust-900 dark:text-emerald-300 hover:border-pust-800 dark:hover:border-emerald-500 transition-colors cursor-pointer"
                        >
                          Show All Circulars
                        </button>
                      </div>
                    ) : (
                      featuredNotices.map((notice, idx) => {
                        const isLead = idx === 0;
                        return (
                          <MotionReveal key={notice.id} distance={16} delay={idx * 0.035}>
                            <div
                              role="button"
                              tabIndex={0}
                              onClick={() => onSelectNotice(notice)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  onSelectNotice(notice);
                                }
                              }}
                              className={`w-full text-left px-5 py-4.5 hover:bg-pust-50/55 dark:hover:bg-zinc-800/70 transition-colors grid grid-cols-1 lg:grid-cols-12 gap-y-2.5 lg:gap-x-4 items-start group cursor-pointer ${
                                isLead || idx % 2 === 0 ? 'bg-[var(--app-surface)]' : 'bg-[var(--app-surface-2)]/80'
                              }`}
                            >
                              {/* Left: Date & Category */}
                              <div className="lg:col-span-3 flex flex-row lg:flex-col items-center lg:items-start justify-between lg:justify-start gap-2 lg:gap-1 pt-0.5 font-mono text-xs tabular-nums">
                                <span className="text-slate-700 dark:text-zinc-300 font-medium whitespace-nowrap">
                                  {notice.publishedAt}
                                </span>
                                <span className="font-semibold text-pust-800 dark:text-emerald-400 uppercase tracking-wide text-[11px] leading-tight">
                                  {notice.category}
                                </span>
                              </div>

                              {/* Center: Circular Title & Left-Aligned Summary */}
                              <div className="lg:col-span-6 min-w-0 space-y-1">
                                {(isLead || notice.pinned || notice.visibility === 'registered') && (
                                  <p className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-left">
                                    {notice.pinned ? (
                                      <span className="font-semibold uppercase tracking-wider text-pust-800 dark:text-emerald-300">
                                        Pinned Circular
                                      </span>
                                    ) : isLead ? (
                                      <span className="font-semibold uppercase tracking-wider text-pust-800 dark:text-emerald-300">
                                        Latest Circular
                                      </span>
                                    ) : null}
                                    {(notice.pinned || isLead) &&
                                      notice.visibility === 'registered' && (
                                        <span aria-hidden="true">·</span>
                                      )}
                                    {notice.visibility === 'registered' && (
                                      <span className="font-semibold text-amber-800 dark:text-orange-300">
                                        Campus Members Only
                                      </span>
                                    )}
                                  </p>
                                )}
                                <h3
                                  className={`font-serif font-semibold text-slate-950 dark:text-zinc-50 group-hover:text-pust-800 dark:group-hover:text-emerald-300 transition-colors leading-snug text-left [text-wrap:pretty] ${
                                    isLead ? 'text-base sm:text-lg' : 'text-base'
                                  }`}
                                >
                                  {notice.title}
                                </h3>
                                <p className="text-xs sm:text-sm text-slate-700 dark:text-zinc-300 leading-relaxed line-clamp-2 text-left">
                                  {notice.summary}
                                </p>
                              </div>

                              {/* Right: Memo Reference & Action */}
                              <div className="lg:col-span-3 min-w-0 self-stretch pt-2.5 border-t border-stone-200/80 dark:border-zinc-800 lg:border-0 lg:pt-0.5 flex flex-row lg:flex-col items-center lg:items-end justify-between gap-2 font-mono text-xs tabular-nums">
                                <span className="min-w-0 truncate lg:whitespace-normal font-medium text-slate-700 dark:text-zinc-300 lg:text-right break-words">
                                  {notice.referenceNo}
                                </span>
                                <div className="flex items-center gap-2.5 shrink-0">
                                  <EditTriggerButton
                                    target={{ kind: 'notice', notice }}
                                    label="Edit"
                                    variant="compact"
                                  />
                                  <span className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-pust-800 dark:text-emerald-300 group-hover:text-pust-950 dark:group-hover:text-emerald-200 whitespace-nowrap">
                                    Read
                                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                                  </span>
                                </div>
                              </div>
                            </div>
                          </MotionReveal>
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
              <div className="flex items-end justify-between gap-4 pb-4 border-b border-stone-200 dark:border-zinc-800">
                <div>
                  <p className="font-mono text-xs font-semibold uppercase tracking-widest text-pust-700 dark:text-emerald-400">
                    {institutionalLinksEyebrow || 'Digital Services & Directory'}
                  </p>
                  <h2 className="font-serif text-fluid-h2 font-semibold text-slate-950 dark:text-zinc-50 mt-1">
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
              <div className="p-6 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-[var(--app-surface)] text-sm text-slate-700 dark:text-zinc-300">
                No institutional directory links configured yet.
              </div>
            ) : (
              <MotionReveal distance={22} delay={0.04}>
                <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 card-surface-gradient overflow-hidden">
                  <div className="divide-y divide-stone-200 dark:divide-zinc-800">
                    {institutionalLinks.map((item, idx) => (
                      <Link
                        key={item.id}
                        href={item.route}
                        className={`w-full text-left px-5 py-3.5 hover:bg-stone-50 dark:hover:bg-zinc-800/70 transition-colors flex items-center justify-between gap-3 group cursor-pointer ${
                          idx % 2 === 0 ? 'bg-[var(--app-surface)]' : 'bg-[var(--app-surface-2)]'
                        }`}
                      >
                        <div className="min-w-0">
                          <h3 className="font-serif text-[15px] font-semibold text-slate-950 dark:text-zinc-50 group-hover:text-pust-800 dark:group-hover:text-emerald-300 transition-colors">
                            {item.title}
                          </h3>
                          <p className="text-xs text-slate-700 dark:text-zinc-300 mt-0.5 leading-snug line-clamp-2 text-left">
                            {item.desc}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 dark:text-zinc-500 group-hover:text-pust-800 dark:group-hover:text-emerald-300 group-hover:translate-x-1 shrink-0 transition-all duration-200" />
                      </Link>
                    ))}
                  </div>
                </div>
              </MotionReveal>
            )}
          </aside>
        </div>
      </section>

      {/* 4. Recent Publications & Official Journals (2-Column Desktop Split) */}
      <section
        id="recent-publications"
        className="bg-[var(--app-surface)] border-t border-b border-stone-200 dark:border-zinc-800 py-14 lg:py-16 scroll-mt-28"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <div className="lg:col-span-8 editable-region space-y-6 min-w-0">
            <MotionReveal>
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-stone-200 dark:border-zinc-800">
                  <div>
                    <p className="font-mono text-xs font-semibold uppercase tracking-widest text-pust-700 dark:text-emerald-400">
                      Faculty Research Output
                    </p>
                    <h2 className="font-serif text-fluid-h2 font-semibold text-slate-950 dark:text-zinc-50 mt-1">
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
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-pust-800 dark:text-emerald-300 hover:underline whitespace-nowrap shrink-0"
                    >
                      All Publications
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                <div
                  className="flex flex-nowrap overflow-x-auto no-scrollbar sm:inline-flex sm:flex-wrap gap-1 p-1 rounded-lg bg-stone-100 dark:bg-zinc-900 border border-stone-200/80 dark:border-zinc-800 max-w-full"
                  role="group"
                  aria-label="Filter publications by department"
                >
                  {pubDeptFilters.map((code) => {
                    const active = pubDeptFilter === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setPubDeptFilter(code)}
                        className={`relative px-3 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'text-slate-950 dark:text-zinc-50'
                            : 'text-stone-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="home-pub-dept-pill"
                            transition={
                              shouldReduceMotion
                                ? { duration: 0 }
                                : { type: 'spring', stiffness: 460, damping: 36 }
                            }
                            aria-hidden="true"
                            className="absolute inset-0 rounded-md bg-white dark:bg-zinc-800 shadow-xs"
                          />
                        )}
                        <span className="relative z-10">{code}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </MotionReveal>

            <MotionReveal key={`pub-list-${pubDeptFilter}`} distance={22} delay={0.04}>
              <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 card-surface-gradient overflow-hidden">
                {visiblePublications.length > 0 && (
                  <div className="hidden lg:grid lg:grid-cols-12 lg:gap-4 px-5 py-3 bg-[var(--app-surface-2)] border-b border-stone-200 dark:border-zinc-800 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 items-center">
                    <div className="lg:col-span-3">Year &amp; Dept</div>
                    <div className="lg:col-span-6">Publication &amp; Authors</div>
                    <div className="lg:col-span-3 text-right">Index &amp; Action</div>
                  </div>
                )}
                <div className="divide-y divide-stone-200 dark:divide-zinc-800">
                  {visiblePublications.length === 0 ? (
                    <p className="px-6 py-6 text-sm text-slate-600 dark:text-zinc-400 text-left">
                      No peer-reviewed publications found for the selected department.
                    </p>
                  ) : (
                    visiblePublications.map((pub, idx) => {
                      const externalUrl =
                        pub.url || (pub.doi ? `https://doi.org/${pub.doi}` : undefined);
                      return (
                        <MotionReveal key={pub.id} distance={16} delay={idx * 0.04}>
                          <article
                            className={`px-5 py-4.5 hover:bg-pust-50/45 dark:hover:bg-zinc-800/70 transition-colors grid grid-cols-1 lg:grid-cols-12 gap-y-2.5 lg:gap-x-4 items-start ${
                              idx % 2 === 0 ? 'bg-[var(--app-surface)]' : 'bg-[var(--app-surface-2)]/80'
                            }`}
                          >
                            {/* Left: Year & Department */}
                            <div className="lg:col-span-3 flex flex-row lg:flex-col items-center lg:items-start justify-between lg:justify-start gap-2 lg:gap-1 pt-0.5 font-mono text-xs tabular-nums">
                              <span className="text-slate-700 dark:text-zinc-300 font-semibold whitespace-nowrap">
                                {pub.year}
                              </span>
                              <span className="font-semibold text-pust-800 dark:text-emerald-400 uppercase tracking-wide text-[11px] leading-tight">
                                {pub.departmentCode} · {pub.domain}
                              </span>
                            </div>

                            {/* Center: Title, Authors & Venue */}
                            <div className="lg:col-span-6 min-w-0 space-y-1">
                              <h3 className="font-serif text-base font-semibold text-slate-950 dark:text-zinc-50 leading-snug text-left [text-wrap:pretty]">
                                {pub.title}
                              </h3>
                              <p className="text-xs sm:text-sm text-slate-700 dark:text-zinc-300 leading-relaxed text-left">
                                <span className="text-slate-500 dark:text-zinc-400">Authors:</span> {pub.authors}
                              </p>
                              {pub.venue && (
                                <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed text-left">
                                  <span className="text-slate-500 dark:text-zinc-500">Venue:</span> {pub.venue}
                                </p>
                              )}
                            </div>

                            {/* Right: DOI / Index & Action */}
                            <div className="lg:col-span-3 min-w-0 self-stretch pt-2.5 border-t border-stone-200/80 dark:border-zinc-800 lg:border-0 lg:pt-0.5 flex flex-row lg:flex-col items-center lg:items-end justify-between gap-2 font-mono text-xs tabular-nums">
                              <span className="min-w-0 truncate lg:whitespace-normal font-medium text-slate-600 dark:text-zinc-400 lg:text-right break-all">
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
                                    className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-pust-800 dark:text-emerald-300 hover:text-pust-950 dark:hover:text-emerald-200 hover:underline whitespace-nowrap"
                                  >
                                    {pub.doi ? 'Open DOI' : 'View Paper'}
                                    <ArrowRight className="w-3.5 h-3.5" />
                                  </a>
                                ) : (
                                  <Link
                                    href="/academics/publications"
                                    className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-pust-800 dark:text-emerald-300 hover:text-pust-950 dark:hover:text-emerald-200 hover:underline whitespace-nowrap"
                                  >
                                    Details
                                    <ArrowRight className="w-3.5 h-3.5" />
                                  </Link>
                                )}
                              </div>
                            </div>
                          </article>
                        </MotionReveal>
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
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-stone-200 dark:border-zinc-800 pb-4">
                <div>
                  <p className="font-mono text-xs font-semibold uppercase tracking-widest text-pust-700 dark:text-emerald-400">
                    University Periodicals
                  </p>
                  <h2 className="font-serif text-fluid-h2 font-semibold text-slate-950 dark:text-zinc-50 mt-1">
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
                    className="inline-flex items-center gap-1 text-xs font-semibold text-pust-800 dark:text-emerald-300 hover:underline whitespace-nowrap shrink-0"
                  >
                    All
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </MotionReveal>

            <MotionReveal distance={22} delay={0.04}>
              <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 card-surface-gradient overflow-hidden divide-y divide-stone-200 dark:divide-zinc-800">
                {loadingData && !profile ? (
                  <div className="p-6">
                    <NoticeListSkeleton rows={3} />
                  </div>
                ) : (profile?.journals ?? []).length === 0 ? (
                  <p className="px-6 py-6 text-sm text-slate-700 dark:text-zinc-300 text-left">
                    No university journals are currently listed.
                  </p>
                ) : (
                  (profile?.journals ?? []).map((journal, idx) => (
                    <div
                      key={journal.id}
                      className={`px-5 py-4 space-y-1.5 ${
                        idx % 2 === 0 ? 'bg-[var(--app-surface)]' : 'bg-[var(--app-surface-2)]'
                      }`}
                    >
                      <p className="font-mono text-[11px] font-medium text-stone-500 dark:text-zinc-400 tabular-nums">
                        {journal.issn}
                      </p>
                      <h3 className="font-serif text-[15px] font-semibold text-slate-950 dark:text-zinc-50 text-left leading-snug">
                        {journal.title}
                      </h3>
                      <p className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed text-left">
                        {journal.scope}
                      </p>
                      <p className="text-xs font-semibold text-gold-700 dark:text-orange-400 text-left">
                        {journal.currentIssue}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </MotionReveal>
          </aside>
        </div>
      </section>

      {/* 5. News and Events */}
      <section
        id="news-events"
        className="bg-transparent py-14 lg:py-16 scroll-mt-28"
      >
        <div className="editable-region max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <MotionReveal>
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-stone-200 dark:border-zinc-800">
                <div>
                  <p className="font-mono text-xs font-semibold uppercase tracking-widest text-pust-700 dark:text-emerald-400">
                    Campus Chronicles &amp; Seminars
                  </p>
                  <h2 className="font-serif text-fluid-h2 font-semibold text-slate-950 dark:text-zinc-50 mt-1">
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
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-pust-800 dark:text-emerald-300 hover:underline whitespace-nowrap shrink-0 group"
                  >
                    Full Archive
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>

              <div
                className="flex flex-nowrap overflow-x-auto no-scrollbar sm:inline-flex sm:flex-wrap gap-1 p-1 rounded-lg bg-stone-100 dark:bg-zinc-900 border border-stone-200/80 dark:border-zinc-800 max-w-full"
                role="group"
                aria-label="Filter news and events by category"
              >
                {NEWS_EVENT_CATS.map((cat) => {
                  const active = eventCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setEventCategory(cat)}
                      className={`relative px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'text-slate-950 dark:text-zinc-50'
                          : 'text-stone-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="home-event-cat-pill"
                          transition={
                            shouldReduceMotion
                              ? { duration: 0 }
                              : { type: 'spring', stiffness: 460, damping: 36 }
                          }
                          aria-hidden="true"
                          className="absolute inset-0 rounded-md bg-white dark:bg-zinc-800 shadow-xs"
                        />
                      )}
                      <span className="relative z-10">{cat}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </MotionReveal>

          {loadingData && galleryItems.length === 0 ? (
            <MediaGridSkeleton count={4} />
          ) : visibleEvents.length === 0 ? (
            <div className="p-8 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-[var(--app-surface)] text-center space-y-3">
              <p className="text-sm text-slate-600 dark:text-zinc-400">
                No news or campus events currently listed
                {eventCategory !== 'All' ? ` under ${eventCategory}` : ''}.
              </p>
              {eventCategory !== 'All' && (
                <button
                  type="button"
                  onClick={() => setEventCategory('All')}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] text-pust-900 dark:text-emerald-300 hover:border-pust-800 dark:hover:border-emerald-500 transition-colors cursor-pointer"
                >
                  Show All Categories
                </button>
              )}
            </div>
          ) : (
            <div
              key={`events-grid-${eventCategory}`}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
            >
              {(() => {
                const categoryCounts: Record<string, number> = {};
                return visibleEvents.slice(0, 4).map((item, idx) => {
                  const occIdx = categoryCounts[item.category] ?? 0;
                  categoryCounts[item.category] = occIdx + 1;
                  const eventTheme = getAlternatingEventCardTheme(item.category, occIdx);
                  const ytId = item.mediaType === 'video' ? parseYouTubeVideoId(item.mediaUrl) : null;
                  const thumbUrl = ytId ? getYouTubeThumbnailUrl(ytId) : item.mediaUrl;
                  return (
                    <MotionCard
                      key={item.id}
                      delay={idx * 0.075}
                      role="button"
                      tabIndex={0}
                      onClick={() => setActiveMedia(item)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveMedia(item);
                        }
                      }}
                      className={`text-left rounded-2xl border ${eventTheme.cardClass} transition-colors group cursor-pointer flex flex-col overflow-hidden`}
                    >
                      <div className="relative w-full overflow-hidden bg-slate-900 aspect-[4/3]">
                        <ResilientImage
                          src={thumbUrl}
                          alt={item.title}
                          containerClassName="w-full h-full"
                          frameClassName="bg-slate-900"
                          className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                        />
                        <EditTriggerButton
                          target={{ kind: 'gallery', item }}
                          label="Edit"
                          variant="overlay"
                          className="absolute top-2.5 right-2.5 z-10"
                        />
                        {item.mediaType === 'video' && (
                          <span className="absolute inset-0 flex items-center justify-center bg-slate-950/35 text-white pointer-events-none">
                            <PlayCircle className="w-10 h-10 transition-transform duration-200 group-hover:scale-110" />
                          </span>
                        )}
                      </div>
                      <div className="p-5 space-y-1.5 flex-1 flex flex-col">
                        <p
                          className={`font-mono text-[11px] tabular-nums font-semibold ${eventTheme.accentClass}`}
                        >
                          {item.category} · {ytId ? 'YOUTUBE' : item.mediaType.toUpperCase()} ·{' '}
                          {item.eventDate}
                          {item.visibility === 'registered' && (
                            <span className="text-amber-800 dark:text-orange-300 font-semibold"> · MEMBERS ONLY</span>
                          )}
                        </p>
                        <h3 className="font-serif text-base font-semibold text-slate-950 dark:text-zinc-50 group-hover:text-pust-800 dark:group-hover:text-emerald-300 transition-colors text-left">
                          {item.title}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-slate-700 dark:text-zinc-300 leading-relaxed line-clamp-2 text-left">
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
            <div className="editable-region rounded-2xl border border-stone-200 dark:border-zinc-800 card-surface-gradient overflow-hidden">
              <div className="px-6 py-4 bg-[var(--app-surface-2)] border-b border-stone-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-xs font-semibold uppercase tracking-widest text-pust-700 dark:text-emerald-400">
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
                    className="text-xs font-semibold text-pust-800 dark:text-emerald-300 hover:underline whitespace-nowrap"
                  >
                    All Seminars &amp; Workshops →
                  </Link>
                </div>
              </div>
              {upcomingSeminars.length === 0 ? (
                <p className="px-6 py-5 text-sm text-slate-700 dark:text-zinc-300">
                  No upcoming seminars or workshops are currently scheduled.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-stone-200 dark:divide-zinc-800">
                  {upcomingSeminars.map((ev, idx) => (
                    <div
                      key={ev.id}
                      className={`px-5 py-4 space-y-1.5 transition-colors ${
                        idx >= 2 ? 'md:border-t lg:border-t-0 border-stone-200 dark:border-zinc-800' : ''
                      } ${
                        idx % 2 === 0
                          ? 'bg-[var(--app-surface)] hover:bg-[var(--app-surface-2)]'
                          : 'bg-[var(--app-surface-2)] hover:bg-[var(--app-surface)]'
                      }`}
                    >
                      <p className="font-mono text-xs font-semibold tabular-nums text-pust-700 dark:text-emerald-400">
                        {ev.date} · {ev.organizer}
                      </p>
                      <h3 className="font-serif text-base font-semibold text-slate-950 dark:text-zinc-50 leading-snug">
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
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4"
              role="dialog"
              aria-modal="true"
              aria-label={activeMedia.title}
              onClick={() => setActiveMedia(null)}
            >
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.99 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="w-full max-w-2xl rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 shadow-2xl max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-stone-200 dark:border-zinc-800 bg-[var(--app-surface-2)]">
                  <div>
                    <p className="font-mono text-xs text-pust-800 dark:text-emerald-400 tabular-nums">
                      {activeMedia.category} ·{' '}
                      {activeYtId ? 'YOUTUBE' : activeMedia.mediaType.toUpperCase()} ·{' '}
                      {activeMedia.eventDate}
                      {activeMedia.visibility === 'registered' ? ' · REGISTERED MEMBERS ONLY' : ''}
                    </p>
                    <h3 className="font-serif text-xl font-medium text-slate-900 dark:text-zinc-50 mt-0.5 text-left">
                      {activeMedia.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveMedia(null)}
                    aria-label="Close media modal"
                    className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-5 space-y-4">
                  {activeYtId ? (
                    <iframe
                      src={getYouTubeEmbedUrl(activeYtId)}
                      title={activeMedia.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full aspect-video rounded-xl border border-stone-200 dark:border-zinc-800 bg-black"
                    />
                  ) : activeMedia.mediaUrl.endsWith('.mp4') || activeMedia.mediaUrl.endsWith('.webm') ? (
                    <video src={activeMedia.mediaUrl} controls className="w-full aspect-video rounded-xl bg-black" />
                  ) : (
                    <ResilientImage
                      src={activeMedia.mediaUrl}
                      alt={activeMedia.title}
                      className="w-full aspect-video object-cover"
                    />
                  )}
                  <p className="text-sm text-slate-700 dark:text-zinc-300 leading-relaxed text-left">{activeMedia.description}</p>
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
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-xs p-4 sm:p-8"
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
                  type="button"
                  onClick={() => setFullViewSlide(null)}
                  aria-label="Close full image view"
                  className="absolute top-3 right-3 z-20 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-slate-950/80 text-white border border-white/20 hover:bg-white hover:text-slate-900 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="relative flex items-center justify-center bg-black max-h-[80vh]">
                  <ResilientImage
                    src={fullViewSlide.imageUrl}
                    alt={fullViewSlide.alt || fullViewSlide.caption}
                    containerClassName="w-full flex items-center justify-center bg-black"
                    frameClassName="bg-black"
                    className="max-h-[80vh] w-auto max-w-full object-contain"
                  />

                  {slides.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => stepLightbox(-1)}
                        aria-label="Previous campus photo"
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded-full bg-slate-950/75 text-white border border-white/20 hover:bg-white hover:text-slate-950 transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => stepLightbox(1)}
                        aria-label="Next campus photo"
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded-full bg-slate-950/75 text-white border border-white/20 hover:bg-white hover:text-slate-950 transition-colors cursor-pointer"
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
