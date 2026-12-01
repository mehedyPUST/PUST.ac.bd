'use client';

import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  BookOpen,
  Building2,
  Check,
  Copy,
  Download,
  Mail,
  Phone,
  QrCode,
  Share2,
  UserPlus,
  UserRound,
  X,
} from 'lucide-react';
import { isSafeMediaUrl } from '../lib/media';
import {
  downloadPersonVCard,
  getDepartmentPersonHref,
  sanitizeTelHref,
  type PersonRoleCategory,
} from '../lib/departmentPeople';
import type { DepartmentPersonRecord, DepartmentRecord } from '../types/pust';
import { AddPersonAsUserModal } from './AddPersonAsUserModal';
import { MotionReveal } from './MotionPrimitives';
import { usePust } from './PustContext';

function getInitials(name: string): string {
  const cleaned = (name || '')
    .replace(/\b(Prof\.|Professor|Dr\.|Engr\.|Md\.|Mr\.|Ms\.|Mrs\.)\s*/gi, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PU';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function PersonThumbnail({
  person,
  roleCategory,
  size = 'md',
}: {
  person: DepartmentPersonRecord;
  roleCategory?: PersonRoleCategory;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const dims =
    size === 'sm'
      ? 'w-14 h-14 text-sm rounded-xl'
      : size === 'lg'
      ? 'w-20 h-20 sm:w-24 sm:h-24 text-xl rounded-2xl'
      : 'w-16 h-16 text-base rounded-xl';

  const hasValidPhoto =
    !imgFailed && typeof person.photoUrl === 'string' && isSafeMediaUrl(person.photoUrl.trim());

  if (hasValidPhoto) {
    return (
      <div
        className={`${dims} overflow-hidden border border-[var(--app-border)] bg-[var(--app-surface-2)] shrink-0 shadow-xs`}
      >
        <img
          src={person.photoUrl!.trim()}
          alt={person.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const palette =
    roleCategory === 'Chairman'
      ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] border-[var(--app-accent)]'
      : roleCategory === 'Department Officer'
      ? 'bg-[var(--app-text-secondary)] text-[var(--app-surface)] border-[var(--app-border-strong)]'
      : 'bg-[var(--app-surface-2)] text-[var(--app-accent-text)] border-[var(--app-accent-border)]';

  return (
    <div
      aria-hidden="true"
      className={`${dims} ${palette} border shrink-0 flex flex-col items-center justify-center font-serif font-semibold tracking-tight select-none`}
    >
      <span>{getInitials(person.name)}</span>
    </div>
  );
}

export function PersonProfileView({
  person,
  department,
  roleCategory,
}: {
  person: DepartmentPersonRecord;
  department: DepartmentRecord;
  roleCategory: PersonRoleCategory;
}) {
  const { user, editMode } = usePust();
  const canAdminEdit = Boolean(user?.role === 'admin' && editMode);
  const [addAsUserOpen, setAddAsUserOpen] = useState(false);
  const [qrVisible, setQrVisible] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [currentUrl, setCurrentUrl] = useState(() =>
    getDepartmentPersonHref(department.code, person.id)
  );
  const qrBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCurrentUrl(window.location.href);
    }
  }, []);

  async function handleCopyUrl() {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // Clipboard blocked
    }
  }

  function handleDownloadQrSvg() {
    const svg = qrBoxRef.current?.querySelector('svg');
    if (!svg) return;
    const serialized = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${person.id || 'faculty'}-profile-qr.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function handleGenerateQr() {
    if (typeof window !== 'undefined') {
      setCurrentUrl(window.location.href);
    }
    setQrVisible(true);
  }

  return (
    <>
      <div className="card-surface-gradient rounded-2xl border border-[var(--app-border)] p-4 sm:p-8 space-y-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-[var(--app-border)]">
          <PersonThumbnail person={person} roleCategory={roleCategory} size="lg" />
          <div className="min-w-0 space-y-1.5 flex-1">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--app-accent-text)]">
              {department.name} ({department.code}) · {roleCategory}
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[var(--app-text)]">
              {person.name}
            </h1>
            <p className="text-sm font-medium text-[var(--app-text-secondary)]">{person.designation}</p>
            {person.qualification && (
              <p className="text-xs text-[var(--app-text-muted)]">{person.qualification}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center shrink-0">
            <button
              type="button"
              onClick={() => (qrVisible ? setQrVisible(false) : handleGenerateQr())}
              aria-expanded={qrVisible}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] sm:min-h-[38px] rounded-lg text-xs font-semibold border active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer ${
                qrVisible
                  ? 'bg-[var(--app-accent-hover)] text-[var(--app-accent-ink)] border-[var(--app-accent-hover)]'
                  : 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] border-[var(--app-accent)] hover:bg-[var(--app-accent-hover)]'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              {qrVisible ? 'Hide Profile QR' : 'Share Profile'}
            </button>
            <button
              type="button"
              onClick={() => downloadPersonVCard(person, department, currentUrl)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] sm:min-h-[38px] rounded-lg text-xs font-semibold border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Save Contact (.vcf)
            </button>
            {canAdminEdit && (
              <button
                type="button"
                onClick={() => setAddAsUserOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] sm:min-h-[38px] rounded-lg text-xs font-semibold bg-[var(--app-surface-2)] text-[var(--app-accent-text)] border border-[var(--app-accent-border)] hover:bg-[var(--app-accent)] hover:text-[var(--app-accent-ink)] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Add as site user
              </button>
            )}
          </div>
        </div>

        {/* Interactive Share Profile QR Code Panel */}
        <AnimatePresence initial={false}>
          {qrVisible && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-xl border border-[var(--app-accent-border)] card-surface-gradient-alt p-5 flex flex-col sm:flex-row items-center gap-5"
            >
              <div
                ref={qrBoxRef}
                className="p-3 rounded-xl bg-white border border-[var(--app-border)] shadow-xs shrink-0"
              >
                <QRCodeSVG
                  value={currentUrl}
                  size={152}
                  level="M"
                  bgColor="#FFFFFF"
                  fgColor="#0F172A"
                  title={`QR code for ${person.name} profile URL`}
                />
              </div>

              <div className="flex-1 min-w-0 space-y-3 text-center sm:text-left">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--app-accent-text)] flex items-center justify-center sm:justify-start gap-1.5">
                      <Share2 className="w-3.5 h-3.5" />
                      Faculty Contact QR Code
                    </p>
                    <p className="text-xs text-[var(--app-text-muted)] mt-1">
                      Students can scan this QR code to open {person.name}&apos;s profile page or save their official contact card directly.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQrVisible(false)}
                    aria-label="Close QR panel"
                    className="min-w-[44px] min-h-[44px] sm:min-w-[32px] sm:min-h-[32px] inline-flex items-center justify-center rounded-lg text-[var(--app-text-muted)] hover:bg-[var(--app-surface-2)] hover:text-[var(--app-text)] cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={currentUrl}
                    aria-label="Current faculty profile URL"
                    className="flex-1 min-w-0 min-h-[44px] sm:min-h-[38px] px-3 py-1.5 text-xs font-mono rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text)]"
                  />
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-[38px] rounded-lg text-xs font-semibold bg-[var(--app-accent)] text-[var(--app-accent-ink)] hover:bg-[var(--app-accent-hover)] active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedUrl ? 'Copied' : 'Copy Link'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadQrSvg}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-[36px] rounded-lg text-xs font-medium border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download QR (.svg)
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadPersonVCard(person, department, currentUrl)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-[36px] rounded-lg text-xs font-medium border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Save Contact (.vcf)
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <MotionReveal distance={18} className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div className="space-y-3">
            <h2 className="font-serif text-lg font-medium text-[var(--app-text)] flex items-center gap-2">
              <UserRound className="w-4 h-4 text-[var(--app-accent-text)]" />
              Contact &amp; Office
            </h2>
            <div className="space-y-2 text-xs sm:text-sm">
              {person.officeLocation && (
                <p className="flex items-center gap-2 text-[var(--app-text-secondary)]">
                  <Building2 className="w-4 h-4 text-[var(--app-text-faint)] shrink-0" />
                  <span>{person.officeLocation}</span>
                </p>
              )}
              {person.phones.map((phone, idx) => (
                <a
                  key={`${phone.value}-${idx}`}
                  href={`tel:${sanitizeTelHref(phone.value)}`}
                  className="flex items-center gap-2 min-w-0 min-h-[44px] sm:min-h-0 py-1 font-mono text-[var(--app-text)] hover:text-[var(--app-accent-text)] hover:underline tabular-nums"
                >
                  <Phone className="w-4 h-4 text-[var(--app-accent-text)] shrink-0" />
                  <span className="break-all">
                    {phone.value} ({phone.type})
                  </span>
                </a>
              ))}
              {person.emails.map((email, idx) => (
                <a
                  key={`${email.value}-${idx}`}
                  href={`mailto:${email.value}`}
                  className="flex items-center gap-2 min-w-0 min-h-[44px] sm:min-h-0 py-1 font-mono text-[var(--app-text)] hover:text-[var(--app-accent-text)] hover:underline"
                >
                  <Mail className="w-4 h-4 text-[var(--app-info-text)] shrink-0" />
                  <span className="break-all">
                    {email.value} ({email.type})
                  </span>
                </a>
              ))}
            </div>
          </div>

          {(person.researchArea ||
            (person.researchInterests && person.researchInterests.length > 0)) && (
            <div className="space-y-3">
              <h2 className="font-serif text-lg font-medium text-[var(--app-text)] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[var(--app-accent-text)]" />
                Research Focus
              </h2>
              {person.researchArea && (
                <p className="text-xs sm:text-sm text-[var(--app-text-secondary)] leading-relaxed">
                  {person.researchArea}
                </p>
              )}
              {person.awards && person.awards.length > 0 && (
                <div className="pt-2 space-y-1">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--app-text-muted)] flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-[var(--app-warning-text)]" />
                    Honors &amp; Awards
                  </p>
                  <ul className="list-disc pl-5 text-xs text-[var(--app-text-secondary)] space-y-1">
                    {person.awards.map((award, i) => (
                      <li key={i}>{award}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </MotionReveal>

        {person.bio && (
          <MotionReveal distance={18} delay={0.04} className="pt-4 border-t border-[var(--app-border)] space-y-2">
            <h2 className="font-serif text-lg font-medium text-[var(--app-text)]">Biography</h2>
            <p className="text-sm text-[var(--app-text-secondary)] leading-relaxed whitespace-pre-line">{person.bio}</p>
          </MotionReveal>
        )}
      </div>

      {addAsUserOpen && (
        <AddPersonAsUserModal
          open={true}
          onClose={() => setAddAsUserOpen(false)}
          person={person}
          department={department}
          roleCategory={roleCategory}
        />
      )}
    </>
  );
}
