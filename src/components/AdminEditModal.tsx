'use client';

import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { toNullableClearable } from '../lib/adminHelpers';
import { pustApi } from '../lib/api';
import { detectAttachmentType } from '../lib/media';
import { AcademicAndFacilitiesEditors } from './admin-edit/AcademicAndFacilitiesEditors';
import { AdminOfficeEditor } from './admin-edit/AdminOfficeEditor';
import { CampusAndGovernanceEditors } from './admin-edit/CampusAndGovernanceEditors';
import { DepartmentPersonEditor } from './admin-edit/DepartmentPersonEditor';
import { HomeAndFooterEditors } from './admin-edit/HomeAndFooterEditors';
import { CmsImageField } from './admin-edit/shared';
import type {
  AboutContentRecord,
  AdministrativeUnit,
  BannerSlideRecord,
  DepartmentRecord,
  EditModalTarget,
  FacultyName,
  GalleryItemRecord,
  JournalRecord,
  LeadershipOfficer,
  NoticeBoardScope,
  NoticeCategory,
  NoticeVisibility,
  UniversityProfile,
  ViceChancellorRecord,
} from '../types/pust';

interface AdminEditModalProps {
  target: EditModalTarget | null;
  onClose: () => void;
  profile: UniversityProfile | null;
  aboutSections: AboutContentRecord[];
  vcProfiles: ViceChancellorRecord[];
  bannerSlides: BannerSlideRecord[];
  departments: DepartmentRecord[];
  onRefreshProfile: () => Promise<void>;
  onRefreshNotices: () => Promise<void>;
  onRefreshDepartments: () => Promise<void>;
  onRefreshPublications: () => Promise<void>;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Unable to read selected file.'));
    reader.readAsDataURL(file);
  });
}

const NOTICE_CATEGORIES: NoticeCategory[] = [
  'General',
  'Admission',
  'Academic',
  'Examination',
  'Result',
  'Course',
  'Job & Tender',
  'NOC & Orders',
  'Press Release',
];

const FACULTIES: FacultyName[] = [
  'Faculty of Engineering and Technology',
  'Faculty of Science',
  'Faculty of Business Studies',
  'Faculty of Humanities and Social Science',
  'Faculty of Life and Earth Science',
];

const GALLERY_CATEGORIES: GalleryItemRecord['category'][] = [
  'Convocation',
  'Academic Event',
  'Festival',
  'Campus Life',
];

const UNIT_CATEGORIES: AdministrativeUnit['category'][] = [
  'Statutory Governance',
  'Administrative Office',
  'Specialized Cell & Institute',
];

const INPUT_CLASS =
  'w-full min-h-[44px] sm:min-h-0 px-3.5 py-2 text-sm rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text)] focus:outline-none focus:border-[var(--app-accent)] focus:bg-[var(--app-surface)]';
const LABEL_CLASS = 'block text-xs font-semibold uppercase tracking-wider text-[var(--app-text-muted)] mb-1.5';

export function AdminEditModal({
  target,
  onClose,
  profile,
  aboutSections,
  vcProfiles,
  bannerSlides,
  departments,
  onRefreshProfile,
  onRefreshNotices,
  onRefreshDepartments,
  onRefreshPublications,
}: AdminEditModalProps) {
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // 1. Hero & Profile stats state
  const [navbarTagline, setNavbarTagline] = useState('');
  const [heroEyebrow, setHeroEyebrow] = useState('');
  const [heroTitle, setHeroTitle] = useState('');
  const [heroSubtitle, setHeroSubtitle] = useState('');
  const [convocationDate, setConvocationDate] = useState('');
  const [establishedYear, setEstablishedYear] = useState(0);
  const [campusAcres, setCampusAcres] = useState(0);
  const [facultiesCount, setFacultiesCount] = useState(0);
  const [departmentsCount, setDepartmentsCount] = useState(0);
  const [facultyMembersCount, setFacultyMembersCount] = useState(0);
  const [studentsCount, setStudentsCount] = useState(0);

  // 2. Banner slide state
  const [bannerMode, setBannerMode] = useState<'edit' | 'create'>('edit');
  const [selectedSlideId, setSelectedSlideId] = useState<string>('');
  const [slideImageUrl, setSlideImageUrl] = useState('');
  const [slideCaption, setSlideCaption] = useState('');
  const [slideAlt, setSlideAlt] = useState('');

  // 3. VC state
  const [vcName, setVcName] = useState('');
  const [vcTenure, setVcTenure] = useState('');
  const [vcEmail, setVcEmail] = useState('');
  const [vcPhone, setVcPhone] = useState('');
  const [vcPhotoUrl, setVcPhotoUrl] = useState('');
  const [vcMessage, setVcMessage] = useState('');
  const [vcPromoteNew, setVcPromoteNew] = useState(false);

  // 4. About state
  const [aboutSlug, setAboutSlug] = useState<AboutContentRecord['slug']>('our-university');
  const [aboutTitle, setAboutTitle] = useState('');
  const [aboutBody, setAboutBody] = useState('');

  // 5. Notice state
  const [noticeRef, setNoticeRef] = useState('');
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeCategory, setNoticeCategory] = useState<NoticeCategory>('General');
  const [noticeDeptCode, setNoticeDeptCode] = useState('REG');
  const [noticeScope, setNoticeScope] = useState<NoticeBoardScope>('central');
  const [noticeVisibility, setNoticeVisibility] = useState<NoticeVisibility>('public');
  const [noticeSession, setNoticeSession] = useState('');
  const [noticeCourseCode, setNoticeCourseCode] = useState('');
  const [noticeSummary, setNoticeSummary] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticePinned, setNoticePinned] = useState(false);
  const [noticeAttachName, setNoticeAttachName] = useState('');
  const [noticeAttachUrl, setNoticeAttachUrl] = useState('');
  const [noticeAttachType, setNoticeAttachType] = useState<'image' | 'pdf' | 'other'>('pdf');

  // 6. Gallery state
  const [galTitle, setGalTitle] = useState('');
  const [galDescription, setGalDescription] = useState('');
  const [galCategory, setGalCategory] = useState<GalleryItemRecord['category']>('Academic Event');
  const [galMediaType, setGalMediaType] = useState<GalleryItemRecord['mediaType']>('photo');
  const [galMediaUrl, setGalMediaUrl] = useState('');
  const [galEventDate, setGalEventDate] = useState('');
  const [galVisibility, setGalVisibility] = useState<'public' | 'registered'>('public');

  // 7. Publication state
  const [pubTitle, setPubTitle] = useState('');
  const [pubAuthors, setPubAuthors] = useState('');
  const [pubDeptCode, setPubDeptCode] = useState('CSE');
  const [pubDomain, setPubDomain] = useState('');
  const [pubYear, setPubYear] = useState(2026);
  const [pubVenue, setPubVenue] = useState('');
  const [pubDoi, setPubDoi] = useState('');
  const [pubUrl, setPubUrl] = useState('');

  // 8. Journals state
  const [journalsList, setJournalsList] = useState<JournalRecord[]>([]);

  // 9. Department state
  const [deptCode, setDeptCode] = useState('');
  const [deptOfficialCode, setDeptOfficialCode] = useState('');
  const [deptName, setDeptName] = useState('');
  const [deptFaculty, setDeptFaculty] = useState<FacultyName>('Faculty of Engineering and Technology');
  const [deptEstablished, setDeptEstablished] = useState(2008);
  const [deptChairman, setDeptChairman] = useState('');
  const [deptContactPhone, setDeptContactPhone] = useState('');
  const [deptContactEmail, setDeptContactEmail] = useState('');
  const [deptCoverImageUrl, setDeptCoverImageUrl] = useState('');
  const [deptFacultyCount, setDeptFacultyCount] = useState<string>('');
  const [deptIntake, setDeptIntake] = useState(40);
  const [deptBuilding, setDeptBuilding] = useState('');
  const [deptDegreesText, setDeptDegreesText] = useState('');
  const [deptSummary, setDeptSummary] = useState('');
  const [deptResearchText, setDeptResearchText] = useState('');
  const [deptLabsText, setDeptLabsText] = useState('');

  // 10. Leadership state
  const [leadershipList, setLeadershipList] = useState<LeadershipOfficer[]>([]);
  const [selectedOfficerIdx, setSelectedOfficerIdx] = useState<number>(0);

  // 11. Unit state
  const [unitsList, setUnitsList] = useState<AdministrativeUnit[]>([]);
  const [selectedUnitIdx, setSelectedUnitIdx] = useState<number>(0);

  useEffect(() => {
    if (!target) return;
    setError(null);
    setConfirmDelete(false);
    setSaving(false);
    setUploading(false);

    if (target.kind === 'hero-profile') {
      setNavbarTagline(profile?.navbarTagline || '');
      setHeroEyebrow(profile?.heroEyebrow || '');
      setHeroTitle(profile?.heroTitle || '');
      setHeroSubtitle(profile?.heroSubtitle || '');
      setConvocationDate(profile?.convocationDate || '');
      setEstablishedYear(profile?.establishedYear ?? 0);
      setCampusAcres(profile?.campusAcres ?? 0);
      setFacultiesCount(profile?.facultiesCount ?? 0);
      setDepartmentsCount(profile?.departmentsCount ?? 0);
      setFacultyMembersCount(profile?.facultyMembersCount ?? 0);
      setStudentsCount(profile?.studentsCount ?? 0);
    } else if (target.kind === 'banner') {
      const slide =
        bannerSlides.find((s) => s.id === target.slideId) || bannerSlides[0] || null;
      if (slide) {
        setBannerMode('edit');
        setSelectedSlideId(slide.id);
        setSlideImageUrl(slide.imageUrl);
        setSlideCaption(slide.caption);
        setSlideAlt(slide.alt || '');
      } else {
        setBannerMode('create');
        setSelectedSlideId('');
        setSlideImageUrl('');
        setSlideCaption('');
        setSlideAlt('');
      }
    } else if (target.kind === 'vc') {
      if (target.vcId === 'new-former') {
        setVcName('');
        setVcTenure('');
        setVcEmail('');
        setVcPhone('');
        setVcPhotoUrl('');
        setVcMessage('');
        setVcPromoteNew(false);
      } else {
        const selectedVc =
          (target.vcId ? vcProfiles.find((v) => v.id === target.vcId) : undefined) ||
          vcProfiles.find((v) => v.isCurrent) ||
          vcProfiles[0];
        setVcName(selectedVc?.name || '');
        setVcTenure(selectedVc?.tenure || '');
        setVcEmail(selectedVc?.email || '');
        setVcPhone(selectedVc?.phone || '');
        setVcPhotoUrl(selectedVc?.photoUrl || '');
        setVcMessage(selectedVc?.message || '');
        setVcPromoteNew(false);
      }
    } else if (target.kind === 'about') {
      const sec = aboutSections.find((s) => s.slug === target.slug) || aboutSections[0];
      setAboutSlug(target.slug);
      setAboutTitle(sec?.title || '');
      setAboutBody(sec?.body || '');
    } else if (target.kind === 'notice') {
      const n = target.notice;
      if (n) {
        setNoticeRef(n.referenceNo);
        setNoticeTitle(n.title);
        setNoticeCategory(n.category);
        setNoticeDeptCode(n.departmentCode);
        setNoticeScope(n.boardScope);
        setNoticeVisibility(n.visibility);
        setNoticeSession(n.targetSession || '');
        setNoticeCourseCode(n.targetCourseCode || '');
        setNoticeSummary(n.summary);
        setNoticeBody(n.body);
        setNoticePinned(Boolean(n.pinned));
        setNoticeAttachName(n.attachmentName || '');
        setNoticeAttachUrl(n.attachmentUrl || '');
        setNoticeAttachType(n.attachmentType || 'pdf');
      } else {
        const defaultDept = target.defaultDepartmentCode?.trim().toUpperCase();
        setNoticeRef(
          defaultDept
            ? `PUST/${defaultDept}/${new Date().getFullYear()}/`
            : `PUST/REG/${new Date().getFullYear()}/`
        );
        setNoticeTitle('');
        setNoticeCategory(
          target.defaultCategory || (defaultDept ? 'Academic' : 'General')
        );
        setNoticeDeptCode(defaultDept || 'REG');
        setNoticeScope(defaultDept ? 'department' : 'central');
        setNoticeVisibility('public');
        setNoticeSession('');
        setNoticeCourseCode('');
        setNoticeSummary('');
        setNoticeBody('');
        setNoticePinned(false);
        setNoticeAttachName('');
        setNoticeAttachUrl('');
        setNoticeAttachType('pdf');
      }
    } else if (target.kind === 'gallery') {
      const g = target.item;
      if (g) {
        setGalTitle(g.title);
        setGalDescription(g.description);
        setGalCategory(g.category);
        setGalMediaType(g.mediaType);
        setGalMediaUrl(g.mediaUrl);
        setGalEventDate(g.eventDate);
        setGalVisibility(g.visibility || 'public');
      } else {
        setGalTitle('');
        setGalDescription('');
        setGalCategory('Academic Event');
        setGalMediaType('photo');
        setGalMediaUrl('');
        setGalEventDate(new Date().toISOString().slice(0, 10));
        setGalVisibility('public');
      }
    } else if (target.kind === 'publication') {
      const p = target.publication;
      if (p) {
        setPubTitle(p.title);
        setPubAuthors(p.authors);
        setPubDeptCode(p.departmentCode);
        setPubDomain(p.domain);
        setPubYear(p.year);
        setPubVenue(p.venue);
        setPubDoi(p.doi || '');
        setPubUrl(p.url || '');
      } else {
        setPubTitle('');
        setPubAuthors('');
        setPubDeptCode(departments[0]?.code || 'CSE');
        setPubDomain('');
        setPubYear(new Date().getFullYear());
        setPubVenue('');
        setPubDoi('');
        setPubUrl('');
      }
    } else if (target.kind === 'journals') {
      setJournalsList(structuredClone(profile?.journals || []));
    } else if (target.kind === 'department') {
      const d = target.department;
      if (d) {
        setDeptCode(d.code);
        setDeptOfficialCode(d.officialCode || '');
        setDeptName(d.name);
        setDeptFaculty(d.faculty);
        setDeptEstablished(d.established);
        setDeptChairman(d.chairmanName);
        setDeptContactPhone(d.contactPhone || '');
        setDeptContactEmail(d.contactEmail || '');
        setDeptCoverImageUrl(d.coverImageUrl || '');
        setDeptFacultyCount(d.facultyCount !== undefined ? String(d.facultyCount) : '');
        setDeptIntake(d.intakeSeats);
        setDeptBuilding(d.building);
        setDeptDegreesText(d.degrees.join(', '));
        setDeptSummary(d.summary);
        setDeptResearchText(d.researchFocus.join('\n'));
        setDeptLabsText(d.laboratories.join('\n'));
      } else {
        setDeptCode('');
        setDeptOfficialCode('');
        setDeptName('');
        setDeptFaculty('Faculty of Engineering and Technology');
        setDeptEstablished(new Date().getFullYear());
        setDeptChairman('');
        setDeptContactPhone('');
        setDeptContactEmail('');
        setDeptCoverImageUrl('');
        setDeptFacultyCount('');
        setDeptIntake(40);
        setDeptBuilding('Academic Building I');
        setDeptDegreesText('B.Sc. (Hons.)');
        setDeptSummary('');
        setDeptResearchText('');
        setDeptLabsText('');
      }
    } else if (target.kind === 'leadership') {
      const list = structuredClone(profile?.leadership || []);
      setLeadershipList(list);
      const idx =
        typeof target.officerIndex === 'number' &&
        target.officerIndex >= 0 &&
        target.officerIndex < list.length
          ? target.officerIndex
          : 0;
      setSelectedOfficerIdx(idx);
    } else if (target.kind === 'unit') {
      const list = structuredClone(profile?.units || []);
      setUnitsList(list);
      const idx = target.unitCode
        ? Math.max(0, list.findIndex((u) => u.code === target.unitCode))
        : 0;
      setSelectedUnitIdx(idx);
    }
  }, [target, profile, aboutSections, vcProfiles, bannerSlides, departments]);

  useEffect(() => {
    if (!target) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [target, onClose]);

  if (!target) return null;

  async function handleImageUpload(
    e: ChangeEvent<HTMLInputElement>,
    purpose: 'banner' | 'notice' | 'gallery',
    onSuccess: (url: string, fileName: string, kind: 'image' | 'pdf') => void
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const dataBase64 = await readFileAsDataUrl(file);
      const res = await pustApi.uploadMediaToImageKit({
        purpose,
        fileName: file.name,
        mimeType: file.type || (purpose === 'notice' ? 'application/pdf' : 'image/jpeg'),
        dataBase64,
      });
      onSuccess(res.url, res.name, res.attachmentType);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload file.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  function switchBannerSlide(id: string) {
    const found = bannerSlides.find((s) => s.id === id);
    if (!found) return;
    setBannerMode('edit');
    setSelectedSlideId(found.id);
    setSlideImageUrl(found.imageUrl);
    setSlideCaption(found.caption);
    setSlideAlt(found.alt || '');
  }

  function switchAboutSlug(slug: AboutContentRecord['slug']) {
    const sec = aboutSections.find((s) => s.slug === slug);
    setAboutSlug(slug);
    setAboutTitle(sec?.title || '');
    setAboutBody(sec?.body || '');
  }

  async function handleMoveBanner(direction: -1 | 1) {
    const idx = bannerSlides.findIndex((s) => s.id === selectedSlideId);
    if (idx === -1) return;
    const nextIdx = idx + direction;
    if (nextIdx < 0 || nextIdx >= bannerSlides.length) return;
    const copy = [...bannerSlides];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    setSaving(true);
    setError(null);
    try {
      await pustApi.reorderBannerSlides(copy.map((s) => s.id));
      await onRefreshProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reorder banner slides.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveProfilePatch(patch: Partial<UniversityProfile>) {
    await pustApi.updateUniversityProfile(patch);
    await onRefreshProfile();
  }

  const editingVcRecord =
    target.kind === 'vc' && target.vcId && target.vcId !== 'new-former'
      ? vcProfiles.find((v) => v.id === target.vcId)
      : undefined;
  const isEditingFormerVc = Boolean(editingVcRecord && !editingVcRecord.isCurrent);
  const isCreatingFormerVc = target.kind === 'vc' && target.vcId === 'new-former';

  async function handleDeleteEntity() {
    if (!target) return;
    setSaving(true);
    setError(null);
    try {
      if (target.kind === 'banner' && selectedSlideId) {
        await pustApi.deleteBannerSlide(selectedSlideId);
        await onRefreshProfile();
      } else if (target.kind === 'notice' && target.notice) {
        await pustApi.deleteNotice(target.notice.id);
        await onRefreshNotices();
      } else if (target.kind === 'gallery' && target.item) {
        await pustApi.deleteGalleryItem(target.item.id);
        await onRefreshProfile();
      } else if (target.kind === 'publication' && target.publication) {
        await pustApi.deletePublication(target.publication.id);
        await onRefreshPublications();
      } else if (target.kind === 'department' && target.department) {
        await pustApi.deleteDepartment(target.department.id);
        await onRefreshDepartments();
      } else if (target.kind === 'vc' && isEditingFormerVc && editingVcRecord) {
        await pustApi.deleteViceChancellorById(editingVcRecord.id);
        await onRefreshProfile();
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!target) return;
    setSaving(true);
    setError(null);

    try {
      if (target.kind === 'hero-profile') {
        await pustApi.updateUniversityProfile({
          navbarTagline: navbarTagline.trim(),
          heroEyebrow: heroEyebrow.trim(),
          heroTitle: heroTitle.trim(),
          heroSubtitle: heroSubtitle.trim(),
          convocationDate: convocationDate.trim(),
          establishedYear: Number(establishedYear),
          campusAcres: Number(campusAcres),
          facultiesCount: Number(facultiesCount),
          departmentsCount: Number(departmentsCount),
          facultyMembersCount: Number(facultyMembersCount),
          studentsCount: Number(studentsCount),
        });
        await onRefreshProfile();
      } else if (target.kind === 'banner') {
        if (bannerMode === 'create' || !selectedSlideId) {
          await pustApi.createBannerSlide({
            imageUrl: slideImageUrl.trim(),
            caption: slideCaption.trim(),
            alt: slideAlt.trim() || undefined,
          });
        } else {
          await pustApi.updateBannerSlide(selectedSlideId, {
            imageUrl: slideImageUrl.trim(),
            caption: slideCaption.trim(),
            alt: slideAlt.trim() || undefined,
          });
        }
        await onRefreshProfile();
      } else if (target.kind === 'vc') {
        if (isCreatingFormerVc) {
          await pustApi.createFormerViceChancellor({
            name: vcName.trim(),
            tenure: vcTenure.trim(),
            email: vcEmail.trim(),
            phone: vcPhone.trim(),
            photoUrl: vcPhotoUrl.trim() || undefined,
            message: vcMessage.trim(),
          });
        } else if (isEditingFormerVc && editingVcRecord) {
          await pustApi.updateViceChancellorById(editingVcRecord.id, {
            name: vcName.trim(),
            tenure: vcTenure.trim(),
            email: vcEmail.trim(),
            phone: vcPhone.trim(),
            photoUrl: vcPhotoUrl.trim() || undefined,
            message: vcMessage.trim(),
          });
        } else {
          await pustApi.updateViceChancellor({
            name: vcName.trim(),
            tenure: vcTenure.trim(),
            email: vcEmail.trim(),
            phone: vcPhone.trim(),
            photoUrl: vcPhotoUrl.trim(),
            message: vcMessage.trim(),
            promoteNewVc: vcPromoteNew,
          });
        }
        await onRefreshProfile();
      } else if (target.kind === 'about') {
        await pustApi.upsertAboutSection({
          slug: aboutSlug,
          title: aboutTitle.trim(),
          body: aboutBody.trim(),
        });
        await onRefreshProfile();
      } else if (target.kind === 'notice') {
        if (target.notice) {
          const patchAttachment = noticeAttachUrl.trim()
            ? {
                attachmentName: noticeAttachName.trim() || 'Official Attachment',
                attachmentUrl: noticeAttachUrl.trim(),
                attachmentType: detectAttachmentType(noticeAttachUrl.trim(), noticeAttachType),
              }
            : {
                attachmentName: toNullableClearable(noticeAttachName),
                attachmentUrl: null,
                attachmentType: null,
              };

          await pustApi.updateNotice(target.notice.id, {
            referenceNo: noticeRef.trim(),
            title: noticeTitle.trim(),
            category: noticeCategory,
            departmentCode: noticeDeptCode.trim(),
            boardScope: noticeScope,
            visibility: noticeVisibility,
            targetSession: toNullableClearable(noticeSession),
            targetCourseCode: toNullableClearable(noticeCourseCode),
            summary: noticeSummary.trim(),
            body: noticeBody.trim(),
            pinned: noticePinned,
            ...patchAttachment,
          });
        } else {
          const createAttachment = noticeAttachUrl.trim()
            ? {
                attachmentName: noticeAttachName.trim() || 'Official Attachment',
                attachmentUrl: noticeAttachUrl.trim(),
                attachmentType: detectAttachmentType(noticeAttachUrl.trim(), noticeAttachType),
              }
            : {
                attachmentName: noticeAttachName.trim() || undefined,
                attachmentUrl: undefined,
                attachmentType: undefined,
              };

          await pustApi.createNotice({
            referenceNo: noticeRef.trim(),
            title: noticeTitle.trim(),
            category: noticeCategory,
            departmentCode: noticeDeptCode.trim(),
            boardScope: noticeScope,
            visibility: noticeVisibility,
            targetSession: noticeSession.trim() || undefined,
            targetCourseCode: noticeCourseCode.trim() || undefined,
            summary: noticeSummary.trim(),
            body: noticeBody.trim(),
            pinned: noticePinned,
            ...createAttachment,
          });
        }
        await onRefreshNotices();
      } else if (target.kind === 'gallery') {
        if (target.item) {
          await pustApi.updateGalleryItem(target.item.id, {
            title: galTitle.trim(),
            description: galDescription.trim(),
            category: galCategory,
            mediaType: galMediaType,
            mediaUrl: galMediaUrl.trim(),
            eventDate: galEventDate.trim(),
            visibility: galVisibility,
          });
        } else {
          await pustApi.createGalleryItem({
            title: galTitle.trim(),
            description: galDescription.trim(),
            category: galCategory,
            mediaType: galMediaType,
            mediaUrl: galMediaUrl.trim(),
            eventDate: galEventDate.trim(),
            visibility: galVisibility,
          });
        }
        await onRefreshProfile();
      } else if (target.kind === 'publication') {
        if (target.publication) {
          await pustApi.updatePublication(target.publication.id, {
            title: pubTitle.trim(),
            authors: pubAuthors.trim(),
            departmentCode: pubDeptCode.trim(),
            domain: pubDomain.trim(),
            year: Number(pubYear),
            venue: pubVenue.trim(),
            doi: toNullableClearable(pubDoi),
            url: toNullableClearable(pubUrl),
          });
        } else {
          await pustApi.createPublication({
            title: pubTitle.trim(),
            authors: pubAuthors.trim(),
            departmentCode: pubDeptCode.trim(),
            domain: pubDomain.trim(),
            year: Number(pubYear),
            venue: pubVenue.trim(),
            ...(pubDoi.trim() ? { doi: pubDoi.trim() } : {}),
            ...(pubUrl.trim() ? { url: pubUrl.trim() } : {}),
          });
        }
        await onRefreshPublications();
      } else if (target.kind === 'journals') {
        await pustApi.updateUniversityProfile({
          journals: journalsList.map((j) => ({
            id: j.id,
            title: j.title.trim(),
            issn: j.issn.trim(),
            scope: j.scope.trim(),
            currentIssue: j.currentIssue.trim(),
          })),
        });
        await onRefreshProfile();
      } else if (target.kind === 'department') {
        const degrees = deptDegreesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const researchFocus = deptResearchText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);
        const laboratories = deptLabsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);

        const parsedFacultyCount =
          deptFacultyCount.trim() !== '' && Number.isFinite(Number(deptFacultyCount))
            ? Number(deptFacultyCount)
            : undefined;

        if (target.department) {
          await pustApi.updateDepartment(target.department.id, {
            officialCode: toNullableClearable(deptOfficialCode),
            name: deptName.trim(),
            faculty: deptFaculty,
            established: Number(deptEstablished),
            chairmanName: deptChairman.trim(),
            contactPhone: toNullableClearable(deptContactPhone),
            contactEmail: toNullableClearable(deptContactEmail),
            coverImageUrl: toNullableClearable(deptCoverImageUrl),
            facultyCount: parsedFacultyCount ?? null,
            intakeSeats: Number(deptIntake),
            building: deptBuilding.trim(),
            degrees: degrees.length > 0 ? degrees : target.department.degrees,
            summary: deptSummary.trim(),
            researchFocus: researchFocus.length > 0 ? researchFocus : target.department.researchFocus,
            laboratories: laboratories.length > 0 ? laboratories : target.department.laboratories,
          });
        } else {
          await pustApi.createDepartment({
            code: deptCode.trim().toUpperCase(),
            ...(deptOfficialCode.trim() ? { officialCode: deptOfficialCode.trim() } : {}),
            name: deptName.trim(),
            faculty: deptFaculty,
            established: Number(deptEstablished),
            chairmanName: deptChairman.trim(),
            ...(deptContactPhone.trim() ? { contactPhone: deptContactPhone.trim() } : {}),
            ...(deptContactEmail.trim() ? { contactEmail: deptContactEmail.trim() } : {}),
            ...(deptCoverImageUrl.trim() ? { coverImageUrl: deptCoverImageUrl.trim() } : {}),
            ...(parsedFacultyCount !== undefined ? { facultyCount: parsedFacultyCount } : {}),
            intakeSeats: Number(deptIntake),
            building: deptBuilding.trim(),
            degrees: degrees.length > 0 ? degrees : ['B.Sc. (Hons.)'],
            summary: deptSummary.trim(),
            researchFocus: researchFocus.length > 0 ? researchFocus : ['Applied Research'],
            laboratories: laboratories.length > 0 ? laboratories : ['Departmental Research Laboratory'],
          });
        }
        await onRefreshDepartments();
      } else if (target.kind === 'leadership') {
        await pustApi.updateUniversityProfile({
          leadership: leadershipList.map((o) => ({
            role: o.role.trim(),
            name: o.name.trim(),
            email: o.email.trim(),
            phone: o.phone.trim(),
            office: o.office.trim(),
          })),
        });
        await onRefreshProfile();
      } else if (target.kind === 'unit') {
        await pustApi.updateUniversityProfile({
          units: unitsList.map((u) => ({
            code: u.code.trim(),
            name: u.name.trim(),
            category: u.category,
            description: u.description.trim(),
          })),
        });
        await onRefreshProfile();
      }

      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save changes.');
    } finally {
      setSaving(false);
    }
  }

  const canDelete =
    (target.kind === 'banner' && bannerMode === 'edit' && bannerSlides.length > 1) ||
    (target.kind === 'notice' && Boolean(target.notice)) ||
    (target.kind === 'gallery' && Boolean(target.item)) ||
    (target.kind === 'publication' && Boolean(target.publication)) ||
    (target.kind === 'department' && Boolean(target.department)) ||
    (target.kind === 'vc' && isEditingFormerVc);

  const isModularTarget =
    target.kind === 'department-person' ||
    target.kind === 'admin-office' ||
    target.kind === 'institutional-links' ||
    target.kind === 'seminars' ||
    target.kind === 'verify-page' ||
    target.kind === 'footer-config' ||
    target.kind === 'campus-building' ||
    target.kind === 'governance' ||
    target.kind === 'apa-benchmarks' ||
    target.kind === 'milestones' ||
    target.kind === 'degree-programs' ||
    target.kind === 'faculty-deans' ||
    target.kind === 'academic-calendar' ||
    target.kind === 'scholarships' ||
    target.kind === 'download-forms' ||
    target.kind === 'research-infra' ||
    target.kind === 'admissions-info' ||
    target.kind === 'facility';

  const modalTitle =
    target.kind === 'hero-profile'
      ? 'Edit Homepage Hero, Navbar Tagline & Stats'
      : target.kind === 'banner'
      ? bannerMode === 'create'
        ? 'Add Homepage Banner Slide'
        : 'Edit Homepage Banner Carousel'
      : target.kind === 'vc'
      ? isCreatingFormerVc
        ? 'Add Former Vice-Chancellor to Archive'
        : isEditingFormerVc
        ? `Edit Former Vice-Chancellor · ${editingVcRecord?.name || ''}`
        : 'Edit Honorable Vice-Chancellor Profile & Address'
      : target.kind === 'about'
      ? 'Edit About PUST Content'
      : target.kind === 'notice'
      ? target.notice
        ? `Edit Circular · ${target.notice.referenceNo}`
        : 'Publish New Official Circular'
      : target.kind === 'gallery'
      ? target.item
        ? 'Edit News, Event or Gallery Entry'
        : 'Add News, Event or Gallery Entry'
      : target.kind === 'publication'
      ? target.publication
        ? 'Edit Faculty Publication'
        : 'Add Faculty Publication'
      : target.kind === 'journals'
      ? 'Manage Official PUST Journals'
      : target.kind === 'department'
      ? target.department
        ? `Edit Department · ${target.department.code}`
        : 'Create New Academic Department'
      : target.kind === 'department-person'
      ? target.person
        ? `Edit Profile · ${target.person.name}`
        : `Add Member · ${target.department.code}`
      : target.kind === 'leadership'
      ? 'Edit Executive Administration Directory'
      : target.kind === 'unit'
      ? 'Edit Statutory & Administrative Units'
      : target.kind === 'admin-office'
      ? 'Edit 33 Administration Offices & Personnel'
      : target.kind === 'institutional-links'
      ? 'Edit Institutional Sections & Quick Links'
      : target.kind === 'seminars'
      ? 'Manage Upcoming Seminars & Milestones'
      : target.kind === 'campus-building'
      ? 'Edit Interactive Campus Map & Building Directory'
      : target.kind === 'governance'
      ? 'Edit Statutory Governance & Ordinances'
      : target.kind === 'apa-benchmarks'
      ? 'Edit Administration Showcase & APA Benchmarks'
      : target.kind === 'milestones'
      ? 'Edit Campus Photo & Institutional Milestones'
      : target.kind === 'degree-programs'
      ? 'Edit Academic Degree Programs'
      : target.kind === 'faculty-deans'
      ? 'Edit Faculty Deans Directory'
      : target.kind === 'academic-calendar'
      ? 'Edit Academic Calendar'
      : target.kind === 'scholarships'
      ? 'Manage Scholarships & Fellowships'
      : target.kind === 'download-forms'
      ? 'Manage Printable & Digital Dashboard Forms'
      : target.kind === 'research-infra'
      ? 'Edit Research Infrastructure Showcase'
      : target.kind === 'admissions-info'
      ? 'Edit Admissions 2026–2027 & GST Tracks'
      : target.kind === 'facility'
      ? 'Edit Campus Facilities & Services'
      : target.kind === 'verify-page'
      ? 'Edit Public Document Verification Page'
      : 'Edit Global Footer, Contacts & Links';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-[2px] p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-edit-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-t-3xl sm:rounded-2xl modal-surface-gradient border border-[var(--app-border)] shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-6 pt-2.5 pb-4 sm:py-4 border-b grad-surface-amber shrink-0">
          <div className="sm:hidden flex justify-center pb-2">
            <span aria-hidden="true" className="w-10 h-1 rounded-full bg-[var(--app-border-strong)]" />
          </div>
          <div className="flex items-start justify-between gap-3 sm:gap-4">
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--app-warning-text)] font-semibold">
                Admin Edit Mode · Live CMS Editor
              </p>
              <h2
                id="admin-edit-modal-title"
                className="font-serif text-lg sm:text-2xl font-medium text-[var(--app-text)] mt-0.5"
              >
                {modalTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close editor"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[var(--app-warning-text)] hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {isModularTarget ? (
          <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-6 space-y-5">
            {error && (
              <div className="p-3.5 rounded-xl border grad-surface-rose text-sm text-[var(--app-danger-text)]">
                {error}
              </div>
            )}
            {(target.kind === 'institutional-links' ||
              target.kind === 'seminars' ||
              target.kind === 'verify-page' ||
              target.kind === 'footer-config') && (
              <HomeAndFooterEditors
                key={`${target.kind}`}
                target={target}
                profile={profile}
                saving={saving}
                setSaving={setSaving}
                setError={setError}
                onSaveProfile={handleSaveProfilePatch}
                onClose={onClose}
              />
            )}
            {(target.kind === 'campus-building' ||
              target.kind === 'governance' ||
              target.kind === 'apa-benchmarks') && (
              <CampusAndGovernanceEditors
                key={`${target.kind}-${target.kind === 'campus-building' ? target.buildingId || '' : target.kind === 'governance' ? target.tab : ''}`}
                target={target}
                profile={profile}
                saving={saving}
                setSaving={setSaving}
                setError={setError}
                onSaveProfile={handleSaveProfilePatch}
                onClose={onClose}
              />
            )}
            {(target.kind === 'milestones' ||
              target.kind === 'degree-programs' ||
              target.kind === 'faculty-deans' ||
              target.kind === 'academic-calendar' ||
              target.kind === 'scholarships' ||
              target.kind === 'download-forms' ||
              target.kind === 'research-infra' ||
              target.kind === 'admissions-info' ||
              target.kind === 'facility') && (
              <AcademicAndFacilitiesEditors
                key={`${target.kind}-${target.kind === 'facility' ? target.route || '' : ''}`}
                target={target}
                profile={profile}
                saving={saving}
                setSaving={setSaving}
                setError={setError}
                onSaveProfile={handleSaveProfilePatch}
                onClose={onClose}
              />
            )}
            {target.kind === 'department-person' && (
              <DepartmentPersonEditor
                key={`${target.department.id}-${target.group}-${target.person?.id || 'new'}`}
                department={target.department}
                group={target.group}
                person={target.person}
                saving={saving}
                setSaving={setSaving}
                setError={setError}
                onRefreshDepartments={onRefreshDepartments}
                onClose={onClose}
              />
            )}
            {target.kind === 'admin-office' && (
              <AdminOfficeEditor
                key={`admin-office-${target.officeSlug || 'all'}`}
                target={target}
                profile={profile}
                saving={saving}
                setSaving={setSaving}
                setError={setError}
                onSaveProfile={handleSaveProfilePatch}
                onClose={onClose}
              />
            )}
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-6 space-y-5">
          {error && (
            <div className="p-3.5 rounded-xl border grad-surface-rose text-sm text-[var(--app-danger-text)]">
              {error}
            </div>
          )}

          {/* 1. HERO & PROFILE STATS */}
          {target.kind === 'hero-profile' && (
            <div className="space-y-4">
              <div>
                <label className={LABEL_CLASS}>Top Navbar Tagline</label>
                <input
                  type="text"
                  required
                  value={navbarTagline}
                  onChange={(e) => setNavbarTagline(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Hero Eyebrow / Location Line</label>
                <input
                  type="text"
                  value={heroEyebrow}
                  onChange={(e) => setHeroEyebrow(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Main Hero Headline</label>
                <input
                  type="text"
                  required
                  value={heroTitle}
                  onChange={(e) => setHeroTitle(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Hero Lead Paragraph</label>
                <textarea
                  rows={3}
                  required
                  value={heroSubtitle}
                  onChange={(e) => setHeroSubtitle(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[var(--app-border)]">
                <div>
                  <label className={LABEL_CLASS}>Established</label>
                  <input
                    type="number"
                    required
                    value={establishedYear}
                    onChange={(e) => setEstablishedYear(Number(e.target.value))}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Faculties</label>
                  <input
                    type="number"
                    required
                    value={facultiesCount}
                    onChange={(e) => setFacultiesCount(Number(e.target.value))}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Departments</label>
                  <input
                    type="number"
                    required
                    value={departmentsCount}
                    onChange={(e) => setDepartmentsCount(Number(e.target.value))}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Campus Acres</label>
                  <input
                    type="number"
                    required
                    value={campusAcres}
                    onChange={(e) => setCampusAcres(Number(e.target.value))}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Faculty Members</label>
                  <input
                    type="number"
                    required
                    value={facultyMembersCount}
                    onChange={(e) => setFacultyMembersCount(Number(e.target.value))}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Students Count</label>
                  <input
                    type="number"
                    required
                    value={studentsCount}
                    onChange={(e) => setStudentsCount(Number(e.target.value))}
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="col-span-2">
                  <label className={LABEL_CLASS}>First Convocation Date</label>
                  <input
                    type="text"
                    required
                    value={convocationDate}
                    onChange={(e) => setConvocationDate(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </div>
          )}

          {/* 2. BANNER CAROUSEL */}
          {target.kind === 'banner' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--app-border)]">
                <div className="flex flex-wrap gap-1.5">
                  {bannerSlides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => switchBannerSlide(s.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono cursor-pointer border ${
                        bannerMode === 'edit' && selectedSlideId === s.id
                          ? 'btn-primary-sheen text-white border-transparent'
                          : 'card-surface-gradient-alt text-[var(--app-text-secondary)] border-[var(--app-border)] hover:border-[var(--app-accent-border)]'
                      }`}
                    >
                      Slide {idx + 1}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setBannerMode('create');
                      setSlideImageUrl('');
                      setSlideCaption('');
                      setSlideAlt('');
                    }}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
                      bannerMode === 'create'
                        ? 'btn-primary-sheen text-white border-transparent'
                        : 'grad-surface-emerald text-[var(--app-accent-text)] hover:brightness-95 dark:hover:brightness-110'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Slide
                  </button>
                </div>

                {bannerMode === 'edit' && bannerSlides.length > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleMoveBanner(-1)}
                      title="Move slide earlier"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border border-[var(--app-border-strong)] portal-surface-gradient text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                      Earlier
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleMoveBanner(1)}
                      title="Move slide later"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border border-[var(--app-border-strong)] portal-surface-gradient text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                      Later
                    </button>
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[var(--app-text-muted)]">
                    Banner Image URL
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium portal-surface-gradient border border-[var(--app-border-strong)] hover:border-[var(--app-accent-border)] text-[var(--app-text-secondary)] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploading ? 'Uploading...' : 'Upload Image'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploading}
                      onChange={(e) =>
                        handleImageUpload(e, 'banner', (url) => setSlideImageUrl(url))
                      }
                    />
                  </label>
                </div>
                <input
                  type="text"
                  required
                  value={slideImageUrl}
                  onChange={(e) => setSlideImageUrl(e.target.value)}
                  placeholder="https://... image URL"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Slide Caption</label>
                <input
                  type="text"
                  required
                  value={slideCaption}
                  onChange={(e) => setSlideCaption(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Accessible Alt Description</label>
                <input
                  type="text"
                  value={slideAlt}
                  onChange={(e) => setSlideAlt(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          )}

          {/* 3. VICE-CHANCELLOR */}
          {target.kind === 'vc' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Vice-Chancellor Name</label>
                  <input
                    type="text"
                    required
                    value={vcName}
                    onChange={(e) => setVcName(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Tenure</label>
                  <input
                    type="text"
                    required
                    value={vcTenure}
                    onChange={(e) => setVcTenure(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Official Email</label>
                  <input
                    type="email"
                    required
                    value={vcEmail}
                    onChange={(e) => setVcEmail(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Direct Telephone</label>
                  <input
                    type="text"
                    required
                    value={vcPhone}
                    onChange={(e) => setVcPhone(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[var(--app-text-muted)]">
                    Portrait Photo URL (Optional)
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium portal-surface-gradient border border-[var(--app-border-strong)] hover:border-[var(--app-accent-border)] text-[var(--app-text-secondary)] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploading ? 'Uploading...' : 'Upload Portrait'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploading}
                      onChange={(e) =>
                        handleImageUpload(e, 'gallery', (url) => setVcPhotoUrl(url))
                      }
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={vcPhotoUrl}
                  onChange={(e) => setVcPhotoUrl(e.target.value)}
                  placeholder="Leave blank to use default official portrait"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>
                  {isCreatingFormerVc || isEditingFormerVc
                    ? 'Tenure Summary / Historical Note'
                    : 'Welcome Address / Message'}
                </label>
                <textarea
                  rows={isCreatingFormerVc || isEditingFormerVc ? 4 : 8}
                  required
                  value={vcMessage}
                  onChange={(e) => setVcMessage(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              {!isCreatingFormerVc && !isEditingFormerVc && (
                <label className="flex items-center gap-2.5 text-xs text-[var(--app-warning-text)] grad-surface-amber border rounded-lg p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vcPromoteNew}
                    onChange={(e) => setVcPromoteNew(e.target.checked)}
                    className="rounded border-[var(--app-border-strong)] accent-[var(--app-accent)]"
                  />
                  <span>
                    Appoint as a <strong>new Vice-Chancellor</strong> and archive the current VC into
                    the Former Vice-Chancellors list.
                  </span>
                </label>
              )}
            </div>
          )}

          {/* 4. ABOUT PUST */}
          {target.kind === 'about' && (
            <div className="space-y-4">
              <div>
                <label className={LABEL_CLASS}>About Section</label>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { slug: 'our-university', label: 'Our University' },
                      { slug: 'mission-vision', label: 'Mission & Vision' },
                      { slug: 'history', label: 'History' },
                      { slug: 'plans', label: 'Future Plans' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.slug}
                      type="button"
                      onClick={() => switchAboutSlug(item.slug)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer border ${
                        aboutSlug === item.slug
                          ? 'btn-primary-sheen text-white border-transparent'
                          : 'card-surface-gradient-alt text-[var(--app-text-secondary)] border-[var(--app-border)] hover:border-[var(--app-accent-border)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className={LABEL_CLASS}>Section Heading</label>
                <input
                  type="text"
                  required
                  value={aboutTitle}
                  onChange={(e) => setAboutTitle(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Section Narrative Body</label>
                <textarea
                  rows={9}
                  required
                  value={aboutBody}
                  onChange={(e) => setAboutBody(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          )}

          {/* 5. NOTICE CIRCULAR */}
          {target.kind === 'notice' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Memo Reference No.</label>
                  <input
                    type="text"
                    required
                    value={noticeRef}
                    onChange={(e) => setNoticeRef(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Category</label>
                  <select
                    value={noticeCategory}
                    onChange={(e) => setNoticeCategory(e.target.value as NoticeCategory)}
                    className={INPUT_CLASS}
                  >
                    {NOTICE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Unit / Dept Code</label>
                  <input
                    type="text"
                    required
                    value={noticeDeptCode}
                    onChange={(e) => setNoticeDeptCode(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label className={LABEL_CLASS}>Circular Title</label>
                <input
                  type="text"
                  required
                  value={noticeTitle}
                  onChange={(e) => setNoticeTitle(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Board Scope</label>
                  <select
                    value={noticeScope}
                    onChange={(e) => setNoticeScope(e.target.value as NoticeBoardScope)}
                    className={INPUT_CLASS}
                  >
                    <option value="central">Central Notice Board</option>
                    <option value="department">Department Board</option>
                    <option value="course">Course / Session</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Visibility</label>
                  <select
                    value={noticeVisibility}
                    onChange={(e) => setNoticeVisibility(e.target.value as NoticeVisibility)}
                    className={INPUT_CLASS}
                  >
                    <option value="public">Public (Everyone)</option>
                    <option value="registered">Registered Members Only</option>
                  </select>
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 text-xs font-medium text-[var(--app-text-secondary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={noticePinned}
                      onChange={(e) => setNoticePinned(e.target.checked)}
                      className="rounded border-[var(--app-border-strong)] accent-[var(--app-accent)]"
                    />
                    Pin to top of Notice Board
                  </label>
                </div>
              </div>

              {noticeScope !== 'central' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={LABEL_CLASS}>Target Session (Optional)</label>
                    <input
                      type="text"
                      value={noticeSession}
                      onChange={(e) => setNoticeSession(e.target.value)}
                      placeholder="e.g. 2022-23 or ALL"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Target Course Code (Optional)</label>
                    <input
                      type="text"
                      value={noticeCourseCode}
                      onChange={(e) => setNoticeCourseCode(e.target.value)}
                      placeholder="e.g. CSE-3101"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              )}

              <div>
                <label className={LABEL_CLASS}>Executive Summary</label>
                <textarea
                  rows={2}
                  required
                  value={noticeSummary}
                  onChange={(e) => setNoticeSummary(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Full Circular Body</label>
                <textarea
                  rows={5}
                  required
                  value={noticeBody}
                  onChange={(e) => setNoticeBody(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--app-border)]">
                <div>
                  <label className={LABEL_CLASS}>Attachment Label (Optional)</label>
                  <input
                    type="text"
                    value={noticeAttachName}
                    onChange={(e) => setNoticeAttachName(e.target.value)}
                    placeholder="e.g. Exam_Routine_Fall_2026.pdf"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-[var(--app-text-muted)]">
                      Attachment URL (PDF / Image)
                    </label>
                    <label className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium portal-surface-gradient border border-[var(--app-border-strong)] hover:border-[var(--app-accent-border)] text-[var(--app-text-secondary)] cursor-pointer">
                      <Upload className="w-3 h-3" />
                      {uploading ? 'Uploading...' : 'Upload'}
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        className="hidden"
                        disabled={uploading}
                        onChange={(e) =>
                          handleImageUpload(e, 'notice', (url, name, kind) => {
                            setNoticeAttachUrl(url);
                            if (!noticeAttachName) setNoticeAttachName(name);
                            setNoticeAttachType(kind);
                          })
                        }
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={noticeAttachUrl}
                    onChange={(e) => setNoticeAttachUrl(e.target.value)}
                    placeholder="https://... or /assets/..."
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </div>
          )}

          {/* 6. GALLERY / NEWS & EVENTS */}
          {target.kind === 'gallery' && (
            <div className="space-y-4">
              <div>
                <label className={LABEL_CLASS}>Headline / Event Title</label>
                <input
                  type="text"
                  required
                  value={galTitle}
                  onChange={(e) => setGalTitle(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className={LABEL_CLASS}>Category</label>
                  <select
                    value={galCategory}
                    onChange={(e) =>
                      setGalCategory(e.target.value as GalleryItemRecord['category'])
                    }
                    className={INPUT_CLASS}
                  >
                    {GALLERY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Media Type</label>
                  <select
                    value={galMediaType}
                    onChange={(e) =>
                      setGalMediaType(e.target.value as GalleryItemRecord['mediaType'])
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="photo">Photo</option>
                    <option value="video">Video / YouTube</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Event Date</label>
                  <input
                    type="date"
                    required
                    value={galEventDate}
                    onChange={(e) => setGalEventDate(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Visibility</label>
                  <select
                    value={galVisibility}
                    onChange={(e) => setGalVisibility(e.target.value as 'public' | 'registered')}
                    className={INPUT_CLASS}
                  >
                    <option value="public">Public</option>
                    <option value="registered">Members Only</option>
                  </select>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[var(--app-text-muted)]">
                    Media URL (Image, MP4, or YouTube Link)
                  </label>
                  {galMediaType === 'photo' && (
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium portal-surface-gradient border border-[var(--app-border-strong)] hover:border-[var(--app-accent-border)] text-[var(--app-text-secondary)] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {uploading ? 'Uploading...' : 'Upload Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploading}
                        onChange={(e) =>
                          handleImageUpload(e, 'gallery', (url) => setGalMediaUrl(url))
                        }
                      />
                    </label>
                  )}
                </div>
                <input
                  type="text"
                  required
                  value={galMediaUrl}
                  onChange={(e) => setGalMediaUrl(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Description</label>
                <textarea
                  rows={3}
                  required
                  value={galDescription}
                  onChange={(e) => setGalDescription(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          )}

          {/* 7. PUBLICATION */}
          {target.kind === 'publication' && (
            <div className="space-y-4">
              <div>
                <label className={LABEL_CLASS}>Paper / Article Title</label>
                <input
                  type="text"
                  required
                  value={pubTitle}
                  onChange={(e) => setPubTitle(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Authors</label>
                <input
                  type="text"
                  required
                  value={pubAuthors}
                  onChange={(e) => setPubAuthors(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Department Code</label>
                  <select
                    value={pubDeptCode}
                    onChange={(e) => setPubDeptCode(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.code}>
                        {d.code} — {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Research Domain</label>
                  <input
                    type="text"
                    required
                    value={pubDomain}
                    onChange={(e) => setPubDomain(e.target.value)}
                    placeholder="e.g. Deep Learning & Medical AI"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Publication Year</label>
                  <input
                    type="number"
                    required
                    value={pubYear}
                    onChange={(e) => setPubYear(Number(e.target.value))}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
              <div>
                <label className={LABEL_CLASS}>Journal / Conference Venue</label>
                <input
                  type="text"
                  required
                  value={pubVenue}
                  onChange={(e) => setPubVenue(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLASS}>DOI Identifier (Optional)</label>
                  <input
                    type="text"
                    value={pubDoi}
                    onChange={(e) => setPubDoi(e.target.value)}
                    placeholder="e.g. 10.1109/ACCESS.2025.0001"
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>External Paper / DOI URL (Optional)</label>
                  <input
                    type="text"
                    value={pubUrl}
                    onChange={(e) => setPubUrl(e.target.value)}
                    placeholder="https://doi.org/..."
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>
              </div>
            </div>
          )}

          {/* 8. OFFICIAL PUST JOURNALS */}
          {target.kind === 'journals' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-[var(--app-text-muted)]">
                  Manage official peer-reviewed university periodicals displayed across Research &amp;
                  Homepage sections.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setJournalsList((prev) => [
                      ...prev,
                      {
                        id: `jrn-${Date.now()}`,
                        title: 'New PUST Journal',
                        issn: 'ISSN 2999-0000',
                        scope: 'Multidisciplinary science and engineering research.',
                        currentIssue: 'Vol. 1, Issue 1 (2026)',
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold grad-surface-emerald text-[var(--app-accent-text)] border hover:brightness-95 dark:hover:brightness-110 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Journal
                </button>
              </div>
              <div className="space-y-4">
                {journalsList.map((j, idx) => (
                  <div
                    key={j.id}
                    className="p-4 rounded-xl border border-[var(--app-border)] card-surface-gradient-alt space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[var(--app-warning-text)]">
                        Periodical #{idx + 1}
                      </span>
                      {journalsList.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setJournalsList((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="inline-flex items-center gap-1 text-xs text-[var(--app-danger-text)] hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className={LABEL_CLASS}>Journal Title</label>
                        <input
                          type="text"
                          required
                          value={j.title}
                          onChange={(e) =>
                            setJournalsList((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, title: e.target.value } : item
                              )
                            )
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>ISSN</label>
                        <input
                          type="text"
                          required
                          value={j.issn}
                          onChange={(e) =>
                            setJournalsList((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, issn: e.target.value } : item
                              )
                            )
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Scope</label>
                      <input
                        type="text"
                        required
                        value={j.scope}
                        onChange={(e) =>
                          setJournalsList((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, scope: e.target.value } : item
                            )
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Current Issue</label>
                      <input
                        type="text"
                        required
                        value={j.currentIssue}
                        onChange={(e) =>
                          setJournalsList((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, currentIssue: e.target.value } : item
                            )
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 9. DEPARTMENT */}
          {target.kind === 'department' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Department Code</label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(target.department)}
                    value={deptCode}
                    onChange={(e) => setDeptCode(e.target.value.toUpperCase())}
                    placeholder="e.g. CSE"
                    className={`${INPUT_CLASS} font-mono uppercase disabled:opacity-60`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Department Name</label>
                  <input
                    type="text"
                    required
                    value={deptName}
                    onChange={(e) => setDeptName(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Faculty</label>
                  <select
                    value={deptFaculty}
                    onChange={(e) => setDeptFaculty(e.target.value as FacultyName)}
                    className={INPUT_CLASS}
                  >
                    {FACULTIES.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Chairman Name</label>
                  <input
                    type="text"
                    required
                    value={deptChairman}
                    onChange={(e) => setDeptChairman(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Academic Building</label>
                  <input
                    type="text"
                    required
                    value={deptBuilding}
                    onChange={(e) => setDeptBuilding(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Established Year</label>
                  <input
                    type="number"
                    required
                    value={deptEstablished}
                    onChange={(e) => setDeptEstablished(Number(e.target.value))}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Official Dept Code</label>
                  <input
                    type="text"
                    value={deptOfficialCode}
                    onChange={(e) => setDeptOfficialCode(e.target.value)}
                    placeholder="e.g. 07"
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Total Teachers</label>
                  <input
                    type="number"
                    min={0}
                    value={deptFacultyCount}
                    onChange={(e) => setDeptFacultyCount(e.target.value)}
                    placeholder="e.g. 14"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Department Office Phone</label>
                  <input
                    type="text"
                    value={deptContactPhone}
                    onChange={(e) => setDeptContactPhone(e.target.value)}
                    placeholder="+8802588844898"
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Department Office Email</label>
                  <input
                    type="email"
                    value={deptContactEmail}
                    onChange={(e) => setDeptContactEmail(e.target.value)}
                    placeholder="chairman.phy@pust.ac.bd"
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Annual Intake Seats</label>
                  <input
                    type="number"
                    required
                    value={deptIntake}
                    onChange={(e) => setDeptIntake(Number(e.target.value))}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
              <div>
                <label className={LABEL_CLASS}>Degrees Offered (comma-separated)</label>
                <input
                  type="text"
                  required
                  value={deptDegreesText}
                  onChange={(e) => setDeptDegreesText(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <CmsImageField
                label="Department Card Photo (optional override)"
                value={deptCoverImageUrl}
                onChange={setDeptCoverImageUrl}
                onError={setError}
                placeholder="Leave blank to use tailored department photo, or paste/upload URL"
              />
              <div>
                <label className={LABEL_CLASS}>Department Summary</label>
                <textarea
                  rows={3}
                  required
                  value={deptSummary}
                  onChange={(e) => setDeptSummary(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Research Priorities (one per line)</label>
                  <textarea
                    rows={4}
                    required
                    value={deptResearchText}
                    onChange={(e) => setDeptResearchText(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Academic Laboratories (one per line)</label>
                  <textarea
                    rows={4}
                    required
                    value={deptLabsText}
                    onChange={(e) => setDeptLabsText(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </div>
          )}

          {/* 10. LEADERSHIP OFFICER */}
          {target.kind === 'leadership' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--app-border)]">
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {leadershipList.map((officer, idx) => (
                    <button
                      key={`${officer.role}-${idx}`}
                      type="button"
                      onClick={() => setSelectedOfficerIdx(idx)}
                      className={`px-2.5 py-1 rounded-lg text-xs cursor-pointer border ${
                        selectedOfficerIdx === idx
                          ? 'btn-primary-sheen text-white border-transparent'
                          : 'card-surface-gradient-alt text-[var(--app-text-secondary)] border-[var(--app-border)] hover:border-[var(--app-accent-border)]'
                      }`}
                    >
                      {officer.role}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = leadershipList.length;
                    setLeadershipList((prev) => [
                      ...prev,
                      {
                        role: 'New Executive Role',
                        name: 'Officer Name',
                        email: 'office@pust.ac.bd',
                        phone: '+8802588800000',
                        office: 'Administrative Building',
                      },
                    ]);
                    setSelectedOfficerIdx(nextIdx);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold grad-surface-emerald text-[var(--app-accent-text)] border hover:brightness-95 dark:hover:brightness-110 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Officer
                </button>
              </div>

              {leadershipList[selectedOfficerIdx] && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={LABEL_CLASS}>Designation / Role</label>
                      <input
                        type="text"
                        required
                        value={leadershipList[selectedOfficerIdx].role}
                        onChange={(e) =>
                          setLeadershipList((prev) =>
                            prev.map((o, i) =>
                              i === selectedOfficerIdx ? { ...o, role: e.target.value } : o
                            )
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Officer Name</label>
                      <input
                        type="text"
                        required
                        value={leadershipList[selectedOfficerIdx].name}
                        onChange={(e) =>
                          setLeadershipList((prev) =>
                            prev.map((o, i) =>
                              i === selectedOfficerIdx ? { ...o, name: e.target.value } : o
                            )
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Email</label>
                      <input
                        type="email"
                        required
                        value={leadershipList[selectedOfficerIdx].email}
                        onChange={(e) =>
                          setLeadershipList((prev) =>
                            prev.map((o, i) =>
                              i === selectedOfficerIdx ? { ...o, email: e.target.value } : o
                            )
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Telephone</label>
                      <input
                        type="text"
                        required
                        value={leadershipList[selectedOfficerIdx].phone}
                        onChange={(e) =>
                          setLeadershipList((prev) =>
                            prev.map((o, i) =>
                              i === selectedOfficerIdx ? { ...o, phone: e.target.value } : o
                            )
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Office / Directorate</label>
                    <input
                      type="text"
                      required
                      value={leadershipList[selectedOfficerIdx].office}
                      onChange={(e) =>
                        setLeadershipList((prev) =>
                          prev.map((o, i) =>
                            i === selectedOfficerIdx ? { ...o, office: e.target.value } : o
                          )
                        )
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  {leadershipList.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setLeadershipList((prev) => prev.filter((_, i) => i !== selectedOfficerIdx));
                        setSelectedOfficerIdx(0);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--app-danger-text)] hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove This Officer Entry
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 11. STATUTORY & ADMINISTRATIVE UNIT */}
          {target.kind === 'unit' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--app-border)]">
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {unitsList.map((u, idx) => (
                    <button
                      key={`${u.code}-${idx}`}
                      type="button"
                      onClick={() => setSelectedUnitIdx(idx)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono cursor-pointer border ${
                        selectedUnitIdx === idx
                          ? 'btn-primary-sheen text-white border-transparent'
                          : 'card-surface-gradient-alt text-[var(--app-text-secondary)] border-[var(--app-border)] hover:border-[var(--app-accent-border)]'
                      }`}
                    >
                      {u.code}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = unitsList.length;
                    setUnitsList((prev) => [
                      ...prev,
                      {
                        code: `UNIT${nextIdx + 1}`,
                        name: 'New Administrative Unit',
                        category: 'Administrative Office',
                        description: 'Institutional responsibilities and governance scope.',
                      },
                    ]);
                    setSelectedUnitIdx(nextIdx);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold grad-surface-emerald text-[var(--app-accent-text)] border hover:brightness-95 dark:hover:brightness-110 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Unit
                </button>
              </div>

              {unitsList[selectedUnitIdx] && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className={LABEL_CLASS}>Unit Code</label>
                      <input
                        type="text"
                        required
                        value={unitsList[selectedUnitIdx].code}
                        onChange={(e) =>
                          setUnitsList((prev) =>
                            prev.map((u, i) =>
                              i === selectedUnitIdx ? { ...u, code: e.target.value } : u
                            )
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={LABEL_CLASS}>Category</label>
                      <select
                        value={unitsList[selectedUnitIdx].category}
                        onChange={(e) =>
                          setUnitsList((prev) =>
                            prev.map((u, i) =>
                              i === selectedUnitIdx
                                ? {
                                    ...u,
                                    category: e.target.value as AdministrativeUnit['category'],
                                  }
                                : u
                            )
                          )
                        }
                        className={INPUT_CLASS}
                      >
                        {UNIT_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Unit Name</label>
                    <input
                      type="text"
                      required
                      value={unitsList[selectedUnitIdx].name}
                      onChange={(e) =>
                        setUnitsList((prev) =>
                          prev.map((u, i) =>
                            i === selectedUnitIdx ? { ...u, name: e.target.value } : u
                          )
                        )
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Description</label>
                    <textarea
                      rows={3}
                      required
                      value={unitsList[selectedUnitIdx].description}
                      onChange={(e) =>
                        setUnitsList((prev) =>
                          prev.map((u, i) =>
                            i === selectedUnitIdx ? { ...u, description: e.target.value } : u
                          )
                        )
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  {unitsList.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setUnitsList((prev) => prev.filter((_, i) => i !== selectedUnitIdx));
                        setSelectedUnitIdx(0);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--app-danger-text)] hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove This Unit
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Footer Action Bar */}
          <div className="pt-4 border-t border-[var(--app-border)] flex flex-wrap items-center justify-between gap-3">
            <div>
              {canDelete && !confirmDelete && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border grad-surface-rose text-[var(--app-danger-text)] hover:brightness-95 dark:hover:brightness-110 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              )}
              {canDelete && confirmDelete && (
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleDeleteEntity}
                    className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-rose-700 text-white hover:bg-rose-800 cursor-pointer"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setConfirmDelete(false)}
                    className="px-2.5 py-2 rounded-lg text-xs text-[var(--app-text-secondary)] card-surface-gradient-alt border border-[var(--app-border-strong)] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium border border-[var(--app-border-strong)] card-surface-gradient-alt text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-sm font-semibold btn-primary-sheen text-white disabled:opacity-60 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
