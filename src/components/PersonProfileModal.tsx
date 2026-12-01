'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import {
  Award,
  BookOpen,
  Briefcase,
  Building2,
  ExternalLink,
  GraduationCap,
  Mail,
  Pencil,
  Phone,
  QrCode,
  UserPlus,
  X,
} from 'lucide-react';
import {
  getDepartmentPersonHref,
  sanitizeTelHref,
  type PersonRoleCategory,
} from '../lib/departmentPeople';
import type {
  DepartmentPersonRecord,
  DepartmentRecord,
  PublicationRecord,
} from '../types/pust';
import { PersonThumbnail } from './PersonProfileView';

interface PersonProfileModalProps {
  open: boolean;
  onClose: () => void;
  person: DepartmentPersonRecord;
  department: DepartmentRecord;
  roleCategory: PersonRoleCategory;
  publications?: PublicationRecord[];
  canEdit?: boolean;
  onEditPerson?: (person: DepartmentPersonRecord, roleCategory: PersonRoleCategory) => void;
  onSharePerson?: (person: DepartmentPersonRecord, roleCategory: PersonRoleCategory) => void;
  onAddAsUser?: (person: DepartmentPersonRecord, roleCategory: PersonRoleCategory) => void;
}

export function PersonProfileModal({
  open,
  onClose,
  person,
  department,
  roleCategory,
  publications = [],
  canEdit = false,
  onEditPerson,
  onSharePerson,
  onAddAsUser,
}: PersonProfileModalProps) {
  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const normalizedLastName = person.name.split(/\s+/).filter(Boolean).pop()?.toLowerCase() || '';
  const matchedPubs = publications.filter(
    (pub) =>
      pub.departmentCode.toUpperCase() === department.code.toUpperCase() &&
      normalizedLastName.length > 2 &&
      pub.authors.toLowerCase().includes(normalizedLastName)
  );

  const profileHref = getDepartmentPersonHref(department.code, person.id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-[2px] p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="person-profile-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl modal-surface-gradient rounded-t-3xl sm:rounded-2xl border border-[var(--app-border-strong)] shadow-2xl overflow-hidden sm:my-auto max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[linear-gradient(135deg,var(--app-header-from),var(--app-header-via),var(--app-header-to))] text-white px-4 sm:px-6 pt-2.5 sm:pt-5 pb-4 sm:pb-5 shrink-0">
          <div className="sm:hidden flex justify-center pb-2" aria-hidden="true">
            <span className="h-1 w-10 rounded-full bg-white/35" />
          </div>
          <div className="flex items-start justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
              <PersonThumbnail person={person} roleCategory={roleCategory} size="md" />
              <div className="min-w-0 space-y-1">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/80">
                  {department.name} ({department.code}) · {roleCategory}
                </p>
                <h2
                  id="person-profile-modal-title"
                  className="font-serif text-xl sm:text-2xl font-medium text-white leading-snug"
                >
                  {person.name}
                </h2>
                <p className="text-xs sm:text-sm text-white/90">{person.designation}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile dialog"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-white/85 hover:text-white hover:bg-white/15 active:scale-95 cursor-pointer shrink-0 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 sm:space-y-6 text-sm text-[var(--app-text-secondary)]">
          {person.onStudyLeave && (
            <div className="px-4 py-2.5 rounded-xl bg-[var(--app-warning-bg)] border border-[var(--app-warning-border)] text-xs font-medium text-[var(--app-warning-text)]">
              Academic Status: Currently on Study Leave
            </div>
          )}

          {/* Quick Metrics & Contact Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 space-y-2.5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--app-accent-text)]">
                Contact &amp; Chamber
              </p>
              {person.officeLocation && (
                <p className="flex items-start gap-2 text-xs text-[var(--app-text)]">
                  <Building2 className="w-4 h-4 text-[var(--app-accent-text)] shrink-0 mt-0.5" />
                  <span>{person.officeLocation}</span>
                </p>
              )}
              {person.phones.map((phone, idx) => (
                <a
                  key={`${phone.value}-${idx}`}
                  href={`tel:${sanitizeTelHref(phone.value)}`}
                  className="flex items-center justify-between gap-2 text-xs font-mono text-[var(--app-text)] hover:text-[var(--app-accent-text)] hover:underline tabular-nums"
                >
                  <span className="inline-flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-[var(--app-accent-text)] shrink-0" />
                    {phone.value}
                  </span>
                  <span className="text-[var(--app-text-faint)]">({phone.type})</span>
                </a>
              ))}
              {person.emails.map((email, idx) => (
                <a
                  key={`${email.value}-${idx}`}
                  href={`mailto:${email.value}`}
                  className="flex items-center justify-between gap-2 text-xs font-mono text-[var(--app-text)] hover:text-[var(--app-accent-text)] hover:underline"
                >
                  <span className="inline-flex items-center gap-2 min-w-0 truncate">
                    <Mail className="w-3.5 h-3.5 text-[var(--app-info-text)] shrink-0" />
                    <span className="truncate">{email.value}</span>
                  </span>
                  <span className="text-[var(--app-text-faint)] shrink-0">({email.type})</span>
                </a>
              ))}
              {person.phones.length === 0 &&
                person.emails.length === 0 &&
                !person.officeLocation && (
                  <p className="text-xs text-[var(--app-text-faint)]">
                    Contact via Department of {department.code} Office.
                  </p>
                )}
            </div>

            <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)] p-4 space-y-2.5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--app-accent-text)]">
                Academic Credentials
              </p>
              {person.qualification && (
                <div>
                  <span className="text-[11px] font-mono text-[var(--app-text-faint)] block">Qualification</span>
                  <span className="text-xs font-medium text-[var(--app-text)]">{person.qualification}</span>
                </div>
              )}
              {person.researchArea && (
                <div>
                  <span className="text-[11px] font-mono text-[var(--app-text-faint)] block">
                    Primary Research Area
                  </span>
                  <span className="text-xs text-[var(--app-text-secondary)] leading-relaxed">
                    {person.researchArea}
                  </span>
                </div>
              )}
              {person.totalPublications !== undefined && (
                <div className="pt-1 flex items-center justify-between border-t border-[var(--app-border)] text-xs">
                  <span className="text-[var(--app-text-muted)]">Indexed Publications</span>
                  <span className="font-mono font-semibold text-[var(--app-accent-text)] tabular-nums">
                    {person.totalPublications}
                  </span>
                </div>
              )}
            </div>
          </div>

          {person.bio && (
            <div className="space-y-1.5">
              <h3 className="font-serif text-base font-medium text-[var(--app-text)]">Biography</h3>
              <p className="text-xs sm:text-sm text-[var(--app-text-secondary)] leading-relaxed whitespace-pre-line">
                {person.bio}
              </p>
            </div>
          )}

          {person.education && person.education.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-serif text-base font-medium text-[var(--app-text)] flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[var(--app-accent-text)]" />
                Education
              </h3>
              <ul className="list-disc pl-5 text-xs sm:text-sm space-y-1 text-[var(--app-text-secondary)]">
                {person.education.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {((person.teachingExperience && person.teachingExperience.length > 0) ||
            (person.administrativeExperience && person.administrativeExperience.length > 0)) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {person.teachingExperience && person.teachingExperience.length > 0 && (
                <div className="space-y-1.5">
                  <h3 className="font-serif text-base font-medium text-[var(--app-text)] flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-[var(--app-accent-text)]" />
                    Teaching Experience
                  </h3>
                  <ul className="list-disc pl-5 text-xs space-y-1 text-[var(--app-text-secondary)]">
                    {person.teachingExperience.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              {person.administrativeExperience && person.administrativeExperience.length > 0 && (
                <div className="space-y-1.5">
                  <h3 className="font-serif text-base font-medium text-[var(--app-text)] flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[var(--app-accent-text)]" />
                    Administrative Roles
                  </h3>
                  <ul className="list-disc pl-5 text-xs space-y-1 text-[var(--app-text-secondary)]">
                    {person.administrativeExperience.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {person.researchInterests && person.researchInterests.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="font-serif text-base font-medium text-[var(--app-text)] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[var(--app-accent-text)]" />
                Research Interests
              </h3>
              <p className="text-xs sm:text-sm text-[var(--app-text-secondary)]">
                {person.researchInterests.join(' · ')}
              </p>
            </div>
          )}

          {person.awards && person.awards.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="font-serif text-base font-medium text-[var(--app-text)] flex items-center gap-2">
                <Award className="w-4 h-4 text-[var(--app-warning-text)]" />
                Awards &amp; Fellowships
              </h3>
              <ul className="list-disc pl-5 text-xs space-y-1 text-[var(--app-text-secondary)]">
                {person.awards.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {(matchedPubs.length > 0 ||
            (person.journalArticles && person.journalArticles.length > 0) ||
            (person.conferenceProceedings && person.conferenceProceedings.length > 0)) && (
            <div className="space-y-2.5 pt-2 border-t border-[var(--app-border)]">
              <h3 className="font-serif text-base font-medium text-[var(--app-text)]">
                Selected Publications
              </h3>
              <ul className="space-y-2 text-xs text-[var(--app-text-secondary)]">
                {matchedPubs.slice(0, 6).map((pub) => (
                  <li key={pub.id} className="p-3 rounded-lg card-surface-gradient-alt border border-[var(--app-border)]">
                    <p className="font-medium text-[var(--app-text)]">{pub.title}</p>
                    <p className="font-mono text-[11px] text-[var(--app-text-muted)] mt-0.5 tabular-nums">
                      {pub.venue} · {pub.year}
                      {pub.doi ? ` · DOI: ${pub.doi}` : ''}
                    </p>
                  </li>
                ))}
                {(person.journalArticles || []).slice(0, 5).map((art, idx) => (
                  <li key={`j-${idx}`} className="p-2.5 rounded-lg card-surface-gradient-alt border border-[var(--app-border)]">
                    {art}
                  </li>
                ))}
                {(person.conferenceProceedings || []).slice(0, 4).map((proc, idx) => (
                  <li key={`c-${idx}`} className="p-2.5 rounded-lg card-surface-gradient border border-[var(--app-border)]">
                    {proc}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-6 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:py-4 border-t border-[var(--app-border)] bg-[var(--app-surface-2)] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <Link
            href={profileHref}
            onClick={onClose}
            className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-accent-text)] hover:underline"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Direct Profile Link
          </Link>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            {canEdit && onAddAsUser && (
              <button
                type="button"
                onClick={() => {
                  onAddAsUser(person, roleCategory);
                }}
                className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl sm:rounded-lg text-xs font-semibold bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-ink)] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Add as site user
              </button>
            )}
            {canEdit && onEditPerson && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditPerson(person, roleCategory);
                }}
                className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl sm:rounded-lg text-xs font-semibold border border-[var(--app-warning-border)] bg-[var(--app-warning-bg)] text-[var(--app-warning-text)] hover:brightness-95 dark:hover:brightness-110 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit Profile
              </button>
            )}
            {onSharePerson && (
              <button
                type="button"
                onClick={() => onSharePerson(person, roleCategory)}
                className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl sm:rounded-lg text-xs font-medium border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text)] hover:border-[var(--app-accent)] hover:text-[var(--app-accent-text)] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              >
                <QrCode className="w-3.5 h-3.5" />
                Share &amp; vCard
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] sm:min-h-[38px] px-4 py-1.5 rounded-xl sm:rounded-lg text-xs font-semibold bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-ink)] active:scale-95 transition-all cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
