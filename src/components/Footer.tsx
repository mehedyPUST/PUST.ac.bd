'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, Mail, Phone } from 'lucide-react';
import { formatFooterDescription, resolveUniversityContent } from '../lib/cmsDefaults';
import type { AppRoute } from '../lib/routes';
import { EditTriggerButton } from './EditTriggerButton';
import { MotionReveal } from './MotionPrimitives';
import { usePust } from './PustContext';
import { PustCrest } from './PustCrest';
import { PwaInstallButton } from './PwaManager';

interface FooterProps {
  onNavigate?: (route: AppRoute | string) => void;
}

const MOBILE_ESSENTIAL_LINKS = [
  { label: 'About', route: '/about' },
  { label: 'Admissions', route: '/admissions' },
  { label: 'Notices', route: '/notices' },
  { label: 'Dashboard', route: '/dashboard' },
  { label: 'Verify', route: '/verify' },
] as const;

export function Footer({ onNavigate }: FooterProps) {
  const { profile, loadingData } = usePust();
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);
  const { footerConfig } = resolveUniversityContent(profile);
  const resolvedDescription = profile
    ? formatFooterDescription(
        footerConfig.description,
        profile.facultiesCount,
        profile.departmentsCount
      )
    : '';

  const hasCareerLink = [
    ...footerConfig.quickLinks,
    ...footerConfig.governanceLinks,
    ...footerConfig.serviceLinks,
  ].some((item) => item.route === '/career');

  const resolvedQuickLinks = hasCareerLink
    ? footerConfig.quickLinks
    : [...footerConfig.quickLinks, { label: 'Career', route: '/career' }];

  const primaryContact = footerConfig.contacts[0] ?? null;

  function handleLinkClick(
    e: React.MouseEvent<HTMLAnchorElement>,
    target: string
  ) {
    if (
      !onNavigate ||
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }
    e.preventDefault();
    onNavigate(target);
  }

  return (
    <footer
      id="footer"
      className="editable-region relative bg-[linear-gradient(180deg,var(--app-footer-from),var(--app-footer-via),var(--app-footer-to))] text-slate-100 border-t border-[var(--app-footer-border)] print:hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/65 to-transparent"
      />
      {/* Minimalistic Mobile App Footer (< md) */}
      <div className="md:hidden pust-container py-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            aria-label="Pabna University of Science and Technology Home"
            className="min-w-0 flex items-center gap-3 group"
          >
            <PustCrest size={38} variant="light" className="shrink-0" />
            <div className="min-w-0">
              <p className="font-serif text-[13px] font-medium text-white group-hover:text-amber-200 transition-colors leading-snug">
                Pabna University of Science and Technology
              </p>
              <p className="mt-0.5 text-[11px] text-slate-300 leading-tight truncate">
                {profile ? footerConfig.tagline : 'Rajapur, Pabna · Bangladesh'}
              </p>
            </div>
          </Link>
          <PwaInstallButton variant="compact" allowGuideFallback className="shrink-0" />
        </div>

        <nav
          aria-label="Footer quick navigation"
          className="grid grid-cols-3 gap-x-3 border-t border-white/10 pt-1.5 text-xs text-slate-200"
        >
          {MOBILE_ESSENTIAL_LINKS.map((item) => (
            <Link
              key={item.route}
              href={item.route}
              onClick={(e) => handleLinkClick(e, item.route)}
              className="min-h-[44px] inline-flex items-center font-medium text-slate-200 hover:text-white active:opacity-80 transition-colors whitespace-nowrap"
            >
              {item.label}
            </Link>
          ))}
          <button
            type="button"
            aria-expanded={mobileDetailsOpen}
            onClick={() => setMobileDetailsOpen((v) => !v)}
            className="min-h-[44px] inline-flex items-center justify-start gap-1 text-xs font-semibold text-amber-300 hover:text-amber-200 active:opacity-80 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>{mobileDetailsOpen ? 'Hide Info' : 'Contact'}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-150 ${
                mobileDetailsOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        </nav>

        {mobileDetailsOpen && (
          <div className="pt-3 border-t border-white/10 space-y-3 text-xs text-slate-200">
            {primaryContact && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] tabular-nums">
                <a
                  href={`tel:${primaryContact.phone.replace(/\s+/g, '')}`}
                  className="min-h-[44px] inline-flex items-center gap-1.5 text-slate-200 hover:text-amber-300 transition-colors"
                >
                  <Phone className="w-3 h-3 text-amber-300 shrink-0" />
                  <span>{primaryContact.phone}</span>
                </a>
                <a
                  href={`mailto:${primaryContact.email}`}
                  className="min-h-[44px] inline-flex items-center gap-1.5 text-slate-200 hover:text-amber-300 transition-colors break-all"
                >
                  <Mail className="w-3 h-3 text-amber-300 shrink-0" />
                  <span>{primaryContact.email}</span>
                </a>
              </div>
            )}

            {profile && footerConfig.addressLines.length > 0 && (
              <p className="text-[11px] text-slate-300 leading-relaxed">
                {footerConfig.addressLines.join(' · ')}
              </p>
            )}

            {profile && footerConfig.socialLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-300">
                {footerConfig.socialLinks.map((social) => (
                  <a
                    key={`${social.label}-${social.url}`}
                    href={social.url}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[44px] inline-flex items-center hover:text-amber-300 transition-colors"
                  >
                    {social.label}
                  </a>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 empty:hidden">
              <EditTriggerButton
                target={{ kind: 'hero-profile' }}
                label="Edit University Stats"
                variant="dark"
              />
              <EditTriggerButton
                target={{ kind: 'footer-config' }}
                label="Edit Footer & Contact"
                variant="dark"
              />
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] text-slate-300">
          <p className="truncate text-left">
            {profile ? footerConfig.copyrightText : 'Pabna University of Science and Technology'}
          </p>
          <span className="shrink-0 font-mono text-[10px] text-slate-400 tabular-nums">
            PUST
          </span>
        </div>
      </div>

      {/* Institutional Multi-Column Desktop Footer (md+) */}
      <div className="hidden md:block">
        <MotionReveal
          distance={18}
          className="pust-container py-14 grid grid-cols-2 lg:grid-cols-12 gap-8"
        >
          {/* About PUST */}
          <div className="col-span-2 lg:col-span-4 space-y-4">
            <Link
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              aria-label="Pabna University of Science and Technology Home"
              className="group flex items-center gap-3.5 pb-4 border-b border-white/10"
            >
              <PustCrest
                size={54}
                variant="light"
                className="shrink-0 drop-shadow-[0_4px_16px_rgba(251,191,36,0.2)] transition-transform duration-200 group-hover:scale-[1.03]"
              />
              <div className="min-w-0 space-y-0.5">
                {profile && (
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-300">
                    {footerConfig.tagline}
                  </p>
                )}
                <h2 className="font-serif text-lg font-medium text-white group-hover:text-amber-200 transition-colors leading-snug">
                  Pabna University of Science and Technology
                </h2>
              </div>
            </Link>
            {profile ? (
              <p className="text-sm text-slate-200 leading-relaxed">{resolvedDescription}</p>
            ) : loadingData ? (
              <div className="space-y-2 py-1">
                <div className="h-3 w-5/6 rounded bg-white/10" />
                <div className="h-3 w-2/3 rounded bg-white/10" />
              </div>
            ) : null}
            <div className="pt-1 flex flex-wrap items-center gap-2 empty:hidden">
              <EditTriggerButton
                target={{ kind: 'hero-profile' }}
                label="Edit University Stats"
                variant="dark"
              />
              <EditTriggerButton
                target={{ kind: 'footer-config' }}
                label="Edit Footer & Contact"
                variant="dark"
              />
            </div>
            {profile && footerConfig.socialLinks.length > 0 && (
              <div className="pt-2 flex flex-wrap gap-4 text-xs text-slate-200">
                {footerConfig.socialLinks.map((social) => (
                  <a
                    key={`${social.label}-${social.url}`}
                    href={social.url}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-amber-300 hover:underline underline-offset-4 transition-colors"
                  >
                    {social.label}
                  </a>
                ))}
              </div>
            )}
            <div className="pt-2">
              <PwaInstallButton variant="footer" allowGuideFallback />
            </div>
          </div>

          {/* Quick Links & About */}
          <nav aria-label="Quick links" className="lg:col-span-2 space-y-2 text-sm">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-300 mb-2">
              Quick Links
            </p>
            <ul className="space-y-1.5 text-xs sm:text-sm">
              {resolvedQuickLinks.map((item) => (
                <li key={`${item.route}-${item.label}`}>
                  <Link
                    href={item.route}
                    onClick={(e) => handleLinkClick(e, item.route)}
                    className="text-slate-200 hover:text-white hover:underline underline-offset-4 transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Administration & Governance */}
          <nav aria-label="Governance and administration" className="lg:col-span-2 space-y-2 text-sm">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-300 mb-2">
              Governance &amp; Admin
            </p>
            <ul className="space-y-1.5 text-xs sm:text-sm">
              {footerConfig.governanceLinks.map((item) => (
                <li key={`${item.route}-${item.label}`}>
                  <Link
                    href={item.route}
                    onClick={(e) => handleLinkClick(e, item.route)}
                    className="text-slate-200 hover:text-white hover:underline underline-offset-4 transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Academic & Student Services */}
          <nav aria-label="Digital campus services" className="lg:col-span-2 space-y-2 text-sm">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-300 mb-2">
              Digital Services
            </p>
            <ul className="space-y-1.5 text-xs sm:text-sm">
              {footerConfig.serviceLinks.map((item) => (
                <li key={`${item.route}-${item.label}`}>
                  <Link
                    href={item.route}
                    onClick={(e) => handleLinkClick(e, item.route)}
                    className="text-slate-200 hover:text-white hover:underline underline-offset-4 transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact Information */}
          <div className="lg:col-span-2 space-y-2 text-xs text-slate-200">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-300 mb-2">
              Contact
            </p>
            {profile ? (
              <>
                <p className="leading-relaxed text-slate-200">
                  {footerConfig.addressLines.map((line, idx) => (
                    <span key={`${line}-${idx}`}>
                      {idx > 0 && <br />}
                      {line}
                    </span>
                  ))}
                </p>
                {footerConfig.contacts.map((c, idx) => (
                  <p
                    key={`${c.label}-${idx}`}
                    className={`font-mono tabular-nums text-left ${idx === 0 ? 'pt-1' : ''}`}
                  >
                    {c.label}:{' '}
                    <a
                      href={`tel:${c.phone.replace(/\s+/g, '')}`}
                      className="hover:text-amber-300 transition-colors"
                    >
                      {c.phone}
                    </a>
                    <br />
                    <a
                      href={`mailto:${c.email}`}
                      className="hover:text-amber-300 underline decoration-slate-400 hover:decoration-amber-300 transition-colors break-all"
                    >
                      {c.email}
                    </a>
                  </p>
                ))}
              </>
            ) : (
              <p className="text-slate-300 text-left">
                {loadingData ? 'Loading directory contacts...' : 'Contact directory unavailable.'}
              </p>
            )}
          </div>
        </MotionReveal>

        <div className="border-t border-white/10 bg-[var(--app-footer-bottom)]">
          <div className="pust-container py-4 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-slate-200">
            <p className="text-center md:text-left">
              {profile ? footerConfig.copyrightText : 'Pabna University of Science and Technology'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {profile?.convocationDate && (
                <p className="font-mono tabular-nums text-slate-300">
                  First Convocation: {profile.convocationDate} · Rajapur Campus
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
