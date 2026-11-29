'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  Calculator,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileDown,
  FileText,
  Loader2,
  Mail,
  Phone,
  PlayCircle,
  Printer,
  Search,
  X,
} from 'lucide-react';
import { pustApi } from '../lib/api';
import { downloadIcsCalendar } from '../lib/calendarExport';
import { resolveUniversityContent } from '../lib/cmsDefaults';
import {
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  parseYouTubeVideoId,
} from '../lib/media';
import { getAlternatingEventCardTheme } from '../lib/cardTheme';
import type { AppRoute } from '../lib/routes';
import { AcademicsShowcase } from './AcademicsShowcase';
import { AcademicCalendarView } from './AcademicCalendarView';
import { EditTriggerButton } from './EditTriggerButton';
import { GstEligibilityChecker } from './GstEligibilityChecker';
import { MotionCard, MotionReveal, SubPagePanel } from './MotionPrimitives';
import {
  CardsGridSkeleton,
  HeroSummarySkeleton,
  MediaGridSkeleton,
  NoticeListSkeleton,
  PageHeaderAndSectionSkeleton,
} from './PustSkeletons';
import { PustCrest } from './PustCrest';
import { ResearchSection } from './ResearchSection';
import { ResilientImage } from './ResilientImage';
import type {
  AboutContentRecord,
  DepartmentRecord,
  DigitalFormItem,
  FacultyName,
  GalleryItemRecord,
  InquiryRecord,
  NoticeCategory,
  NoticeRecord,
  OfficialFormItem,
  PublicationRecord,
  PublicStatusLookupResult,
  UniversityProfile,
} from '../types/pust';


const NOTICE_FILTERS: Array<'All' | NoticeCategory> = [
  'All',
  'General',
  'Job & Tender',
  'Press Release',
  'NOC & Orders',
  'Result',
  'Admission',
  'Academic',
  'Examination',
  'Course',
];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function downloadPrintableFormHtml(
  form: DigitalFormItem,
  fieldValues: Record<string, string> = {}
) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const rows = form.fields
    .map((f) => {
      const entered = (fieldValues[f] || '').trim();
      const valueHtml = entered
        ? `<span style="color:#0f172a;font-weight:600;">${escapeHtml(entered)}</span>`
        : `<span style="color:#64748b;">________________________________________________</span>`;
      return `<tr><th style="text-align:left;padding:10px 12px;border:1px solid #cbd5e1;background:#f8fafc;width:38%;font-size:12px;color:#334155;">${escapeHtml(
        f
      )}</th><td style="padding:14px 12px;border:1px solid #cbd5e1;font-size:13px;">${valueHtml}</td></tr>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(form.code)} — ${escapeHtml(form.title)}</title>
</head>
<body style="font-family:sans-serif;background:#fafafa;padding:32px;color:#27272a;">
  <div style="max-width:760px;margin:0 auto;background:#ffffff;border:2px solid #059669;padding:32px;">
    <div style="border-bottom:2px solid #e4e4e7;padding-bottom:14px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:flex-start;gap:16px;">
      <div style="display:flex;align-items:flex-start;gap:14px;">
        <img src="${origin}/assets/pust-logo.png" alt="PUST Official Logo" style="height:54px;width:auto;object-fit:contain;" />
        <div>
          <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#059669;font-weight:700;">Pabna University of Science and Technology</div>
          <h1 style="margin:6px 0 4px;font-size:21px;font-family:Georgia,serif;">${escapeHtml(form.title)}</h1>
          <p style="margin:0;font-size:12px;color:#52525b;">Receiving Authority: ${escapeHtml(form.office)}</p>
        </div>
      </div>
      <div style="font-family:monospace;font-size:13px;font-weight:700;color:#059669;">${escapeHtml(form.code)}</div>
    </div>
    <table style="width:100%;border-collapse:collapse;">
      ${rows}
    </table>
    <div style="margin-top:28px;display:flex;justify-content:space-between;font-size:12px;color:#334155;">
      <div>Applicant Signature &amp; Date: _______________________</div>
      <div>Endorsing Authority Seal: _______________________</div>
    </div>
    <p style="margin-top:20px;font-size:11px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:12px;text-align:justify;">Note: ${escapeHtml(
      form.note
    )} Digital submission is recommended via the PUST Campus Portal.</p>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${form.code}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

interface PublicSubPagesProps {
  route: AppRoute;
  profile: UniversityProfile | null;
  aboutSections: AboutContentRecord[];
  galleryItems: GalleryItemRecord[];
  departments: DepartmentRecord[];
  publications: PublicationRecord[];
  notices: NoticeRecord[];
  loadingData: boolean;
  dataError: string | null;
  onRetry?: () => void;
  onNavigate: (route: AppRoute | string) => void;
  onPrefetchDepartment?: (dept: DepartmentRecord) => void;
  onSelectDepartment: (dept: DepartmentRecord) => void;
  onSelectNotice: (notice: NoticeRecord) => void;
  onSubmitInquiry: (payload: {
    fullName: string;
    email: string;
    phone: string;
    programLevel: InquiryRecord['programLevel'];
    departmentCode: string;
    message: string;
  }) => Promise<InquiryRecord>;
}

function getCategoryForNoticeRoute(route: AppRoute): 'All' | NoticeCategory {
  if (route === '/notices/general') return 'General';
  if (route === '/notices/job') return 'Job & Tender';
  if (route === '/notices/press-release') return 'Press Release';
  if (route === '/notices/noc') return 'NOC & Orders';
  if (route === '/notices/result') return 'Result';
  return 'All';
}

export function PublicSubPages({
  route,
  profile,
  aboutSections,
  galleryItems,
  departments,
  publications,
  notices,
  loadingData,
  dataError,
  onRetry,
  onNavigate,
  onPrefetchDepartment,
  onSelectDepartment,
  onSelectNotice,
  onSubmitInquiry,
}: PublicSubPagesProps) {
  const resolved = resolveUniversityContent(profile);
  const pathname = usePathname() || '/';
  const [selectedFaculty, setSelectedFaculty] = useState<'All' | FacultyName>('All');
  const [deptQuery, setDeptQuery] = useState('');
  const [openingDeptCode, setOpeningDeptCode] = useState<string | null>(null);
  const [selectedNoticeCat, setSelectedNoticeCat] = useState<'All' | NoticeCategory>(() =>
    getCategoryForNoticeRoute(route)
  );
  const [noticeBoardScope, setNoticeBoardScope] = useState<'all' | 'central' | 'department'>('all');
  const [noticeQuery, setNoticeQuery] = useState('');
  const [galleryCategory, setGalleryCategory] =
    useState<'All' | GalleryItemRecord['category']>('All');
  const [activeMedia, setActiveMedia] = useState<GalleryItemRecord | null>(null);
  const [previewForm, setPreviewForm] = useState<DigitalFormItem | null>(null);
  const [formFieldValues, setFormFieldValues] = useState<Record<string, string>>({});
  const [officialFormCat, setOfficialFormCat] = useState<
    'All' | OfficialFormItem['category']
  >('All');
  const [officialFormQuery, setOfficialFormQuery] = useState<string>('');
  const [copiedContact, setCopiedContact] = useState<string | null>(null);

  const deptGroupsRef = useRef<HTMLDivElement>(null);
  const noticesBoardRef = useRef<HTMLDivElement>(null);
  const pendingNoticeCatRef = useRef<'All' | NoticeCategory | null>(null);
  const noticeFilterNavRef = useRef<HTMLElement>(null);
  const noticeFilterBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const noticeScopeGroupRef = useRef<HTMLDivElement>(null);
  const noticeScopeBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const queryClient = useQueryClient();

  function getDepartmentHref(dept: DepartmentRecord) {
    return `/academics/departments/${encodeURIComponent(dept.code.toLowerCase())}`;
  }

  function prefetchDepartment(dept: DepartmentRecord) {
    onPrefetchDepartment?.(dept);
    const codeKey = dept.code.trim().toUpperCase();
    void queryClient.prefetchQuery({
      queryKey: ['department', codeKey],
      queryFn: async () => {
        const res = await pustApi.getDepartmentByCode(codeKey);
        return res.department;
      },
      staleTime: 5 * 60 * 1000,
    });
  }

  function handleOpenDepartmentLink(dept: DepartmentRecord) {
    setOpeningDeptCode(dept.code);
  }

  async function handleCopyContact(val: string) {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedContact(val);
      window.setTimeout(() => {
        setCopiedContact((prev) => (prev === val ? null : prev));
      }, 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  function openFillableForm(form: DigitalFormItem) {
    setFormFieldValues({});
    setPreviewForm(form);
  }

  useEffect(() => {
    if (route === '/notices' && pendingNoticeCatRef.current) {
      setSelectedNoticeCat(pendingNoticeCatRef.current);
      pendingNoticeCatRef.current = null;
      return;
    }
    pendingNoticeCatRef.current = null;
    setSelectedNoticeCat(getCategoryForNoticeRoute(route));
  }, [route]);

  useEffect(() => {
    if (route !== '/notices' && !route.startsWith('/notices/')) return;
    const raf = window.requestAnimationFrame(() => {
      const container = noticeFilterNavRef.current;
      const idx = NOTICE_FILTERS.indexOf(selectedNoticeCat);
      const activeBtn = noticeFilterBtnRefs.current[selectedNoticeCat] ?? null;
      if (!container || !activeBtn || idx < 0) return;
      if (container.scrollWidth <= container.clientWidth) return;

      const prevBtn = idx > 0 ? noticeFilterBtnRefs.current[NOTICE_FILTERS[idx - 1]] ?? null : null;
      const nextBtn =
        idx < NOTICE_FILTERS.length - 1
          ? noticeFilterBtnRefs.current[NOTICE_FILTERS[idx + 1]] ?? null
          : null;

      const cRect = container.getBoundingClientRect();
      const aRect = activeBtn.getBoundingClientRect();
      const pRect = prevBtn ? prevBtn.getBoundingClientRect() : aRect;
      const nRect = nextBtn ? nextBtn.getBoundingClientRect() : aRect;

      const viewWidth = container.clientWidth;
      const maxScroll = container.scrollWidth - viewWidth;
      const activeCenter = aRect.left - cRect.left + container.scrollLeft + aRect.width / 2;
      let target = activeCenter - viewWidth / 2;

      const leftEdge = pRect.left - cRect.left + container.scrollLeft - 16;
      const rightEdge = nRect.right - cRect.left + container.scrollLeft + 16;

      if (rightEdge - leftEdge <= viewWidth) {
        if (target > leftEdge) target = leftEdge;
        if (target + viewWidth < rightEdge) target = rightEdge - viewWidth;
      }

      const clamped = Math.max(0, Math.min(maxScroll, target));
      container.scrollTo({ left: clamped, behavior: 'smooth' });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [selectedNoticeCat, route]);

  useEffect(() => {
    if (route !== '/notices' && !route.startsWith('/notices/')) return;
    const raf = window.requestAnimationFrame(() => {
      const container = noticeScopeGroupRef.current;
      const order: Array<'all' | 'central' | 'department'> = ['all', 'central', 'department'];
      const idx = order.indexOf(noticeBoardScope);
      const activeBtn = noticeScopeBtnRefs.current[noticeBoardScope] ?? null;
      if (!container || !activeBtn || idx < 0) return;
      if (container.scrollWidth <= container.clientWidth) return;

      const prevBtn = idx > 0 ? noticeScopeBtnRefs.current[order[idx - 1]] ?? null : null;
      const nextBtn =
        idx < order.length - 1 ? noticeScopeBtnRefs.current[order[idx + 1]] ?? null : null;

      const cRect = container.getBoundingClientRect();
      const aRect = activeBtn.getBoundingClientRect();
      const pRect = prevBtn ? prevBtn.getBoundingClientRect() : aRect;
      const nRect = nextBtn ? nextBtn.getBoundingClientRect() : aRect;

      const viewWidth = container.clientWidth;
      const maxScroll = container.scrollWidth - viewWidth;
      const activeCenter = aRect.left - cRect.left + container.scrollLeft + aRect.width / 2;
      let target = activeCenter - viewWidth / 2;

      const leftEdge = pRect.left - cRect.left + container.scrollLeft - 8;
      const rightEdge = nRect.right - cRect.left + container.scrollLeft + 8;

      if (rightEdge - leftEdge <= viewWidth) {
        if (target > leftEdge) target = leftEdge;
        if (target + viewWidth < rightEdge) target = rightEdge - viewWidth;
      }

      const clamped = Math.max(0, Math.min(maxScroll, target));
      container.scrollTo({ left: clamped, behavior: 'smooth' });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [noticeBoardScope, route]);

  useEffect(() => {
    setOpeningDeptCode(null);
  }, [pathname]);

  useEffect(() => {
    if (!openingDeptCode) return;
    const timer = window.setTimeout(() => {
      setOpeningDeptCode(null);
    }, 15000);
    return () => window.clearTimeout(timer);
  }, [openingDeptCode]);

  useEffect(() => {
    if (!activeMedia && !previewForm) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setActiveMedia(null);
        setPreviewForm(null);
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [activeMedia, previewForm]);

  const [inqName, setInqName] = useState('');
  const [inqEmail, setInqEmail] = useState('');
  const [inqPhone, setInqPhone] = useState('');
  const [inqProgram, setInqProgram] =
    useState<InquiryRecord['programLevel']>('Undergraduate (GST)');
  const [inqDept, setInqDept] = useState('');
  const [inqMessage, setInqMessage] = useState('');

  useEffect(() => {
    if (!inqDept && departments[0]?.code) {
      setInqDept(departments[0].code);
    }
  }, [departments, inqDept]);
  const [inqSubmitting, setInqSubmitting] = useState(false);
  const [inqSuccess, setInqSuccess] = useState<{ referenceCode: string; email: string } | null>(null);
  const [inqError, setInqError] = useState<string | null>(null);

  // Public Status Tracker on Admissions
  const [statusQuery, setStatusQuery] = useState('');
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusResult, setStatusResult] = useState<PublicStatusLookupResult | null>(null);

  const filteredDepartments = useMemo(() => {
    return departments.filter((d) => {
      const matchesFaculty = selectedFaculty === 'All' || d.faculty === selectedFaculty;
      const q = deptQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.code.toLowerCase().includes(q) ||
        (d.officialCode || '').toLowerCase().includes(q) ||
        d.faculty.toLowerCase().includes(q) ||
        d.chairmanName.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q) ||
        d.researchFocus.some((focus) => focus.toLowerCase().includes(q));
      return matchesFaculty && matchesQuery;
    });
  }, [departments, selectedFaculty, deptQuery]);

  const filteredNotices = useMemo(() => {
    return notices.filter((n) => {
      const matchesCat = selectedNoticeCat === 'All' || n.category === selectedNoticeCat;
      const matchesScope =
        noticeBoardScope === 'all' ||
        (noticeBoardScope === 'central' && n.boardScope === 'central') ||
        (noticeBoardScope === 'department' && n.boardScope !== 'central');
      const q = noticeQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.referenceNo.toLowerCase().includes(q) ||
        n.summary.toLowerCase().includes(q) ||
        n.departmentCode.toLowerCase().includes(q);
      return matchesCat && matchesScope && matchesQuery;
    });
  }, [notices, selectedNoticeCat, noticeBoardScope, noticeQuery]);

  async function handleInquirySubmit(e: FormEvent) {
    e.preventDefault();
    setInqError(null);
    setInqSuccess(null);
    setInqSubmitting(true);
    try {
      const inquiry = await onSubmitInquiry({
        fullName: inqName,
        email: inqEmail,
        phone: inqPhone,
        programLevel: inqProgram,
        departmentCode: inqDept,
        message: inqMessage,
      });
      setInqSuccess({
        referenceCode: inquiry.referenceCode || inquiry.id,
        email: inquiry.email,
      });
      setStatusQuery(inquiry.referenceCode || inquiry.id);
      setInqName('');
      setInqEmail('');
      setInqPhone('');
      setInqMessage('');
    } catch (err) {
      setInqError(err instanceof Error ? err.message : 'Unable to submit inquiry.');
    } finally {
      setInqSubmitting(false);
    }
  }

  async function handleCheckStatus(e: FormEvent, overrideQuery?: string) {
    e.preventDefault();
    const q = (overrideQuery ?? statusQuery).trim();
    if (!q) return;
    setStatusLoading(true);
    setStatusError(null);
    try {
      const res = await pustApi.checkPublicStatus(q);
      setStatusResult(res.result);
    } catch (err) {
      setStatusResult(null);
      setStatusError(
        err instanceof Error ? err.message : 'No inquiry or pending portal account found.'
      );
    } finally {
      setStatusLoading(false);
    }
  }

  // 1. ABOUT PAGES (/about/*)
  if (route.startsWith('/about')) {
    const activeSlug =
      route === '/about/history'
        ? 'history'
        : route === '/about/mission-vision'
        ? 'mission-vision'
        : route === '/about/plans'
        ? 'plans'
        : 'our-university';

    const activeSection = aboutSections.find((s) => s.slug === activeSlug) || null;

    const aboutTabs: Array<{ label: string; route: AppRoute; slug: string }> = [
      { label: 'Our University', route: '/about/our-university', slug: 'our-university' },
      { label: 'Mission & Vision', route: '/about/mission-vision', slug: 'mission-vision' },
      { label: 'History', route: '/about/history', slug: 'history' },
      { label: 'Strategic Plans', route: '/about/plans', slug: 'plans' },
    ];
    const activeTabLabel =
      aboutTabs.find((t) => t.slug === activeSlug)?.label || 'About PUST';

    return (
      <main className="flex-1 bg-[var(--app-bg)]">
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-10">
          <div className="border-b border-stone-200 dark:border-zinc-800 pb-6 space-y-4">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-pust-700 dark:text-emerald-400">
              About Pabna University of Science &amp; Technology
            </p>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <h1 className="font-serif text-fluid-h1 font-semibold text-slate-950 dark:text-zinc-100 tracking-tight">
                {activeSection?.title || activeTabLabel}
              </h1>
              <EditTriggerButton
                target={{ kind: 'about', slug: activeSlug }}
                label="Edit Section"
              />
            </div>
            <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-2 -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
              {aboutTabs.map((tab) => (
                <Link
                  key={tab.route}
                  href={tab.route}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeSlug === tab.slug
                      ? 'bg-pust-700 text-white border border-pust-700 shadow-xs'
                      : 'bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 hover:border-pust-600 dark:hover:border-emerald-500 hover:text-pust-800 dark:hover:text-emerald-400'
                  }`}
                >
                  {tab.label}
                </Link>
              ))}
            </div>
          </div>

          <SubPagePanel subKey={activeSlug} className="space-y-10">
          {loadingData && !activeSection ? (
            <HeroSummarySkeleton />
          ) : !activeSection ? (
            <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-[var(--app-surface-2)] p-6 space-y-3">
              <p className="text-sm text-slate-700 dark:text-zinc-300">
                {dataError || `Content for "${activeTabLabel}" has not been published yet.`}
              </p>
              {dataError && onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-pust-700 text-white hover:bg-pust-800 cursor-pointer"
                >
                  Retry Loading
                </button>
              )}
            </div>
          ) : activeSlug === 'mission-vision' && activeSection.body ? (
            <div className="editable-region grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {(() => {
                const parts = activeSection.body.split(/\n\s*Our Vision\s*\n/i);
                const missionPart = (parts[0] || '').replace(/^Our Mission\s*\n/i, '').trim();
                const visionPart = (parts[1] || '').trim();
                const missionLines = missionPart
                  .split('\n')
                  .map((l) => l.trim())
                  .filter(Boolean);
                const introLines = missionLines.filter((l) => !l.startsWith('•'));
                const bulletLines = missionLines
                  .filter((l) => l.startsWith('•'))
                  .map((l) => l.replace(/^•\s*/, ''));

                return (
                  <>
                    <MotionReveal className={visionPart ? 'lg:col-span-7 space-y-4' : 'lg:col-span-12 space-y-4'}>
                      <h2 className="font-serif text-2xl font-semibold text-slate-950 dark:text-zinc-100">
                        Our Mission
                      </h2>
                      {introLines.map((line, i) => (
                        <p key={i} className={`text-[15.5px] leading-[1.78] text-slate-800 dark:text-zinc-200 ${visionPart ? '' : 'max-w-[66ch]'}`}>
                          {line}
                        </p>
                      ))}
                      {bulletLines.length > 0 && (
                        <ul className={`list-disc pl-5 space-y-2.5 text-[15.5px] leading-[1.75] text-slate-800 dark:text-zinc-200 pt-1 prose-justify ${visionPart ? '' : 'max-w-[66ch]'}`}>
                          {bulletLines.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      )}
                    </MotionReveal>

                    {visionPart && (
                      <MotionReveal delay={0.08} className="lg:col-span-5 space-y-3">
                        <h2 className="font-serif text-2xl font-semibold text-slate-950 dark:text-zinc-100">
                          Our Vision
                        </h2>
                        <blockquote className="rounded-2xl border border-stone-200 dark:border-zinc-800 card-surface-gradient-alt p-6 font-serif text-lg sm:text-xl italic leading-relaxed text-slate-950 dark:text-zinc-100 text-left">
                          {visionPart}
                        </blockquote>
                      </MotionReveal>
                    )}
                  </>
                );
              })()}
            </div>
          ) : activeSlug === 'our-university' ? (
            <div className="editable-region grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <MotionReveal className={profile ? 'lg:col-span-7' : 'lg:col-span-12'}>
                <p className={`flow-root prose-justify ${profile ? '' : 'max-w-[66ch] '}text-[15.5px] sm:text-base leading-[1.78] text-slate-800 dark:text-zinc-200 whitespace-pre-line first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:float-left first-letter:mr-3.5 first-letter:leading-[0.86] first-letter:text-pust-800 dark:first-letter:text-emerald-400`}>
                  {activeSection.body}
                </p>
              </MotionReveal>

              {profile && (
                <MotionReveal delay={0.08} className="lg:col-span-5 space-y-5">
                  <div className="editable-region space-y-2">
                    <div className="flex justify-end empty:hidden">
                      <EditTriggerButton
                        target={{ kind: 'milestones' }}
                        label="Edit Campus Photo"
                        variant="compact"
                      />
                    </div>
                    <ResilientImage
                      src={resolved.aboutExtras.campusImage}
                      alt="PUST Rajapur Campus"
                      caption={resolved.aboutExtras.campusCaption}
                      className="w-full aspect-[4/3] object-cover"
                      priority
                    />
                  </div>
                  <dl className="rounded-2xl border border-stone-200 dark:border-zinc-800 card-surface-gradient-alt divide-y divide-stone-200 dark:divide-zinc-800 text-sm overflow-hidden">
                    <div className="px-4 py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                      <dt className="text-slate-700 dark:text-zinc-300 font-medium">Established</dt>
                      <dd className="font-mono font-semibold text-slate-950 dark:text-zinc-100 sm:text-right">
                        {profile.establishedYear} (Act No. 43 of 2001)
                      </dd>
                    </div>
                    <div className="px-4 py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                      <dt className="text-slate-700 dark:text-zinc-300 font-medium">Campus Area</dt>
                      <dd className="font-mono font-semibold text-slate-950 dark:text-zinc-100 sm:text-right">
                        {profile.campusAcres} Acres · Rajapur, Pabna
                      </dd>
                    </div>
                    <div className="px-4 py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                      <dt className="text-slate-700 dark:text-zinc-300 font-medium">Faculties &amp; Departments</dt>
                      <dd className="font-mono font-semibold text-slate-950 dark:text-zinc-100 sm:text-right">
                        {profile.facultiesCount} Faculties · {profile.departmentsCount} Departments
                      </dd>
                    </div>
                    {profile.convocationDate && (
                      <div className="px-4 py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                        <dt className="text-slate-700 dark:text-zinc-300 font-medium">First Convocation</dt>
                        <dd className="font-mono font-semibold text-pust-800 dark:text-emerald-400 sm:text-right">
                          {profile.convocationDate}
                        </dd>
                      </div>
                    )}
                  </dl>
                </MotionReveal>
              )}
            </div>
          ) : activeSlug === 'history' ? (
            <div className="editable-region grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <MotionReveal className="lg:col-span-7">
                <p className="flow-root prose-justify text-[15.5px] sm:text-base leading-[1.78] text-slate-800 dark:text-zinc-200 whitespace-pre-line first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:float-left first-letter:mr-3.5 first-letter:leading-[0.86] first-letter:text-pust-800 dark:first-letter:text-emerald-400">
                  {activeSection.body}
                </p>
              </MotionReveal>

              <MotionReveal delay={0.08} className="lg:col-span-5 space-y-5">
                <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 card-surface-gradient overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-stone-200 dark:border-zinc-800 bg-[var(--app-surface-2)]">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-pust-800 dark:text-emerald-400 text-left">
                      Founding Charter &amp; Key Dates
                    </p>
                  </div>
                  <dl className="divide-y divide-stone-200 dark:divide-zinc-800 text-sm">
                    <div className="px-5 py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                      <dt className="text-slate-700 dark:text-zinc-300 font-medium">Act Enacted</dt>
                      <dd className="font-mono font-semibold text-slate-950 dark:text-zinc-100 sm:text-right">
                        15 July 2001 (Act No. 43)
                      </dd>
                    </div>
                    <div className="px-5 py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                      <dt className="text-slate-700 dark:text-zinc-300 font-medium">Curriculum Launch</dt>
                      <dd className="font-mono font-semibold text-slate-950 dark:text-zinc-100 sm:text-right">
                        05 June 2008
                      </dd>
                    </div>
                    <div className="px-5 py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                      <dt className="text-slate-700 dark:text-zinc-300 font-medium">Gazette Operational</dt>
                      <dd className="font-mono font-semibold text-slate-950 dark:text-zinc-100 sm:text-right">
                        12 October 2008
                      </dd>
                    </div>
                    {profile && (
                      <div className="px-5 py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                        <dt className="text-slate-700 dark:text-zinc-300 font-medium">Campus Footprint</dt>
                        <dd className="font-mono font-semibold text-slate-950 dark:text-zinc-100 sm:text-right">
                          {profile.campusAcres} Acres · Rajapur, Pabna
                        </dd>
                      </div>
                    )}
                    {profile?.convocationDate && (
                      <div className="px-5 py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                        <dt className="text-slate-700 dark:text-zinc-300 font-medium">First Convocation</dt>
                        <dd className="font-mono font-semibold text-pust-700 dark:text-emerald-400 sm:text-right">
                          {profile.convocationDate}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>
              </MotionReveal>
            </div>
          ) : (
            <div className="editable-region grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <MotionReveal className="lg:col-span-7">
                <p className="flow-root prose-justify text-[15.5px] sm:text-base leading-[1.78] text-slate-800 dark:text-zinc-200 whitespace-pre-line first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:float-left first-letter:mr-3.5 first-letter:leading-[0.86] first-letter:text-pust-800 dark:first-letter:text-emerald-400">
                  {activeSection.body}
                </p>
              </MotionReveal>
              <MotionReveal delay={0.08} className="lg:col-span-5">
                <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 card-surface-gradient overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-stone-200 dark:border-zinc-800 bg-[var(--app-surface-2)]">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-pust-800 dark:text-emerald-400 text-left">
                      Strategic Priorities
                    </p>
                  </div>
                  <ul className="divide-y divide-stone-200 dark:divide-zinc-800 text-sm">
                    <li className="px-5 py-3 flex items-center justify-between gap-4">
                      <span className="font-medium text-slate-800 dark:text-zinc-200">OBE Curriculum &amp; IQAC</span>
                      <span className="font-mono text-xs font-semibold text-pust-800 dark:text-emerald-400">Active</span>
                    </li>
                    <li className="px-5 py-3 flex items-center justify-between gap-4">
                      <span className="font-medium text-slate-800 dark:text-zinc-200">RTTC &amp; IIED Research Grants</span>
                      <span className="font-mono text-xs font-semibold text-pust-800 dark:text-emerald-400">Expanding</span>
                    </li>
                    <li className="px-5 py-3 flex items-center justify-between gap-4">
                      <span className="font-medium text-slate-800 dark:text-zinc-200">Digital Campus Portal</span>
                      <span className="font-mono text-xs font-semibold text-pust-800 dark:text-emerald-400">Unified</span>
                    </li>
                    <li className="px-5 py-3 flex items-center justify-between gap-4">
                      <span className="font-medium text-slate-800 dark:text-zinc-200">Residential Halls &amp; Library</span>
                      <span className="font-mono text-xs font-semibold text-pust-800 dark:text-emerald-400">Upgrading</span>
                    </li>
                  </ul>
                </div>
              </MotionReveal>
            </div>
          )}

          {activeSlug === 'history' && profile && (
            <div className="editable-region pt-8 border-t border-stone-200 dark:border-zinc-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-mono text-xs uppercase tracking-widest text-pust-800 dark:text-emerald-400">
                  Institutional Chronology
                </p>
                <EditTriggerButton
                  target={{ kind: 'milestones' }}
                  label="Edit Milestones & Photo"
                  variant="compact"
                />
              </div>
              {resolved.aboutExtras.milestones.length === 0 ? (
                <p className="text-sm text-slate-600 dark:text-zinc-400">No chronology milestones published yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-stretch">
                  {resolved.aboutExtras.milestones.map((m, idx) => {
                    const milestoneStyle =
                      idx % 2 === 0
                        ? 'card-surface-gradient border-stone-200 dark:border-zinc-800 hover:border-pust-700/45 dark:hover:border-emerald-500/45'
                        : 'card-surface-gradient-alt border-stone-200 dark:border-zinc-800 hover:border-pust-700/45 dark:hover:border-emerald-500/45';
                    return (
                      <MotionCard
                        key={`${m.year}-${idx}`}
                        delay={idx * 0.04}
                        className={`h-full flex flex-col p-5 space-y-1.5 rounded-2xl border transition-colors ${milestoneStyle}`}
                      >
                        <p className="font-mono text-xs font-semibold text-pust-800 dark:text-emerald-400 tabular-nums">
                          {m.year}
                        </p>
                        <h2 className="font-serif text-base font-medium text-slate-900 dark:text-zinc-100 text-left">
                          {m.title}
                        </h2>
                        <p className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed text-left">
                          {m.detail}
                        </p>
                      </MotionCard>
                    );
                  })}
                </div>
              )}
            </div>
          )}
          </SubPagePanel>
        </section>
      </main>
    );
  }

  // 2. ACADEMIC PAGES (/academics/*)
  if (route.startsWith('/academics')) {
    const academicSubTabs: Array<{
      label: string;
      route: AppRoute;
      matchRoutes?: AppRoute[];
    }> = [
      { label: 'Overview', route: '/academics', matchRoutes: ['/academics'] },
      {
        label: 'Departments',
        route: '/academics/departments',
        matchRoutes: ['/academics/departments', '/academics/chairmen'],
      },
      {
        label: 'Faculties & Deans',
        route: '/academics/faculty',
        matchRoutes: ['/academics/faculty', '/academics/deans'],
      },
      { label: 'Programs', route: '/academics/programs' },
      { label: 'Calendar', route: '/academics/calendar' },
      { label: 'Forms', route: '/academics/forms-download' },
      { label: 'Scholarships', route: '/academics/scholarship' },
      { label: 'Seminars', route: '/academics/seminars' },
      {
        label: 'Research',
        route: '/academics/publications',
        matchRoutes: ['/academics/publications', '/academics/journals'],
      },
    ];

    const isAcademicsLanding = route === '/academics';
    const isFacultiesView = route === '/academics/faculty' || route === '/academics/deans';
    const isResearchView = route === '/academics/journals' || route === '/academics/publications';
    const activeHeading = isAcademicsLanding
      ? 'Academics & Constituent Faculties'
      : route === '/academics/programs'
      ? 'Academic Programs'
      : isFacultiesView
      ? 'Faculties & Deans'
      : route === '/academics/calendar'
      ? 'Academic Calendar'
      : route === '/academics/forms-download'
      ? 'Forms Download'
      : route === '/academics/scholarship'
      ? 'Scholarships'
      : route === '/academics/seminars'
      ? 'Seminars & Workshops'
      : route === '/academics/publications'
      ? 'Publications & Research'
      : isResearchView
      ? 'University Journals & Research'
      : 'Departments & Chairmen';

    const activeSubtitle = isAcademicsLanding
      ? 'Outcome-Based Education across five constituent faculties, twenty-one departments, and multidisciplinary laboratories at Rajapur, Pabna.'
      : route === '/academics/programs'
      ? 'Undergraduate, postgraduate, and doctoral pathways governed by the PUST Academic Ordinance.'
      : isFacultiesView
      ? 'Faculty leadership, Dean offices, and departmental affiliation across all academic disciplines.'
      : route === '/academics/calendar'
      ? 'Official semester schedules, term-end examinations, Convocation dates, and campus holidays.'
      : route === '/academics/forms-download'
      ? 'Fillable university requisition forms and official registrar templates.'
      : route === '/academics/scholarship'
      ? 'Merit awards, UGC stipends, research fellowships, and residential fee waivers.'
      : route === '/academics/seminars'
      ? 'University symposia, IQAC curriculum workshops, and departmental colloquia.'
      : route === '/academics/publications'
      ? 'Peer-reviewed faculty publications, department research output indices, and university periodicals across five faculties.'
      : isResearchView
      ? 'Official peer-reviewed periodicals of Pabna University of Science and Technology alongside recent faculty research.'
      : 'Browse all academic departments, chairmen, intake seats, and research groups by faculty.';

    const totalTeachers =
      departments.some((d) => (d.facultyCount ?? 0) > 0)
        ? departments.reduce((sum, d) => sum + (d.facultyCount ?? 0), 0)
        : profile?.facultyMembersCount ?? 0;

    return (
      <main className="flex-1 bg-[var(--app-bg)]">
        <header className="bg-gradient-to-br from-pust-900 via-pust-800 to-pust-700 text-white border-b border-gold-500/35">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 lg:py-12">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-3 max-w-3xl">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-gold-300/95 font-medium text-left">
                  Pabna University of Science and Technology · Academic Portal
                </p>
                <h1 className="font-serif text-fluid-h1 font-semibold text-white tracking-tight [text-wrap:balance] text-left">
                  {activeHeading}
                </h1>
                <p className="text-sm sm:text-base text-stone-300 leading-relaxed max-w-2xl text-left">
                  {activeSubtitle}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-4 shrink-0 lg:border-l lg:border-white/15 lg:pl-8">
                <dl className="flex items-center gap-6 text-left">
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-wider text-stone-400">
                      Faculties
                    </dt>
                    <dd className="font-serif text-2xl font-semibold text-white tabular-nums">
                      {String(profile?.facultiesCount ?? 5).padStart(2, '0')}
                    </dd>
                  </div>
                  <div className="h-8 w-px bg-white/15" aria-hidden="true" />
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-wider text-stone-400">
                      Departments
                    </dt>
                    <dd className="font-serif text-2xl font-semibold text-white tabular-nums">
                      {departments.length > 0 ? departments.length : profile?.departmentsCount ?? 21}
                    </dd>
                  </div>
                  {totalTeachers > 0 && (
                    <>
                      <div className="h-8 w-px bg-white/15" aria-hidden="true" />
                      <div>
                        <dt className="font-mono text-[10px] uppercase tracking-wider text-stone-400">
                          Faculty
                        </dt>
                        <dd className="font-serif text-2xl font-semibold text-gold-300 tabular-nums">
                          {totalTeachers}
                        </dd>
                      </div>
                    </>
                  )}
                </dl>

                {isAcademicsLanding && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href="/academics/programs"
                      className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-white text-pust-950 hover:bg-gold-100 transition-colors whitespace-nowrap"
                    >
                      Degree Programs
                    </Link>
                    <Link
                      href="/academics/calendar"
                      className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-white/25 text-white hover:border-gold-300 hover:text-gold-200 transition-colors whitespace-nowrap"
                    >
                      Academic Calendar
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <nav
          aria-label="Academics sections"
          className="bg-white dark:bg-zinc-900 border-b border-stone-200 dark:border-zinc-800"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex overflow-x-auto no-scrollbar gap-1 -mx-2 px-2 py-2.5">
              {academicSubTabs.map((tab) => {
                const isActive = tab.matchRoutes
                  ? tab.matchRoutes.includes(route)
                  : route === tab.route;
                return (
                  <Link
                    key={tab.route}
                    href={tab.route}
                    onClick={() => {
                      if (tab.route === '/academics/departments' || tab.route === '/academics') {
                        setSelectedFaculty('All');
                      }
                    }}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-pust-700 text-white'
                        : 'text-slate-700 dark:text-zinc-300 hover:bg-[var(--app-surface-2)] hover:text-pust-800 dark:hover:text-emerald-400'
                    }`}
                  >
                    {tab.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 space-y-10">

          <SubPagePanel subKey={activeHeading}>
          {route !== '/academics/departments' &&
          route !== '/academics' &&
          route !== '/academics/chairmen' &&
          !isResearchView &&
          loadingData &&
          !profile ? (
            <CardsGridSkeleton count={4} />
          ) : route !== '/academics/departments' &&
            route !== '/academics' &&
            route !== '/academics/chairmen' &&
            !isResearchView &&
            !profile ? (
            <div className="p-6 rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 space-y-3">
              <p className="text-sm text-red-800 dark:text-red-300">
                {dataError || 'Academic configuration data is unavailable.'}
              </p>
              {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-pust-700 text-white hover:bg-pust-800 cursor-pointer"
                  >
                    Retry Loading
                  </button>
                )}
              </div>
            ) : route === '/academics/programs' ? (
              <div className="editable-region space-y-8">
                <div className="flex justify-end empty:hidden">
                  <EditTriggerButton
                    target={{ kind: 'degree-programs' }}
                    label="Edit Programs"
                    variant="compact"
                  />
                </div>
                {resolved.academicExtras.degreePrograms.length === 0 ? (
                  <div className="p-8 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-[var(--app-surface-2)] text-sm text-slate-600 dark:text-zinc-400">
                    No academic degree programs have been published yet.
                  </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                  {resolved.academicExtras.degreePrograms.map((prog, idx) => (
                    <MotionCard
                      key={`${prog.level}-${idx}`}
                      delay={idx * 0.04}
                      className={`h-full flex flex-col justify-between p-6 rounded-2xl border border-stone-200 dark:border-zinc-800 hover:border-pust-700/45 dark:hover:border-emerald-500/45 space-y-4 transition-colors ${
                        idx % 2 === 0 ? 'card-surface-gradient' : 'card-surface-gradient-alt'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <p className="font-mono text-xs uppercase tracking-wider font-semibold text-pust-800 dark:text-emerald-400 text-left">
                          {prog.duration}
                        </p>
                        <h2 className="font-serif text-2xl font-medium text-slate-900 dark:text-zinc-100">{prog.level}</h2>
                        <p className="text-sm font-medium text-slate-800 dark:text-zinc-200 leading-relaxed text-left">
                          {prog.degrees}
                        </p>
                      </div>
                      <dl className="pt-3 border-t border-stone-200 dark:border-zinc-800 space-y-1.5 text-xs">
                        <div className="flex justify-between gap-4">
                          <dt className="text-slate-500 dark:text-zinc-400">Credit Structure</dt>
                          <dd className="font-mono text-slate-900 dark:text-zinc-100 text-right">{prog.credits}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-slate-500 dark:text-zinc-400">Admission Pathway</dt>
                          <dd className="text-right text-slate-800 dark:text-zinc-200">{prog.entry}</dd>
                        </div>
                      </dl>
                    </MotionCard>
                  ))}
                </div>
              )}

              {/* Official PUST Specialized Institute (IIED) */}
              <MotionReveal className="card-surface-gradient-alt rounded-2xl border border-stone-200 dark:border-zinc-800 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="space-y-1.5 max-w-3xl">
                  <p className="font-mono text-xs uppercase tracking-widest text-pust-800 dark:text-emerald-400 text-left">
                    University Institute · pust.ac.bd/academic/Institute
                  </p>
                  <h2 className="font-serif text-xl sm:text-2xl font-medium text-slate-900 dark:text-zinc-100">
                    Institute of Innovation and Entrepreneurship Development (IIED)
                  </h2>
                  <p className="text-sm text-slate-700 dark:text-zinc-300 leading-relaxed">
                    Dedicated PUST institute advancing applied technology transfer, startup incubation,
                    interdisciplinary policy research, and industry-academia collaboration across
                    engineering, science, and business faculties.
                  </p>
                </div>
                <a
                  href="https://pust.ac.bd/academic/Institute"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-pust-900 dark:text-emerald-400 hover:border-pust-800 dark:hover:border-emerald-400 whitespace-nowrap shrink-0 self-start lg:self-center"
                >
                  Official IIED Portal
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </MotionReveal>

              <MotionReveal delay={0.05} className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-xl border border-stone-200 dark:border-zinc-800 card-surface-gradient">
                <p className="text-sm text-slate-700 dark:text-zinc-300">
                  All degree programs operate under the Outcome-Based Education (OBE) framework and
                  4.00 grading ordinance.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/governance/academic-ordinance#cgpa-calculator"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-pust-700 dark:border-emerald-500/60 text-pust-800 dark:text-emerald-400 hover:bg-pust-50 dark:hover:bg-emerald-950/30 transition-colors cursor-pointer"
                  >
                    <Calculator className="w-3.5 h-3.5" />
                    SGPA / CGPA Calculator
                  </Link>
                  <button
                    type="button"
                    onClick={() => onNavigate('/governance/academic-ordinance')}
                    className="px-4 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 hover:border-pust-700 dark:hover:border-emerald-500 hover:text-pust-800 dark:hover:text-emerald-400 cursor-pointer"
                  >
                    Academic Ordinance
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/academics/departments')}
                    className="px-4 py-2 text-xs font-medium rounded-lg bg-pust-700 text-white hover:bg-pust-800 cursor-pointer"
                  >
                    {departments.length > 0
                      ? `Browse ${departments.length} Departments`
                      : 'Browse Departments'}
                  </button>
                </div>
              </MotionReveal>
            </div>
          ) : isFacultiesView ? (
            <div className="editable-region space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-600 dark:text-zinc-400">
                  Unified directory of {resolved.academicExtras.facultyDeans.length} Academic
                  Faculties, Dean profiles (verified via{' '}
                  <span className="font-mono text-xs">pust.ac.bd</span>), and{' '}
                  {departments.length > 0
                    ? `${departments.length} constituent departments.`
                    : 'constituent departments.'}
                </p>
                <EditTriggerButton
                  target={{ kind: 'faculty-deans' }}
                  label="Edit Faculty Deans"
                  variant="compact"
                />
              </div>

              {resolved.academicExtras.facultyDeans.length === 0 && (
                <div className="p-8 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-[var(--app-surface-2)] text-sm text-slate-600 dark:text-zinc-400">
                  No faculty dean records have been published yet.
                </div>
              )}

              {resolved.academicExtras.facultyDeans.map((fac, idx) => {
                const facDepts = departments.filter((d) => d.faculty === fac.faculty);
                const facTeachers = facDepts.reduce((s, d) => s + (d.facultyCount ?? 0), 0);
                const facWorks = facDepts.reduce((s, d) => s + (d.researchTotal ?? 0), 0);
                const isCopied = copiedContact === fac.email;
                const facSurface =
                  idx % 2 === 0
                    ? 'card-surface-gradient border-stone-200 dark:border-zinc-800'
                    : 'card-surface-gradient-alt border-stone-200 dark:border-zinc-800';

                return (
                  <MotionCard
                    key={fac.faculty}
                    delay={idx * 0.04}
                    className={`rounded-2xl border ${facSurface} overflow-hidden`}
                  >
                    <div className="px-6 py-5 border-b border-stone-200 dark:border-zinc-800 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                      <div className="lg:col-span-6 space-y-1.5">
                        <p className="font-mono text-xs text-pust-800 dark:text-emerald-400 tabular-nums">
                          {fac.code.split('·')[0].trim()} · {facDepts.length}{' '}
                          {facDepts.length === 1 ? 'Department' : 'Departments'}
                          {facTeachers > 0 ? ` · ${facTeachers} Teachers` : ''}
                          {facWorks > 0 ? ` · ${facWorks.toLocaleString('en-US')} Research Works` : ''}
                        </p>
                        <h2 className="font-serif text-2xl font-medium text-slate-900 dark:text-zinc-100">
                          {fac.faculty}
                        </h2>
                      </div>

                      <div className="lg:col-span-6 lg:border-l lg:border-stone-200 dark:lg:border-zinc-800 lg:pl-6 space-y-1.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-serif font-medium text-slate-900 dark:text-zinc-100 text-left">
                            Dean: {fac.dean}
                          </p>
                          {typeof fac.publicationCount === 'number' && (
                            <span className="font-mono text-[11px] font-semibold text-pust-800 dark:text-emerald-400 tabular-nums">
                              {fac.publicationCount} Dean Publications
                            </span>
                          )}
                        </div>
                        {fac.qualification && (
                          <p className="text-slate-700 dark:text-zinc-300 leading-relaxed text-left">{fac.qualification}</p>
                        )}
                        {fac.researchArea && (
                          <p className="text-slate-600 dark:text-zinc-400 leading-relaxed text-left">
                            Research Focus: <span className="text-slate-800 dark:text-zinc-200">{fac.researchArea}</span>
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <a
                            href={`mailto:${fac.email}`}
                            className="inline-flex items-center gap-1.5 font-mono text-xs text-pust-800 dark:text-emerald-400 hover:underline"
                          >
                            <Mail className="w-3.5 h-3.5 shrink-0" />
                            {fac.email}
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCopyContact(fac.email)}
                            aria-label={`Copy ${fac.email}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[11px] font-medium text-slate-700 dark:text-zinc-200 hover:border-pust-700 dark:hover:border-emerald-500 hover:text-pust-800 dark:hover:text-emerald-400 cursor-pointer"
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                Copy
                              </>
                            )}
                          </button>
                          {fac.phone && (
                            <a
                              href={`tel:${fac.phone}`}
                              className="inline-flex items-center gap-1 font-mono text-xs text-slate-700 dark:text-zinc-300 hover:text-pust-800 dark:hover:text-emerald-400"
                            >
                              <Phone className="w-3.5 h-3.5 shrink-0" />
                              {fac.phone}
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="px-6 py-4 bg-white/95 dark:bg-zinc-900/75 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {facDepts.map((dept) => {
                          const isOpening = openingDeptCode === dept.code;
                          return (
                            <Link
                              key={dept.id}
                              href={getDepartmentHref(dept)}
                              prefetch={true}
                              aria-busy={isOpening}
                              onMouseEnter={() => prefetchDepartment(dept)}
                              onFocus={() => prefetchDepartment(dept)}
                              onClick={() => handleOpenDepartmentLink(dept)}
                              className={`inline-flex items-center px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                                isOpening
                                  ? 'border-pust-700 dark:border-emerald-500 bg-pust-50 dark:bg-emerald-950/40 text-pust-800 dark:text-emerald-300'
                                  : 'border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 hover:border-pust-700 dark:hover:border-emerald-500 hover:text-pust-800 dark:hover:text-emerald-300'
                              }`}
                            >
                              {isOpening && (
                                <Loader2 className="w-3 h-3 animate-spin text-pust-800 dark:text-emerald-400 mr-1.5 shrink-0" />
                              )}
                              <span className="font-mono text-pust-800 dark:text-emerald-400 mr-1.5 tabular-nums">
                                {dept.officialCode || dept.code}
                              </span>
                              {dept.name}
                            </Link>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFaculty(fac.faculty);
                          onNavigate('/academics/departments');
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-pust-900 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                      >
                        Directory
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </MotionCard>
                );
              })}
            </div>
          ) : route === '/academics/forms-download' ? (
            (() => {
              const officialForms = resolved.academicExtras.officialForms || [];
              const officialCategories: Array<'All' | OfficialFormItem['category']> = [
                'All',
                'Student & Academic',
                'Faculty, Officer & Leave',
                'Accounts & Transport',
              ];
              const qForm = officialFormQuery.trim().toLowerCase();
              const visibleOfficialForms = officialForms.filter((item) => {
                const matchesCat =
                  officialFormCat === 'All' || item.category === officialFormCat;
                const matchesQ =
                  !qForm ||
                  item.title.toLowerCase().includes(qForm) ||
                  item.category.toLowerCase().includes(qForm) ||
                  String(item.serial).includes(qForm);
                return matchesCat && matchesQ;
              });

              return (
                <div className="editable-region space-y-8">
                  <MotionReveal className="p-5 rounded-2xl card-surface-gradient-alt border border-slate-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-xs uppercase tracking-wider text-pust-800 dark:text-emerald-400">
                        100% Paperless &amp; Official Download Hub
                      </p>
                      <p className="text-sm text-slate-700 dark:text-zinc-300 mt-1">
                        Fill interactive digital portal forms online or download official PUST PDF and
                        DOCX forms published by the Registrar &amp; Controller of Examinations.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <EditTriggerButton
                        target={{ kind: 'download-forms' }}
                        label="Edit Forms"
                        variant="compact"
                      />
                      <button
                        type="button"
                        onClick={() => onNavigate('/verify')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-200 hover:border-pust-800 dark:hover:border-emerald-400 hover:text-pust-900 dark:hover:text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Verify Issued Documents
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </MotionReveal>

                  {/* Section 1: Interactive Fillable & Portal Workflows */}
                  <MotionReveal className="space-y-3">
                    <h2 className="font-serif text-xl font-medium text-slate-900 dark:text-zinc-100">
                      Interactive Fillable &amp; Portal Workflows
                    </h2>
                    {resolved.academicExtras.downloadForms.length === 0 ? (
                      <div className="p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--app-surface-2)] text-sm text-slate-600 dark:text-zinc-400">
                        No interactive fillable forms are currently configured.
                      </div>
                    ) : (
                      <div className="rounded-2xl divide-y divide-slate-200 dark:divide-zinc-800 border border-slate-200 dark:border-zinc-800 overflow-hidden card-surface-gradient shadow-xs">
                        {resolved.academicExtras.downloadForms.map((form) => (
                        <div
                          key={form.code}
                          className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[var(--app-surface-2)]/70 transition-colors"
                        >
                          <div className="space-y-1">
                            <p className="font-mono text-xs text-pust-800 dark:text-emerald-400 font-semibold">
                              {form.code}
                            </p>
                            <h3 className="font-serif text-lg font-medium text-slate-900 dark:text-zinc-100">
                              {form.title}
                            </h3>
                            <p className="text-xs text-slate-600 dark:text-zinc-400 text-left">
                              {form.office} — {form.note}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => openFillableForm(form)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 hover:border-pust-800 dark:hover:border-emerald-400 hover:text-pust-900 dark:hover:text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              Fill &amp; Print Form
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadPrintableFormHtml(form)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 hover:border-pust-800 dark:hover:border-emerald-400 hover:text-pust-900 dark:hover:text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <FileDown className="w-3.5 h-3.5" />
                              Blank HTML
                            </button>
                            <button
                              type="button"
                              onClick={() => onNavigate(form.portalTarget)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-pust-900 text-white hover:bg-pust-950 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {form.portalLabel}
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                      </div>
                    )}
                  </MotionReveal>

                  {/* Section 2: Official PUST PDF/DOCX Forms Directory */}
                  {officialForms.length > 0 && (
                    <MotionReveal className="space-y-4 pt-4 border-t border-slate-200 dark:border-zinc-800">
                      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                        <div>
                          <p className="font-mono text-xs uppercase tracking-widest text-lapis-700 dark:text-blue-400">
                            Direct Official Files (pust.ac.bd)
                          </p>
                          <h2 className="font-serif text-xl sm:text-2xl font-medium text-slate-900 dark:text-zinc-100 mt-1">
                            Official PUST Printable &amp; Editable Forms Archive
                          </h2>
                        </div>
                        <a
                          href="https://pust.ac.bd/academic/form_download"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-pust-900 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                        >
                          Full Official Archive (29 Forms)
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>

                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5 -mx-4 px-4 sm:mx-0 sm:px-0 pb-1 sm:pb-0">
                          {officialCategories.map((cat) => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setOfficialFormCat(cat)}
                              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                officialFormCat === cat
                                  ? 'bg-pust-900 text-white border border-pust-900'
                                  : 'bg-[var(--app-surface-2)] border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:border-pust-700/50 dark:hover:border-emerald-500/50 hover:text-pust-900 dark:hover:text-emerald-300'
                              }`}
                            >
                              {cat}
                            </button>
                          ))}
                        </div>

                        <div className="relative w-full lg:w-64 shrink-0">
                          <Search className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="search"
                            value={officialFormQuery}
                            onChange={(e) => setOfficialFormQuery(e.target.value)}
                            placeholder="Filter official PDF/DOCX forms..."
                            aria-label="Filter official forms"
                            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-zinc-700 bg-[var(--app-surface-2)] text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:bg-white dark:focus:bg-zinc-900 focus:border-pust-700 dark:focus:border-emerald-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      {visibleOfficialForms.length === 0 ? (
                        <div className="p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--app-surface-2)] text-center space-y-2">
                          <p className="text-sm text-slate-600 dark:text-zinc-400">
                            No official form matched your selected category or search query.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setOfficialFormCat('All');
                              setOfficialFormQuery('');
                            }}
                            className="px-3.5 py-1.5 text-xs font-medium rounded-lg bg-pust-900 text-white cursor-pointer"
                          >
                            Reset Form Filters
                          </button>
                        </div>
                      ) : (
                        <div className="rounded-2xl divide-y divide-stone-200 dark:divide-zinc-800 border border-stone-200 dark:border-zinc-800 card-surface-gradient overflow-hidden">
                          {visibleOfficialForms.map((item) => (
                            <div
                              key={`${item.serial}-${item.title}`}
                              className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--app-surface-2)] transition-colors"
                            >
                              <div className="space-y-0.5 min-w-0">
                                <p className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums text-left">
                                  Form #{String(item.serial).padStart(2, '0')} · {item.category}
                                </p>
                                <h3 className="text-sm font-medium text-slate-900 dark:text-zinc-100">
                                  {item.title}
                                </h3>
                              </div>
                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                {item.pdfUrl && (
                                  <a
                                    href={item.pdfUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] text-pust-900 dark:text-emerald-400 hover:border-pust-800 dark:hover:border-emerald-400 whitespace-nowrap"
                                  >
                                    <FileDown className="w-3.5 h-3.5" />
                                    PDF
                                  </a>
                                )}
                                {item.docUrl && (
                                  <a
                                    href={item.docUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 hover:border-pust-800 dark:hover:border-emerald-400 hover:text-pust-900 dark:hover:text-emerald-300 whitespace-nowrap"
                                  >
                                    <FileText className="w-3.5 h-3.5" />
                                    DOCX
                                  </a>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </MotionReveal>
                  )}
                </div>
              );
            })()
          ) : route === '/academics/calendar' ? (
            <div className="space-y-6">
              <MotionReveal className="card-surface-gradient-alt rounded-2xl border border-stone-200 dark:border-zinc-800 p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs uppercase tracking-widest text-pust-800 dark:text-emerald-400 text-left">
                      Official Bi-Semester Ordinance (pust.ac.bd)
                    </p>
                    <h2 className="font-serif text-lg sm:text-xl font-medium text-slate-900 dark:text-zinc-100 mt-0.5">
                      20-Week Semester Distribution (Semester-I &amp; Semester-II)
                    </h2>
                  </div>
                  <span className="font-mono text-xs text-slate-600 dark:text-zinc-400">
                    Each Academic Year = 2 Semesters × 20 Weeks
                  </span>
                </div>
                <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-stone-200 dark:border-zinc-800 text-xs">
                  <div className="p-3 rounded-xl bg-white/90 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800">
                    <dt className="text-slate-500 dark:text-zinc-400">Class Teaching</dt>
                    <dd className="font-mono text-base font-semibold text-slate-900 dark:text-zinc-100 tabular-nums mt-0.5">
                      14 Weeks
                    </dd>
                  </div>
                  <div className="p-3 rounded-xl bg-white/90 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800">
                    <dt className="text-slate-500 dark:text-zinc-400">Exam Preparation</dt>
                    <dd className="font-mono text-base font-semibold text-slate-900 dark:text-zinc-100 tabular-nums mt-0.5">
                      2 Weeks
                    </dd>
                  </div>
                  <div className="p-3 rounded-xl bg-white/90 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800">
                    <dt className="text-slate-500 dark:text-zinc-400">Final Examinations</dt>
                    <dd className="font-mono text-base font-semibold text-pust-800 dark:text-emerald-400 tabular-nums mt-0.5">
                      3 Weeks
                    </dd>
                  </div>
                  <div className="p-3 rounded-xl bg-white/90 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800">
                    <dt className="text-slate-500 dark:text-zinc-400">Semester Break</dt>
                    <dd className="font-mono text-base font-semibold text-sage-800 dark:text-emerald-300 tabular-nums mt-0.5">
                      1 Week
                    </dd>
                  </div>
                </dl>
              </MotionReveal>
              <AcademicCalendarView items={resolved.academicExtras.academicCalendar} />
            </div>
          ) : route === '/academics/scholarship' ? (
            <div className="editable-region space-y-6">
              <div className="flex justify-end empty:hidden">
                <EditTriggerButton
                  target={{ kind: 'scholarships' }}
                  label="Edit Scholarships"
                  variant="compact"
                />
              </div>
              {resolved.academicExtras.scholarships.length === 0 ? (
                <div className="p-8 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-[var(--app-surface-2)] text-sm text-slate-600 dark:text-zinc-400">
                  No scholarship schemes are currently listed.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                  {resolved.academicExtras.scholarships.map((s, idx) => (
                    <MotionCard
                      key={`${s.title}-${idx}`}
                      delay={idx * 0.04}
                      className={`h-full flex flex-col p-6 rounded-2xl border border-stone-200 dark:border-zinc-800 hover:border-pust-700/45 dark:hover:border-emerald-500/45 space-y-2 transition-colors ${
                        idx % 2 === 0 ? 'card-surface-gradient' : 'card-surface-gradient-alt'
                      }`}
                    >
                      <h2 className="font-serif text-xl font-medium text-slate-900 dark:text-zinc-100 text-left">{s.title}</h2>
                      <p className="text-sm text-slate-600 dark:text-zinc-400 leading-relaxed text-left">{s.detail}</p>
                    </MotionCard>
                  ))}
                </div>
              )}
              <MotionReveal className="p-5 rounded-2xl border border-stone-200 dark:border-zinc-800 card-surface-gradient-alt flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <p className="font-mono uppercase tracking-wider text-pust-800 dark:text-emerald-400 font-semibold">
                    Scholarship &amp; Financial Aid Coordination
                  </p>
                  <p className="text-slate-700 dark:text-zinc-300 leading-relaxed">
                    Applications and verification are processed through Departmental Chairmen and the
                    Office of the Student Advisor (<span className="font-mono">director.sao@pust.ac.bd</span> ·{' '}
                    <span className="font-mono">+8801715048250</span>).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/administration/student-advisor-office')}
                  className="px-4 py-2 font-semibold rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-200 hover:border-pust-700 dark:hover:border-emerald-500 hover:text-pust-800 dark:hover:text-emerald-400 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Student Advisor Office →
                </button>
              </MotionReveal>
            </div>
          ) : route === '/academics/seminars' ? (
            <div className="editable-region space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-600 dark:text-zinc-400">
                  Upcoming university symposia, IQAC curriculum workshops, and departmental colloquia.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <EditTriggerButton
                    target={{ kind: 'seminars' }}
                    label="Edit Seminars"
                    variant="compact"
                  />
                  {resolved.upcomingSeminars.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        downloadIcsCalendar(
                          resolved.upcomingSeminars.map((sem) => ({
                            uid: `pust-sem-${sem.id}`,
                            title: sem.title,
                            date: sem.date,
                            description: `Organized by ${sem.organizer}`,
                          })),
                          'PUST-Seminars-Workshops.ics'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-pust-700 text-white hover:bg-pust-800 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      Export Seminars (.ics)
                    </button>
                  )}
                </div>
              </div>
              {resolved.upcomingSeminars.length === 0 ? (
                <div className="p-8 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-[var(--app-surface-2)] text-sm text-slate-600 dark:text-zinc-400">
                  No upcoming seminars or workshops are scheduled yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {resolved.upcomingSeminars.map((sem, idx) => {
                    const isEven = idx % 2 === 0;
                    return (
                      <MotionCard
                        key={sem.id}
                        delay={idx * 0.04}
                        className={`p-5 sm:p-6 rounded-2xl border border-stone-200 dark:border-zinc-800 hover:border-pust-700/45 dark:hover:border-emerald-500/45 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                          isEven ? 'card-surface-gradient' : 'card-surface-gradient-alt'
                        }`}
                      >
                        <div className="space-y-1">
                          <p className="font-mono text-xs font-semibold tabular-nums text-pust-800 dark:text-emerald-400 text-left">
                            {sem.date} · {sem.organizer}
                          </p>
                          <h2 className="font-serif text-lg sm:text-xl font-medium text-slate-900 dark:text-zinc-100 text-left">
                            {sem.title}
                          </h2>
                        </div>
                    <button
                      type="button"
                      onClick={() =>
                        downloadIcsCalendar(
                          [
                            {
                              uid: `pust-sem-${sem.id}`,
                              title: sem.title,
                              date: sem.date,
                              description: `Organized by ${sem.organizer}`,
                            },
                          ],
                          `PUST-Seminar-${sem.date}.ics`
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 hover:border-pust-700 dark:hover:border-emerald-500 hover:text-pust-800 dark:hover:text-emerald-400 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      Add (.ics)
                    </button>
                  </MotionCard>
                    );
                  })}
                </div>
              )}
            </div>
          ) : isResearchView ? (
            <ResearchSection
              publications={publications}
              journals={profile?.journals ?? []}
              departments={departments}
              focus={route === '/academics/journals' ? 'journals' : 'publications'}
              showInfrastructure={false}
            />
          ) : (
            <AcademicsShowcase
              isLanding={isAcademicsLanding}
              departments={departments}
              filteredDepartments={filteredDepartments}
              profile={profile}
              resolved={resolved}
              selectedFaculty={selectedFaculty}
              onSelectFaculty={setSelectedFaculty}
              deptQuery={deptQuery}
              onDeptQueryChange={setDeptQuery}
              openingDeptCode={openingDeptCode}
              loadingData={loadingData}
              dataError={dataError}
              onRetry={onRetry}
              getDepartmentHref={getDepartmentHref}
              prefetchDepartment={prefetchDepartment}
              onOpenDepartmentLink={handleOpenDepartmentLink}
              deptGroupsRef={deptGroupsRef}
            />
          )}
          </SubPagePanel>
        </section>

        {/* Interactive Printable Form Preview Modal */}
        {previewForm && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 dark:bg-black/75 backdrop-blur-[2px] p-4 overflow-y-auto print:static print:bg-white print:p-0"
            onClick={() => setPreviewForm(null)}
          >
            <div
              className="print-only-document w-full max-w-2xl bg-white dark:bg-zinc-900 rounded-2xl border border-stone-200 dark:border-zinc-800 shadow-2xl overflow-hidden my-auto print:rounded-none print:shadow-none print:border-2 print:border-pust-900"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="print:hidden px-6 py-3.5 border-b border-stone-200 dark:border-zinc-800 bg-[var(--app-surface-2)] flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-pust-800 dark:text-emerald-400">
                  Fillable Form Studio · {previewForm.code}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {Object.values(formFieldValues).some((v) => v.trim() !== '') && (
                    <button
                      type="button"
                      onClick={() => setFormFieldValues({})}
                      className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      Clear Fields
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 hover:bg-[var(--app-surface-2)] cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Filled Form
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadPrintableFormHtml(previewForm, formFieldValues)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-pust-700 text-white hover:bg-pust-800 cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    Download Filled HTML
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewForm(null)}
                    aria-label="Close form preview"
                    className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-zinc-400 hover:bg-stone-200 dark:hover:bg-zinc-800 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-6 sm:p-8 space-y-5">
                <div className="flex items-start justify-between gap-4 border-b border-stone-200 dark:border-zinc-800 pb-4">
                  <div className="flex items-start gap-3">
                    <div className="bg-white rounded-lg p-1 shrink-0">
                      <PustCrest size={42} />
                    </div>
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-wider text-pust-800 dark:text-emerald-400">
                        Pabna University of Science and Technology
                      </p>
                      <h3 className="font-serif text-xl font-medium text-slate-900 dark:text-zinc-100 mt-0.5">
                        {previewForm.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-zinc-400 mt-0.5">
                        Receiving Authority: {previewForm.office}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-pust-800 dark:text-emerald-400 shrink-0">
                    {previewForm.code}
                  </span>
                </div>

                <div className="rounded-xl border border-stone-200 dark:border-zinc-800 divide-y divide-stone-200 dark:divide-zinc-800 text-xs">
                  {previewForm.fields.map((field) => {
                    const val = formFieldValues[field] || '';
                    return (
                      <div
                        key={field}
                        className="px-4 py-3 grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-2"
                      >
                        <label
                          htmlFor={`form-field-${field}`}
                          className="sm:col-span-5 font-medium text-slate-700 dark:text-zinc-300"
                        >
                          {field}
                        </label>
                        <div className="sm:col-span-7">
                          <input
                            id={`form-field-${field}`}
                            type="text"
                            value={val}
                            onChange={(e) =>
                              setFormFieldValues((prev) => ({
                                ...prev,
                                [field]: e.target.value,
                              }))
                            }
                            placeholder="Type value to populate print/HTML..."
                            className="print:hidden w-full px-3 py-1.5 text-xs rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:bg-white dark:focus:bg-zinc-900 focus:border-pust-700 dark:focus:border-emerald-500 focus:outline-none"
                          />
                          <span className="hidden print:inline font-mono text-slate-900">
                            {val.trim() || '________________________________________'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-zinc-400">
                  <span>{previewForm.note}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const target = previewForm.portalTarget;
                      setPreviewForm(null);
                      onNavigate(target);
                    }}
                    className="print:hidden inline-flex items-center gap-1.5 px-4 py-2 font-semibold rounded-lg bg-pust-700 text-white hover:bg-pust-800 cursor-pointer"
                  >
                    {previewForm.portalLabel}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    );
  }

  // 3. ADMISSIONS PAGES (/admissions/*)
  if (route.startsWith('/admissions')) {
    const admissionTabs: Array<{ label: string; route: AppRoute }> = [
      { label: 'Undergraduate', route: '/admissions/undergraduate' },
      { label: 'Graduate', route: '/admissions/graduate' },
      { label: 'Evening Programs', route: '/admissions/evening-programs' },
      { label: 'Admission Notice', route: '/admissions/notice' },
    ];
    const admissionNotices = notices.filter((n) => n.category === 'Admission');

    return (
      <main className="flex-1 bg-[var(--app-bg)]">
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-10">
          <div className="border-b border-stone-200 dark:border-zinc-800 pb-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-xs uppercase tracking-widest text-pust-800 dark:text-emerald-400">
                {resolved.admissionsConfig.kicker}
              </p>
              <EditTriggerButton
                target={{ kind: 'admissions-info' }}
                label="Edit Admissions Info"
                variant="compact"
              />
            </div>
            <h1 className="font-serif text-fluid-h1 font-semibold text-slate-950 dark:text-zinc-100 tracking-tight">
              {admissionTabs.find((t) => t.route === route)?.label || 'Admissions'}
            </h1>
            <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-2 -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
              {admissionTabs.map((t) => (
                <Link
                  key={t.route}
                  href={t.route}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    route === t.route ||
                    (route === '/admissions' && t.route === '/admissions/undergraduate')
                      ? 'bg-pust-700 text-white border border-pust-700'
                      : 'bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:border-pust-700/50 dark:hover:border-emerald-500/50 hover:text-pust-800 dark:hover:text-emerald-400'
                  }`}
                >
                  {t.label}
                </Link>
              ))}
            </div>
          </div>

          <SubPagePanel subKey={route === '/admissions' ? '/admissions/undergraduate' : route}>
          {route === '/admissions/notice' ? (
            <div className="editable-region space-y-4">
              <div className="flex justify-end empty:hidden">
                <EditTriggerButton
                  target={{ kind: 'notice', notice: null, defaultCategory: 'Admission' }}
                  label="Add Admission Notice"
                  icon="add"
                  variant="compact"
                />
              </div>
              {loadingData && notices.length === 0 ? (
                <NoticeListSkeleton rows={4} />
              ) : dataError && notices.length === 0 ? (
                <div className="p-6 rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 space-y-3">
                  <p className="text-sm text-red-800 dark:text-red-300">{dataError}</p>
                  {onRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="px-4 py-2 text-xs font-semibold rounded-lg bg-pust-700 text-white hover:bg-pust-800 cursor-pointer"
                    >
                      Retry Loading
                    </button>
                  )}
                </div>
              ) : admissionNotices.length === 0 ? (
                <div className="p-8 rounded-2xl border border-stone-200 dark:border-zinc-800 card-surface-gradient text-center space-y-3">
                  <p className="text-sm text-slate-600 dark:text-zinc-400">
                    No active admission circulars are published right now.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('/notices')}
                    className="px-4 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] text-pust-800 dark:text-emerald-400 hover:border-pust-700 dark:hover:border-emerald-500 cursor-pointer"
                  >
                    View General Notice Board
                  </button>
                </div>
              ) : (
                <MotionReveal className="rounded-2xl divide-y divide-stone-200 dark:divide-zinc-800 border border-stone-200 dark:border-zinc-800 card-surface-gradient overflow-hidden">
                  {admissionNotices.map((n, idx) => (
                    <div
                      key={n.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => onSelectNotice(n)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectNotice(n);
                        }
                      }}
                      className={`w-full text-left px-5 sm:px-6 py-5 hover:bg-pust-50/45 dark:hover:bg-zinc-800/70 transition-colors grid grid-cols-1 lg:grid-cols-12 gap-y-3 lg:gap-x-6 items-start group cursor-pointer ${
                        idx % 2 === 0 ? 'bg-white dark:bg-zinc-900' : 'bg-[var(--app-surface-2)]/70 dark:bg-zinc-900/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-stone-200/70 dark:border-zinc-800/80 lg:hidden font-mono text-xs tabular-nums">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-semibold text-slate-500 dark:text-zinc-400">
                            S.N {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">
                            ·
                          </span>
                          <span className="text-slate-700 dark:text-zinc-300 font-medium whitespace-nowrap">
                            {n.publishedAt}
                          </span>
                        </div>
                        <span className="font-semibold text-pust-800 dark:text-emerald-400 uppercase tracking-wide text-[11px] leading-tight whitespace-nowrap shrink-0">
                          {n.category}
                        </span>
                      </div>

                      <div className="hidden lg:flex lg:col-span-2 flex-col items-start gap-1 pt-0.5 font-mono text-xs tabular-nums">
                        <span className="text-slate-600 dark:text-zinc-400 font-medium whitespace-nowrap">
                          {n.publishedAt}
                        </span>
                        <span className="font-semibold text-pust-800 dark:text-emerald-400 uppercase tracking-wide text-[11px] leading-tight">
                          {n.category}
                        </span>
                      </div>

                      <div className="lg:col-span-7 min-w-0 space-y-1.5">
                        <h2 className="font-serif text-lg font-medium text-slate-950 dark:text-zinc-100 group-hover:text-pust-800 dark:group-hover:text-emerald-300 transition-colors leading-snug text-left [text-wrap:pretty]">
                          {n.title}
                        </h2>
                        <p className="text-sm text-slate-600 dark:text-zinc-400 leading-relaxed text-left max-w-3xl">
                          {n.summary}
                        </p>
                      </div>

                      <div className="lg:col-span-3 min-w-0 self-stretch pt-3 border-t border-stone-200/80 dark:border-zinc-800 lg:border-0 lg:pt-0.5 flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 font-mono text-xs tabular-nums">
                        <span className="min-w-0 truncate lg:whitespace-normal font-medium text-slate-600 dark:text-zinc-400 lg:text-right break-words">
                          {n.referenceNo}
                        </span>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <EditTriggerButton
                            target={{ kind: 'notice', notice: n }}
                            label="Edit"
                            variant="compact"
                          />
                          <span className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-pust-800 dark:text-emerald-400 group-hover:text-pust-950 dark:group-hover:text-emerald-300 whitespace-nowrap">
                            Read Circular
                            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </MotionReveal>
              )}
            </div>
          ) : loadingData && !profile ? (
            <CardsGridSkeleton count={3} />
          ) : !profile ? (
            <div className="p-6 rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 space-y-3">
              <p className="text-sm text-red-800 dark:text-red-300">
                {dataError || 'Admissions overview is unavailable right now.'}
              </p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-pust-700 text-white hover:bg-pust-800 cursor-pointer"
                >
                  Retry Loading
                </button>
              )}
            </div>
          ) : (
            <div className="editable-region space-y-10">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
                {resolved.admissionsConfig.gstUnits.map((unit, idx) => (
                  <MotionCard
                    key={`${unit.unitLabel}-${idx}`}
                    delay={idx * 0.04}
                    className={`h-full flex flex-col p-6 space-y-1.5 rounded-2xl border border-stone-200 dark:border-zinc-800 hover:border-pust-700/45 dark:hover:border-emerald-500/45 transition-colors ${
                      idx % 2 === 0 ? 'card-surface-gradient' : 'card-surface-gradient-alt'
                    }`}
                  >
                    <p className="font-mono text-xs text-pust-800 dark:text-emerald-400 text-left">{unit.unitLabel}</p>
                    <p className="font-serif text-lg font-medium text-slate-900 dark:text-zinc-100 text-left">
                      {unit.deptCountLabel}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed text-left">
                      {unit.departmentsText}
                    </p>
                  </MotionCard>
                ))}
              </div>

              <MotionReveal delay={0.04}>
                <GstEligibilityChecker
                  departments={departments}
                  onSelectDepartment={onSelectDepartment}
                  onPrefillInquiry={(deptCode, message) => {
                    setInqProgram('Undergraduate (GST)');
                    setInqDept(deptCode);
                    setInqMessage(message);
                    if (typeof document !== 'undefined') {
                      document
                        .getElementById('admission-inquiry-form')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                  }}
                />
              </MotionReveal>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <MotionReveal className="lg:col-span-5 space-y-6">
                  <p className="text-[15px] text-slate-700 dark:text-zinc-300 leading-relaxed text-left">
                    {route === '/admissions/graduate'
                      ? resolved.admissionsConfig.gradText
                      : route === '/admissions/evening-programs'
                      ? resolved.admissionsConfig.eveningText
                      : resolved.admissionsConfig.undergradText}
                  </p>

                  <dl className="rounded-xl divide-y divide-stone-200 dark:divide-zinc-800 border border-stone-200 dark:border-zinc-800 text-sm card-surface-gradient px-5 overflow-hidden">
                    <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                      <dt className="text-slate-600 dark:text-zinc-400">Total Undergraduate Intake</dt>
                      <dd className="font-mono tabular-nums font-medium text-slate-900 dark:text-zinc-100 sm:text-right">
                        {resolved.admissionsConfig.totalIntakeLabel}
                      </dd>
                    </div>
                    <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                      <dt className="text-slate-600 dark:text-zinc-400">Admitted Student Signup</dt>
                      <dd className="sm:text-right font-medium text-pust-800 dark:text-emerald-400">
                        {resolved.admissionsConfig.signupMethodLabel}
                      </dd>
                    </div>
                    <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 sm:gap-4">
                      <dt className="text-slate-600 dark:text-zinc-400">Registrar Admissions Desk</dt>
                      <dd className="flex flex-wrap items-center gap-2 font-mono text-pust-800 dark:text-emerald-400 min-w-0">
                        <a
                          href={`mailto:${resolved.admissionsConfig.deskEmail}`}
                          className="hover:underline break-all"
                        >
                          {resolved.admissionsConfig.deskEmail}
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCopyContact(resolved.admissionsConfig.deskEmail)}
                          aria-label={`Copy ${resolved.admissionsConfig.deskEmail}`}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-stone-200 dark:border-zinc-700 bg-[var(--app-surface-2)] text-[10px] font-sans font-medium text-slate-700 dark:text-zinc-200 hover:border-pust-700 dark:hover:border-emerald-500 cursor-pointer shrink-0"
                        >
                          {copiedContact === resolved.admissionsConfig.deskEmail ? (
                            <Check className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    onClick={() => onNavigate('/portal')}
                    className="w-full sm:w-auto px-5 py-2.5 text-sm font-medium rounded-lg border border-pust-700 dark:border-emerald-500/60 text-pust-800 dark:text-emerald-400 bg-white dark:bg-zinc-900 hover:bg-pust-700 hover:text-white transition-colors cursor-pointer"
                  >
                    Have a Student Signup Token? Register in Portal
                  </button>

                  {/* Pre-Login Public Inquiry & Account Application Status Tracker */}
                  <div className="card-surface-gradient-alt rounded-2xl border border-stone-200 dark:border-zinc-800 p-5 sm:p-6 space-y-4">
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-wider text-pust-800 dark:text-emerald-400 text-left">
                        Live Status Tracker
                      </p>
                      <h2 className="font-serif text-lg font-medium text-slate-900 dark:text-zinc-100 mt-0.5">
                        Track Inquiry or Pending Portal Account
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1 text-left">
                        Enter your inquiry reference (e.g. PUST-INQ-2026-101) or registered institutional email.
                      </p>
                    </div>

                    <form onSubmit={(e) => handleCheckStatus(e)} className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        required
                        value={statusQuery}
                        onChange={(e) => setStatusQuery(e.target.value)}
                        placeholder="PUST-INQ-2026-101 or email"
                        className="flex-1 min-w-0 px-3 py-2.5 text-xs font-mono rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:bg-white dark:focus:bg-zinc-900 focus:border-pust-700 dark:focus:border-emerald-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={statusLoading}
                        className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-lg bg-pust-700 text-white hover:bg-pust-800 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                      >
                        {statusLoading ? 'Checking...' : 'Check Status'}
                      </button>
                    </form>

                    {statusError && (
                      <div className="p-3 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 text-xs text-red-800 dark:text-red-300 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{statusError}</span>
                      </div>
                    )}

                    {statusResult && (
                      <div className="p-4 rounded-xl border border-stone-200 dark:border-zinc-800 bg-[var(--app-surface-2)] space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-pust-800 dark:text-emerald-400">
                            {statusResult.reference}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-800 dark:text-zinc-200">
                            {statusResult.statusState === 'approved' ||
                            statusResult.statusState === 'reviewed' ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                            ) : (
                              <Clock className="w-3.5 h-3.5 text-amber-700 dark:text-orange-400" />
                            )}
                            {statusResult.statusLabel}
                          </span>
                        </div>
                        <p className="font-medium text-slate-900 dark:text-zinc-100">{statusResult.title}</p>
                        {statusResult.note && (
                          <p className="text-slate-700 dark:text-zinc-300 bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-lg p-2.5">
                            {statusResult.note}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </MotionReveal>

                <MotionReveal delay={0.08} className="lg:col-span-7">
                  <div
                    id="admission-inquiry-form"
                    className="card-surface-gradient rounded-2xl border border-stone-200 dark:border-zinc-800 p-6 sm:p-8 scroll-mt-28"
                  >
                    <h2 className="font-serif text-2xl font-medium text-slate-900 dark:text-zinc-100">
                    Submit an Admission Inquiry
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-zinc-400 mt-1 mb-6">
                    Prospective applicants and guardians may send questions directly to the PUST
                    Admissions Desk and receive a tracked reference number.
                  </p>

                  {inqError && (
                    <div className="mb-5 p-3.5 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 text-sm text-red-900 dark:text-red-300">
                      {inqError}
                    </div>
                  )}
                  {inqSuccess && (
                    <div className="mb-5 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/30 text-sm text-emerald-950 dark:text-emerald-200 space-y-1">
                      <div className="flex items-center gap-2 font-semibold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                        <span>
                          Inquiry recorded under tracking ID{' '}
                          <span className="font-mono">{inqSuccess.referenceCode}</span>
                        </span>
                      </div>
                      <p className="text-xs text-pust-800 dark:text-emerald-300 pl-6">
                        Confirmation queued for {inqSuccess.email}. Use the tracker on the left any
                        time to read the Registrar’s official reply.
                      </p>
                    </div>
                  )}

                  <form onSubmit={handleInquirySubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={inqName}
                          onChange={(e) => setInqName(e.target.value)}
                          placeholder="Applicant full name"
                          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-pust-700 dark:focus:border-emerald-500 focus:bg-white dark:focus:bg-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">
                          Email Address
                        </label>
                        <input
                          type="email"
                          required
                          value={inqEmail}
                          onChange={(e) => setInqEmail(e.target.value)}
                          placeholder="applicant@example.com"
                          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-pust-700 dark:focus:border-emerald-500 focus:bg-white dark:focus:bg-zinc-900"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">
                          Phone Number
                        </label>
                        <input
                          type="tel"
                          required
                          value={inqPhone}
                          onChange={(e) => setInqPhone(e.target.value)}
                          placeholder="+880 1XXX-XXXXXX"
                          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-pust-700 dark:focus:border-emerald-500 focus:bg-white dark:focus:bg-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">
                          Program Track
                        </label>
                        <select
                          value={inqProgram}
                          onChange={(e) =>
                            setInqProgram(e.target.value as InquiryRecord['programLevel'])
                          }
                          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-pust-700 dark:focus:border-emerald-500 focus:bg-white dark:focus:bg-zinc-900"
                        >
                          <option value="Undergraduate (GST)">Undergraduate (GST)</option>
                          <option value="Graduate (M.Sc. / MBA)">Graduate (M.Sc. / MBA)</option>
                          <option value="Evening Programs">Evening Programs</option>
                          <option value="M.Phil / Ph.D.">M.Phil / Ph.D.</option>
                          <option value="International">International</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">
                          Department
                        </label>
                        <select
                          value={inqDept}
                          onChange={(e) => setInqDept(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-pust-700 dark:focus:border-emerald-500 focus:bg-white dark:focus:bg-zinc-900"
                        >
                          {departments.map((d) => (
                            <option key={d.id} value={d.code}>
                              {d.code} — {d.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">
                        Question or Request
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={inqMessage}
                        onChange={(e) => setInqMessage(e.target.value)}
                        placeholder="Ask about eligibility, GST merit cutoffs, July 06 Hall allotment, or syllabus..."
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-pust-700 dark:focus:border-emerald-500 focus:bg-white dark:focus:bg-zinc-900"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={inqSubmitting}
                      className="px-6 py-2.5 text-sm font-medium rounded-lg bg-pust-700 text-white hover:bg-pust-800 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {inqSubmitting ? 'Submitting Inquiry...' : 'Send Admission Inquiry'}
                    </button>
                  </form>
                  </div>
                </MotionReveal>
              </div>
            </div>
          )}
          </SubPagePanel>
        </section>
      </main>
    );
  }

  // 4. FACILITIES PAGES (/facilities/*)
  if (route.startsWith('/facilities')) {
    if (loadingData && !profile) {
      return (
        <main className="flex-1 bg-[var(--app-bg)]">
          <PageHeaderAndSectionSkeleton />
        </main>
      );
    }

    if (!profile) {
      return (
        <main className="flex-1 bg-[var(--app-bg)]">
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
            <div className="rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 p-6 space-y-3">
              <h1 className="font-serif text-xl font-medium text-red-950 dark:text-red-200">
                Campus Facilities Data Unavailable
              </h1>
              <p className="text-sm text-red-800 dark:text-red-300">
                {dataError || 'Unable to load facility pages from the university server.'}
              </p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-pust-700 text-white hover:bg-pust-800 cursor-pointer"
                >
                  Retry Loading
                </button>
              )}
            </div>
          </section>
        </main>
      );
    }

    const facTabs = resolved.facilitiesConfig;
    const targetFacilityRoute =
      route === '/facilities' ? facTabs[0]?.route : route;
    const currentFac = facTabs.find((f) => f.route === targetFacilityRoute);

    if (!currentFac) {
      return (
        <main className="flex-1 bg-[var(--app-bg)]">
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-6">
            <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-[var(--app-surface-2)] p-8 space-y-3">
              <p className="font-mono text-xs uppercase tracking-widest text-pust-800 dark:text-emerald-400">
                Campus Facilities &amp; Student Services
              </p>
              <h1 className="font-serif text-2xl font-medium text-slate-900 dark:text-zinc-100">
                Facility Information Not Configured
              </h1>
              <p className="text-sm text-slate-600 dark:text-zinc-400">
                No details have been published for this campus facility yet.
              </p>
            </div>
          </section>
        </main>
      );
    }

    return (
      <main className="flex-1 bg-[var(--app-bg)]">
        <section className="editable-region max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-10">
          <div className="border-b border-stone-200 dark:border-zinc-800 pb-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-xs uppercase tracking-widest text-pust-800 dark:text-emerald-400">
                Campus Facilities &amp; Student Services
              </p>
              <EditTriggerButton
                target={{ kind: 'facility', route: currentFac.route }}
                label="Edit Facility Page"
                variant="compact"
              />
            </div>
            <h1 className="font-serif text-fluid-h1 font-semibold text-slate-950 dark:text-zinc-100 tracking-tight">
              {currentFac.title}
            </h1>
            <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-2 -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
              {facTabs.map((f) => (
                <Link
                  key={f.route}
                  href={f.route}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    currentFac.route === f.route
                      ? 'bg-pust-700 text-white border border-pust-700'
                      : 'bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:border-pust-700/50 dark:hover:border-emerald-500/50 hover:text-pust-800 dark:hover:text-emerald-400'
                  }`}
                >
                  {f.label}
                </Link>
              ))}
            </div>
          </div>

          <SubPagePanel subKey={currentFac.route} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <MotionReveal className="lg:col-span-6 space-y-6">
              <p className="text-base leading-relaxed text-slate-700 dark:text-zinc-300">{currentFac.body}</p>

              <dl className="rounded-2xl border border-stone-200 dark:border-zinc-800 card-surface-gradient-alt divide-y divide-stone-200 dark:divide-zinc-800 text-sm overflow-hidden">
                <div className="px-4 py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                  <dt className="text-slate-600 dark:text-zinc-400">Service Hours</dt>
                  <dd className="font-mono font-medium text-slate-900 dark:text-zinc-100 sm:text-right">{currentFac.hours}</dd>
                </div>
                <div className="px-4 py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                  <dt className="text-slate-600 dark:text-zinc-400">Location</dt>
                  <dd className="font-medium text-slate-900 dark:text-zinc-100 sm:text-right">{currentFac.location}</dd>
                </div>
              </dl>

              <div className="space-y-2">
                <p className="font-mono text-xs uppercase tracking-wider text-pust-800 dark:text-emerald-400">
                  Key Capabilities
                </p>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-zinc-300 list-disc pl-5 prose-justify">
                  {currentFac.highlights.map((h, idx) => (
                    <li key={`${h}-${idx}`}>{h}</li>
                  ))}
                </ul>
              </div>

              {(() => {
                const emailMatch = `${currentFac.location} ${currentFac.body}`.match(
                  /[a-zA-Z0-9._%+-]+@pust\.ac\.bd/
                );
                const phoneMatch = `${currentFac.location} ${currentFac.body}`.match(
                  /\+880\d{7,11}/
                );
                return (
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onNavigate(currentFac.portalRoute)}
                      className="px-5 py-2.5 text-sm font-medium rounded-lg bg-pust-700 text-white hover:bg-pust-800 transition-colors cursor-pointer"
                    >
                      Access Service in Campus Portal
                    </button>
                    {emailMatch && (
                      <a
                        href={`mailto:${emailMatch[0]}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-mono font-medium rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] text-pust-800 dark:text-emerald-400 hover:border-pust-700 dark:hover:border-emerald-500"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        {emailMatch[0]}
                      </a>
                    )}
                    {phoneMatch && (
                      <a
                        href={`tel:${phoneMatch[0]}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-mono font-medium rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] text-slate-800 dark:text-zinc-200 hover:border-pust-700 dark:hover:border-emerald-500"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        {phoneMatch[0]}
                      </a>
                    )}
                  </div>
                );
              })()}
            </MotionReveal>
            <MotionReveal delay={0.08} className="lg:col-span-6">
              <ResilientImage
                src={currentFac.img}
                alt={currentFac.title}
                caption={currentFac.title}
                className="w-full aspect-[4/3] object-cover"
                priority
              />
            </MotionReveal>
          </SubPagePanel>
        </section>
      </main>
    );
  }

  // 5. GALLERY PAGE (/gallery)
  if (route === '/gallery') {
    const cats: Array<'All' | GalleryItemRecord['category']> = [
      'All',
      'Convocation',
      'Festival',
      'Academic Event',
      'Campus Life',
    ];
    const items =
      galleryCategory === 'All'
        ? galleryItems
        : galleryItems.filter((g) => g.category === galleryCategory);

    return (
      <main className="flex-1 bg-[var(--app-bg)]">
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-stone-200 dark:border-zinc-800">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-pust-700 dark:text-emerald-400">
                University Media Archive
              </p>
              <h1 className="font-serif text-fluid-h1 font-semibold text-slate-950 dark:text-zinc-100 mt-1 tracking-tight">
                Campus Photos &amp; Videos Gallery
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <EditTriggerButton
                target={{ kind: 'gallery', item: null }}
                label="Add Media"
                icon="add"
                variant="compact"
              />
              {cats.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setGalleryCategory(c)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    galleryCategory === c
                      ? 'bg-pust-700 text-white border border-pust-700'
                      : 'bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:border-pust-700/50 dark:hover:border-emerald-500/50 hover:text-pust-800 dark:hover:text-emerald-400'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {loadingData && galleryItems.length === 0 ? (
            <MediaGridSkeleton count={6} />
          ) : dataError && galleryItems.length === 0 ? (
            <div className="p-6 rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 space-y-3">
              <p className="text-sm text-red-800 dark:text-red-300">{dataError}</p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-pust-700 text-white hover:bg-pust-800 cursor-pointer"
                >
                  Retry Loading
                </button>
              )}
            </div>
          ) : items.length === 0 ? (
            <div className="p-10 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-[var(--app-surface-2)] text-center space-y-3">
              <p className="text-sm text-slate-700 dark:text-zinc-300">
                No campus photos or videos are available
                {galleryCategory !== 'All' ? ` under ${galleryCategory}` : ''} yet.
              </p>
              {galleryCategory !== 'All' && (
                <button
                  type="button"
                  onClick={() => setGalleryCategory('All')}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-pust-700 hover:bg-pust-800 text-white cursor-pointer"
                >
                  Show All Media
                </button>
              )}
            </div>
          ) : (
            <div className="editable-region grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {(() => {
                const categoryCounts: Record<string, number> = {};
                return items.map((item, idx) => {
                  const occIdx = categoryCounts[item.category] ?? 0;
                  categoryCounts[item.category] = occIdx + 1;
                  const eventTheme = getAlternatingEventCardTheme(item.category, occIdx);
                  const ytId = item.mediaType === 'video' ? parseYouTubeVideoId(item.mediaUrl) : null;
                  const thumbUrl = ytId ? getYouTubeThumbnailUrl(ytId) : item.mediaUrl;
                  return (
                    <MotionCard
                      key={item.id}
                      delay={(idx % 6) * 0.03}
                      role="button"
                      tabIndex={0}
                      onClick={() => setActiveMedia(item)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveMedia(item);
                        }
                      }}
                      className={`h-full text-left rounded-2xl border ${eventTheme.cardClass} transition-colors group cursor-pointer flex flex-col overflow-hidden`}
                    >
                      <div className="relative aspect-[4/3] bg-slate-900 overflow-hidden w-full">
                        <ResilientImage
                          src={thumbUrl}
                          alt={item.title}
                          containerClassName="w-full h-full"
                          frameClassName="bg-slate-900"
                          className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                        />
                        {item.mediaType === 'video' && (
                          <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/35 text-white">
                            <PlayCircle className="w-10 h-10 transition-transform duration-200 group-hover:scale-110" />
                          </span>
                        )}
                        <EditTriggerButton
                          target={{ kind: 'gallery', item }}
                          label="Edit"
                          variant="overlay"
                          className="absolute top-2.5 right-2.5 z-10"
                        />
                      </div>
                      <div className="p-5 space-y-1 flex-1">
                        <p className={`font-mono text-xs font-semibold tabular-nums ${eventTheme.accentClass}`}>
                          {item.category} · {ytId ? 'YOUTUBE' : item.mediaType.toUpperCase()} ·{' '}
                          {item.eventDate}
                          {item.visibility === 'registered' && (
                            <span className="text-amber-800 dark:text-orange-400 font-semibold"> · MEMBERS ONLY</span>
                          )}
                        </p>
                        <h2 className="font-serif text-lg font-medium text-slate-900 dark:text-zinc-100 group-hover:text-pust-900 dark:group-hover:text-emerald-300 transition-colors">
                          {item.title}
                        </h2>
                        <p className="text-xs text-slate-600 dark:text-zinc-400 text-left leading-relaxed">{item.description}</p>
                      </div>
                    </MotionCard>
                  );
                });
              })()}
            </div>
          )}
        </section>

        {activeMedia && (() => {
          const activeYtId =
            activeMedia.mediaType === 'video' ? parseYouTubeVideoId(activeMedia.mediaUrl) : null;
          return (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 dark:bg-black/75 backdrop-blur-[2px] p-4"
              role="dialog"
              aria-modal="true"
              aria-label={activeMedia.title}
              onClick={() => setActiveMedia(null)}
            >
              <div
                className="w-full max-w-2xl bg-white dark:bg-zinc-900 rounded-2xl border border-stone-200 dark:border-zinc-800 shadow-2xl max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-stone-200 dark:border-zinc-800 bg-[var(--app-surface-2)]">
                  <div>
                    <p className="font-mono text-xs text-pust-800 dark:text-emerald-400">
                      {activeMedia.category} ·{' '}
                      {activeYtId ? 'YOUTUBE' : activeMedia.mediaType.toUpperCase()} ·{' '}
                      {activeMedia.eventDate}
                      {activeMedia.visibility === 'registered' ? ' · REGISTERED MEMBERS ONLY' : ''}
                    </p>
                    <h3 className="font-serif text-xl font-medium text-slate-900 dark:text-zinc-100 text-left">
                      {activeMedia.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveMedia(null)}
                    aria-label="Close media modal"
                    className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-zinc-400 hover:bg-stone-200 dark:hover:bg-zinc-800 hover:text-slate-900 dark:hover:text-zinc-100 transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-6 space-y-4">
                  {activeYtId ? (
                    <iframe
                      src={getYouTubeEmbedUrl(activeYtId)}
                      title={activeMedia.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full aspect-video rounded-xl border border-stone-200 dark:border-zinc-800 bg-black"
                    />
                  ) : activeMedia.mediaUrl.endsWith('.mp4') ||
                    activeMedia.mediaUrl.endsWith('.webm') ? (
                    <video
                      src={activeMedia.mediaUrl}
                      controls
                      className="w-full aspect-video rounded-xl bg-black"
                    />
                  ) : (
                    <ResilientImage
                      src={activeMedia.mediaUrl}
                      alt={activeMedia.title}
                      className="w-full aspect-video object-cover"
                    />
                  )}
                  <p className="text-sm text-slate-700 dark:text-zinc-300 leading-relaxed text-left">{activeMedia.description}</p>
                </div>
              </div>
            </div>
          );
        })()}
      </main>
    );
  }

  // 6. NOTICES PAGES (/notices & /notices/*)
  const noticeCategoryRoutes: Partial<Record<'All' | NoticeCategory, AppRoute>> = {
    All: '/notices',
    General: '/notices/general',
    'Job & Tender': '/notices/job',
    'Press Release': '/notices/press-release',
    'NOC & Orders': '/notices/noc',
    Result: '/notices/result',
  };

  const noticeCategoryHeadingLabels: Partial<Record<'All' | NoticeCategory, string>> = {
    All: 'University Notice Board',
    General: 'General Notices',
    'Job & Tender': 'Job & Tender Notices',
    'Press Release': 'Press Releases',
    'NOC & Orders': 'NOC & Official Orders',
    Result: 'Examination Result Notices',
    Admission: 'Admission Notices',
    Academic: 'Academic Notices',
    Examination: 'Examination Circulars',
    Course: 'Course & Syllabus Notices',
  };

  const activeNoticeHeading =
    noticeCategoryHeadingLabels[selectedNoticeCat] || 'University Notice Board';

  function handleSelectNoticeCategory(cat: 'All' | NoticeCategory) {
    const targetRoute = noticeCategoryRoutes[cat];
    if (targetRoute) {
      pendingNoticeCatRef.current = null;
      setSelectedNoticeCat(cat);
      if (route !== targetRoute) {
        onNavigate(targetRoute);
      }
      return;
    }
    if (route !== '/notices') {
      pendingNoticeCatRef.current = cat;
      setSelectedNoticeCat(cat);
      onNavigate('/notices');
      return;
    }
    setSelectedNoticeCat(cat);
  }

  return (
    <main className="flex-1 bg-[var(--app-bg)]">
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="space-y-5 pb-6 border-b border-stone-200 dark:border-zinc-800">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-pust-700 dark:text-emerald-400">
                Central &amp; Department Circulars
              </p>
              <h1 className="font-serif text-fluid-h1 font-semibold text-slate-950 dark:text-zinc-100 mt-1.5 tracking-tight">
                {activeNoticeHeading}
              </h1>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="font-mono text-xs font-medium text-slate-600 dark:text-zinc-400 tabular-nums">
                {filteredNotices.length} {filteredNotices.length === 1 ? 'circular' : 'circulars'}
              </span>
              <EditTriggerButton
                target={{
                  kind: 'notice',
                  notice: null,
                  defaultCategory: selectedNoticeCat !== 'All' ? selectedNoticeCat : undefined,
                }}
                label="New Notice"
                icon="add"
                variant="compact"
              />
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-500 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={noticeQuery}
                onChange={(e) => setNoticeQuery(e.target.value)}
                placeholder="Search circulars or memo no."
                aria-label="Search circulars or memo number"
                className="w-full h-10 pl-10 pr-4 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-950 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-pust-700 dark:focus:border-emerald-500"
              />
            </div>

            <div
              ref={noticeScopeGroupRef}
              role="group"
              aria-label="Filter notices by board scope"
              className="inline-flex flex-nowrap items-center self-start md:self-auto p-1 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 overflow-x-auto no-scrollbar max-w-full shrink-0"
            >
              {(
                [
                  { id: 'all', label: 'All Boards' },
                  { id: 'central', label: 'Central Board' },
                  { id: 'department', label: 'Department & Course' },
                ] as const
              ).map((scope) => (
                <button
                  key={scope.id}
                  ref={(el) => {
                    noticeScopeBtnRefs.current[scope.id] = el;
                  }}
                  type="button"
                  onClick={() => setNoticeBoardScope(scope.id)}
                  className={`h-8 inline-flex items-center justify-center px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    noticeBoardScope === scope.id
                      ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                      : 'text-slate-700 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-zinc-100 hover:bg-[var(--app-surface-2)]'
                  }`}
                >
                  {scope.label}
                </button>
              ))}
            </div>
          </div>

          <nav
            ref={noticeFilterNavRef}
            aria-label="Notice categories"
            className="flex flex-nowrap items-center overflow-x-auto no-scrollbar gap-1.5 -mx-4 px-4 sm:mx-0 sm:px-0 pb-1 min-w-0"
          >
            {NOTICE_FILTERS.map((cat) => (
              <button
                key={cat}
                ref={(el) => {
                  noticeFilterBtnRefs.current[cat] = el;
                }}
                type="button"
                aria-pressed={selectedNoticeCat === cat}
                onClick={() => handleSelectNoticeCategory(cat)}
                className={`h-9 inline-flex items-center justify-center px-3 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedNoticeCat === cat
                    ? 'bg-pust-700 text-white border-pust-700'
                    : 'bg-white dark:bg-zinc-900 border-stone-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 hover:border-pust-700/50 dark:hover:border-emerald-500/50 hover:text-pust-800 dark:hover:text-emerald-400'
                }`}
              >
                {cat}
              </button>
            ))}
          </nav>
        </div>

        <SubPagePanel subKey={route}>
        {loadingData && notices.length === 0 ? (
          <div className="mt-6">
            <NoticeListSkeleton rows={6} />
          </div>
        ) : dataError && notices.length === 0 ? (
          <div className="p-6 mt-6 rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 space-y-3">
            <p className="text-sm text-red-800 dark:text-red-300">{dataError}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-pust-700 text-white hover:bg-pust-800 cursor-pointer"
              >
                Retry Loading
              </button>
            )}
          </div>
        ) : filteredNotices.length === 0 ? (
          <div className="py-12 px-6 text-sm text-slate-700 dark:text-zinc-300 card-surface-gradient rounded-2xl border border-stone-200 dark:border-zinc-800 mt-6 text-center space-y-3">
            <p className="text-center">No notices match the selected filter criteria.</p>
            <button
              type="button"
              onClick={() => {
                pendingNoticeCatRef.current = null;
                setSelectedNoticeCat('All');
                setNoticeBoardScope('all');
                setNoticeQuery('');
                if (route !== '/notices') {
                  onNavigate('/notices');
                }
              }}
              className="h-9 inline-flex items-center justify-center px-4 text-xs font-semibold rounded-lg bg-pust-700 text-white hover:bg-pust-800 transition-colors cursor-pointer"
            >
              Reset Notice Filters
            </button>
          </div>
        ) : (
          <MotionReveal>
            <div
              ref={noticesBoardRef}
              className="editable-region rounded-2xl border border-stone-200 dark:border-zinc-800 card-surface-gradient mt-6 overflow-hidden"
            >
            <div className="hidden lg:grid lg:grid-cols-12 lg:gap-6 px-6 py-3 bg-[var(--app-surface-2)] border-b border-stone-200 dark:border-zinc-800 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 items-center">
              <div className="lg:col-span-1">S.N</div>
              <div className="lg:col-span-2">Date &amp; Category</div>
              <div className="lg:col-span-6">Official Circular</div>
              <div className="lg:col-span-3 text-right">Memo Reference</div>
            </div>

            <div className="divide-y divide-stone-200 dark:divide-zinc-800">
              {filteredNotices.map((notice, idx) => (
                <div
                  key={notice.id}
                  data-gsap-notice-row
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectNotice(notice)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectNotice(notice);
                    }
                  }}
                  className={`w-full text-left px-5 sm:px-6 py-5 hover:bg-pust-50/55 dark:hover:bg-zinc-800/70 transition-colors grid grid-cols-1 lg:grid-cols-12 gap-y-3 lg:gap-x-6 items-start group cursor-pointer ${
                    idx % 2 === 0 ? 'bg-white dark:bg-zinc-900' : 'bg-[var(--app-surface-2)]/80 dark:bg-zinc-900/60'
                  }`}
                >
                  {/* Mobile single-line header row: S.N + Date (left) & Category (right) */}
                  <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-stone-200/70 dark:border-zinc-800/80 lg:hidden font-mono text-xs tabular-nums">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-slate-500 dark:text-zinc-400">
                        S.N {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">
                        ·
                      </span>
                      <span className="text-slate-700 dark:text-zinc-300 font-medium whitespace-nowrap">
                        {notice.publishedAt}
                      </span>
                    </div>
                    <span className="font-semibold text-pust-700 dark:text-emerald-400 uppercase tracking-wide text-[11px] leading-tight whitespace-nowrap shrink-0">
                      {notice.category}
                    </span>
                  </div>

                  {/* Desktop S.N column */}
                  <div className="hidden lg:block lg:col-span-1 pt-0.5 font-mono text-xs font-semibold text-slate-500 dark:text-zinc-400 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </div>

                  {/* Desktop Date & Category column */}
                  <div className="hidden lg:flex lg:col-span-2 flex-col items-start gap-1 pt-0.5 font-mono text-xs tabular-nums">
                    <span className="text-slate-600 dark:text-zinc-400 font-medium whitespace-nowrap">
                      {notice.publishedAt}
                    </span>
                    <span className="font-semibold text-pust-700 dark:text-emerald-400 uppercase tracking-wide text-[11px] leading-tight">
                      {notice.category}
                    </span>
                  </div>

                  {/* Center Title, inline metadata kicker & Summary */}
                  <div className="lg:col-span-6 min-w-0 space-y-1.5">
                    {(notice.pinned ||
                      notice.visibility === 'registered' ||
                      notice.targetSession ||
                      notice.targetCourseCode) && (
                      <p className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5 text-left">
                        {notice.pinned && (
                          <span className="uppercase tracking-wider font-semibold text-pust-800 dark:text-emerald-400">
                            Pinned
                          </span>
                        )}
                        {notice.visibility === 'registered' && (
                          <>
                            {notice.pinned && <span aria-hidden="true">·</span>}
                            <span className="uppercase tracking-wider font-semibold text-amber-800 dark:text-orange-300">
                              Registered Only
                            </span>
                          </>
                        )}
                        {notice.targetSession && (
                          <>
                            {(notice.pinned || notice.visibility === 'registered') && (
                              <span aria-hidden="true">·</span>
                            )}
                            <span>Session {notice.targetSession}</span>
                          </>
                        )}
                        {notice.targetCourseCode && (
                          <>
                            {(notice.pinned ||
                              notice.visibility === 'registered' ||
                              notice.targetSession) && <span aria-hidden="true">·</span>}
                            <span>{notice.targetCourseCode}</span>
                          </>
                        )}
                      </p>
                    )}
                    <h2 className="font-serif text-lg font-semibold text-slate-950 dark:text-zinc-100 group-hover:text-pust-800 dark:group-hover:text-emerald-300 transition-colors leading-snug text-left [text-wrap:pretty]">
                      {notice.title}
                    </h2>
                    <p className="text-sm text-slate-700 dark:text-zinc-300 leading-relaxed text-left max-w-3xl">
                      {notice.summary}
                    </p>
                  </div>

                  {/* Right / Bottom Footer: Memo Reference & Action */}
                  <div className="lg:col-span-3 min-w-0 self-stretch pt-3 border-t border-stone-200/80 dark:border-zinc-800 lg:border-0 lg:pt-0.5 flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 font-mono text-xs tabular-nums">
                    <span className="min-w-0 truncate lg:whitespace-normal font-medium text-slate-700 dark:text-zinc-300 lg:text-right break-words">
                      {notice.referenceNo}
                    </span>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <EditTriggerButton
                        target={{ kind: 'notice', notice }}
                        label="Edit"
                        variant="compact"
                      />
                      <span className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-pust-800 dark:text-emerald-400 group-hover:text-pust-950 dark:group-hover:text-emerald-300 whitespace-nowrap">
                        Read Circular
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          </MotionReveal>
        )}
        </SubPagePanel>
      </section>
    </main>
  );
}
