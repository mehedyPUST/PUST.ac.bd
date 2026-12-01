'use client';

import { useEffect, useState, useSyncExternalStore, type FormEvent } from 'react';
import { ArrowLeft, Bell, Eye, EyeOff, GraduationCap, Home, KeyRound, Lock, ShieldCheck, UserCheck, UserPlus } from 'lucide-react';
import { pustApi } from '../../lib/api';
import type {
  AuthUser,
  BootstrapStatus,
  DepartmentRecord,
  UserRole,
} from '../../types/pust';
import { PustCrest } from '../PustCrest';
import { usePust } from '../PustContext';
import {
  OFFICE_SIGNUP_CATEGORIES,
  UNIVERSITY_OFFICE_OPTIONS,
} from './portalMeta';
import { PORTAL_ROLE } from './portalTheme';

interface PortalAuthGatewayProps {
  departments: DepartmentRecord[];
  bootstrapStatus: BootstrapStatus;
  initialAuthError?: string | null;
  requestedTab?: string | null;
  onAuthenticated: (user: AuthUser) => Promise<void> | void;
  onNavigateVerify: () => void;
  onBackToSite: () => void;
}

type AuthMode = 'login' | 'register-student' | 'register-officer' | 'admin-bootstrap';

const DASHBOARD_EYEBROW = 'Digital Campus Dashboard';
const UNIVERSITY_HEADING = 'Pabna University of Science & Technology';

const HALL_OPTIONS = [
  'July 06 Hall',
  'Male Hall-1',
  'Male Hall-2',
  'Female Hall-1',
  'Female Hall-2',
  'Administrative Building',
  'Academic Block',
];

const subscribeNoop = () => () => {};
const getHydratedSnapshot = () => true;
const getServerHydratedSnapshot = () => false;

export function PortalAuthGateway({
  departments,
  bootstrapStatus,
  initialAuthError = null,
  requestedTab = null,
  onAuthenticated,
  onNavigateVerify,
  onBackToSite,
}: PortalAuthGatewayProps) {
  const { navigateTo } = usePust();
  const hasMounted = useSyncExternalStore(
    subscribeNoop,
    getHydratedSnapshot,
    getServerHydratedSnapshot
  );
  const [mode, setMode] = useState<AuthMode>('login');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialAuthError) {
      setError(initialAuthError);
    }
  }, [initialAuthError]);

  // Sign In
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Student Registration (Token)
  const [signupToken, setSignupToken] = useState('');
  const [stuName, setStuName] = useState('');
  const [stuEmail, setStuEmail] = useState('');
  const [stuPassword, setStuPassword] = useState('');
  const [showStuPassword, setShowStuPassword] = useState(false);
  const [stuDocs, setStuDocs] = useState('SSC & HSC Marksheets, GST Admit Card');

  // Officer / Teacher Registration
  const [offName, setOffName] = useState('');
  const [offEmail, setOffEmail] = useState('');
  const [offPassword, setOffPassword] = useState('');
  const [showOffPassword, setShowOffPassword] = useState(false);
  const [offSelection, setOffSelection] = useState<string>('role:teacher');
  const [offRole, setOffRole] = useState<Exclude<UserRole, 'admin' | 'student'>>('teacher');
  const [offDept, setOffDept] = useState(departments[0]?.code || 'CSE');
  const [offOfficeCode, setOffOfficeCode] = useState('');
  const [offOfficeName, setOffOfficeName] = useState('');
  const [offId, setOffId] = useState('');
  const [offHall, setOffHall] = useState('Academic Block');

  // Admin Claim / Passcode Login
  const [admName, setAdmName] = useState('');
  const [admEmail, setAdmEmail] = useState('');
  const [admSecret, setAdmSecret] = useState('');
  const [showAdmSecret, setShowAdmSecret] = useState(false);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      const res = await pustApi.login(email.trim(), password);
      await onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStudentSignup(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      const docs = stuDocs
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await pustApi.registerStudent({
        signupToken: signupToken.trim(),
        name: stuName.trim(),
        email: stuEmail.trim(),
        password: stuPassword,
        admissionDocuments: docs.length > 0 ? docs : ['Admission Verification Dossier'],
      });
      setMessage(res.pendingMessage);
      setSignupToken('');
      setStuPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit student registration.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleOfficerSelectionChange(nextSelection: string) {
    setOffSelection(nextSelection);
    if (nextSelection.startsWith('role:')) {
      const role = nextSelection.slice(5) as Exclude<UserRole, 'admin' | 'student'>;
      setOffRole(role);
      setOffOfficeCode('');
      setOffOfficeName('');
      if (role === 'teacher' || role === 'chairman' || role === 'dean') {
        setOffDept((prev) =>
          departments.some((d) => d.code === prev) ? prev : departments[0]?.code || 'CSE'
        );
        setOffHall('Academic Block');
      } else {
        setOffDept('REG');
        setOffHall('Administrative Building');
      }
      return;
    }

    const matchedOffice = UNIVERSITY_OFFICE_OPTIONS.find((o) => o.key === nextSelection);
    if (matchedOffice) {
      setOffRole(matchedOffice.defaultRole);
      setOffDept(matchedOffice.code);
      setOffOfficeCode(matchedOffice.code);
      setOffOfficeName(matchedOffice.name);
      setOffHall(matchedOffice.defaultAffiliation);
    }
  }

  async function handleOfficerSignup(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      const res = await pustApi.registerOfficer({
        name: offName.trim(),
        email: offEmail.trim(),
        password: offPassword,
        role: offRole,
        departmentCode: offDept,
        academicId: offId.trim(),
        hallAffiliation: offHall,
        ...(offOfficeCode ? { officeCode: offOfficeCode } : {}),
        ...(offOfficeName ? { officeName: offOfficeName } : {}),
      });
      setMessage(res.pendingMessage);
      setOffPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit officer registration.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdminBootstrap(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      const res = bootstrapStatus.envAdminActive
        ? await pustApi.adminPasscodeLogin({
            name: admName.trim() || undefined,
            email: admEmail.trim(),
            passcode: admSecret,
          })
        : await pustApi.bootstrapAdmin({
            name: admName.trim(),
            email: admEmail.trim(),
            password: admSecret,
          });
      await onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate administrator.');
    } finally {
      setSubmitting(false);
    }
  }

  const showAdminTab =
    hasMounted && (!bootstrapStatus.adminConfigured || bootstrapStatus.envAdminActive);

  const requestedTabLabel = !hasMounted
    ? null
    : requestedTab === 'profile'
    ? 'Member Profile'
    : requestedTab
    ? requestedTab.charAt(0).toUpperCase() + requestedTab.slice(1)
    : null;

  return (
    <section className="pust-container py-4 sm:py-10 lg:py-12">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch">
        {/* Left Institutional Context Column (Brand Hero Card — below auth form on mobile) */}
        <div
          className={`order-2 lg:order-1 lg:col-span-5 rounded-2xl p-5 sm:p-8 flex flex-col justify-between gap-5 sm:gap-6 ${PORTAL_ROLE.heroCard}`}
        >
          <div className="space-y-3 sm:space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-white/95 p-1 flex items-center justify-center shrink-0 shadow-xs">
                <PustCrest size={34} />
              </div>
              <div>
                <p className={`text-[11px] font-semibold tracking-wide ${PORTAL_ROLE.onDarkMuted}`}>
                  {DASHBOARD_EYEBROW}
                </p>
                <h2 className="font-serif text-lg sm:text-2xl font-medium text-white leading-tight">
                  {UNIVERSITY_HEADING}
                </h2>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
              Unified role-based dashboard for Students, Faculty Members, Department Chairmen, Hall Provosts, Library Officers, Proctor Office, Registrar, Vice-Chancellor, and University Administration.
            </p>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-white/15 text-xs">
            <button
              type="button"
              onClick={onNavigateVerify}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg font-medium text-left flex items-center justify-between cursor-pointer bg-white/10 hover:bg-white/18 text-white border border-white/15 transition-colors"
            >
              <span>Public Document &amp; Receipt Verification</span>
              <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg font-medium flex items-center gap-2 cursor-pointer bg-black/20 hover:bg-black/30 text-white/95 border border-white/15 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Return to University Website</span>
            </button>
          </div>
        </div>

        {/* Right Interactive Auth Forms (First above-the-fold on mobile) */}
        <div className={`order-1 lg:order-2 lg:col-span-7 rounded-2xl p-4 sm:p-8 space-y-4 sm:space-y-5 ${PORTAL_ROLE.card}`}>
          {/* Compact Mobile Brand Bar + Quick Campus Icons (< lg) */}
          <div className="lg:hidden space-y-3 pb-3 border-b border-[var(--color-border-default)]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[var(--color-surface-subtle)] border border-[var(--color-border-default)] p-1 flex items-center justify-center shrink-0">
                  <PustCrest size={24} />
                </div>
                <div className="min-w-0">
                  <p className={`text-[11px] font-semibold tracking-wide truncate text-left ${PORTAL_ROLE.secondary}`}>
                    {DASHBOARD_EYEBROW}
                  </p>
                  <h1 className={`font-serif text-sm font-semibold truncate leading-tight text-left ${PORTAL_ROLE.heading}`}>
                    PUST Digital Campus
                  </h1>
                </div>
              </div>
              <button
                type="button"
                onClick={onBackToSite}
                className={`min-h-[44px] sm:min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${PORTAL_ROLE.chromeBtn}`}
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span>Website</span>
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={onBackToSite}
                className="min-h-[68px] px-1.5 py-2 rounded-xl bg-[var(--app-surface-2)] border border-[var(--app-border)] flex flex-col items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
              >
                <span
                  style={{
                    backgroundColor: 'var(--app-chip-primary-bg)',
                    color: 'var(--app-chip-primary-fg)',
                    borderColor: 'var(--app-chip-primary-border)',
                  }}
                  className="w-8 h-8 rounded-lg border flex items-center justify-center"
                >
                  <Home className="w-4 h-4" />
                </span>
                <span className="text-[10.5px] font-semibold leading-none text-center text-[var(--app-text)]">
                  Home
                </span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('/academics/departments')}
                className="min-h-[68px] px-1.5 py-2 rounded-xl bg-[var(--app-surface-2)] border border-[var(--app-border)] flex flex-col items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
              >
                <span
                  style={{
                    backgroundColor: 'var(--app-chip-cerulean-bg)',
                    color: 'var(--app-chip-cerulean-fg)',
                    borderColor: 'var(--app-chip-cerulean-border)',
                  }}
                  className="w-8 h-8 rounded-lg border flex items-center justify-center"
                >
                  <GraduationCap className="w-4 h-4" />
                </span>
                <span className="text-[10.5px] font-semibold leading-none text-center text-[var(--app-text)]">
                  Depts
                </span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('/notices')}
                className="min-h-[68px] px-1.5 py-2 rounded-xl bg-[var(--app-surface-2)] border border-[var(--app-border)] flex flex-col items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
              >
                <span
                  style={{
                    backgroundColor: 'var(--app-chip-gold-bg)',
                    color: 'var(--app-chip-gold-fg)',
                    borderColor: 'var(--app-chip-gold-border)',
                  }}
                  className="w-8 h-8 rounded-lg border flex items-center justify-center"
                >
                  <Bell className="w-4 h-4" />
                </span>
                <span className="text-[10.5px] font-semibold leading-none text-center text-[var(--app-text)]">
                  Notices
                </span>
              </button>
              <button
                type="button"
                onClick={onNavigateVerify}
                className="min-h-[68px] px-1.5 py-2 rounded-xl bg-[var(--app-surface-2)] border border-[var(--app-border)] flex flex-col items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
              >
                <span
                  style={{
                    backgroundColor: 'var(--app-chip-emerald-bg)',
                    color: 'var(--app-chip-emerald-fg)',
                    borderColor: 'var(--app-chip-emerald-border)',
                  }}
                  className="w-8 h-8 rounded-lg border flex items-center justify-center"
                >
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <span className="text-[10.5px] font-semibold leading-none text-center text-[var(--app-text)]">
                  Verify
                </span>
              </button>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Dashboard authentication mode"
            className={`flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap max-w-full gap-1 sm:gap-1.5 p-1 rounded-lg ${PORTAL_ROLE.tabBar}`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`shrink-0 sm:flex-1 sm:min-w-[105px] min-h-[44px] sm:min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
                mode === 'login' ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register-student'}
              onClick={() => {
                setMode('register-student');
                setError(null);
              }}
              className={`shrink-0 sm:flex-1 sm:min-w-[118px] min-h-[44px] sm:min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
                mode === 'register-student' ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Student Signup</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register-officer'}
              onClick={() => {
                setMode('register-officer');
                setError(null);
              }}
              className={`shrink-0 sm:flex-1 sm:min-w-[118px] min-h-[44px] sm:min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
                mode === 'register-officer' ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Officer / Faculty</span>
            </button>
            {showAdminTab && (
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'admin-bootstrap'}
                onClick={() => {
                  setMode('admin-bootstrap');
                  setError(null);
                }}
                className={`shrink-0 sm:flex-1 sm:min-w-[118px] min-h-[44px] sm:min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  mode === 'admin-bootstrap' ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{bootstrapStatus.envAdminActive ? 'Admin Passcode' : 'Setup Admin'}</span>
              </button>
            )}
          </div>

          {requestedTabLabel && (
            <div className={`rounded-lg px-4 py-2.5 text-xs ${PORTAL_ROLE.calloutWarning}`}>
              <span className={PORTAL_ROLE.body}>
                Sign in with your institutional account to open{' '}
                <strong className={PORTAL_ROLE.heading}>{requestedTabLabel}</strong>.
              </span>
            </div>
          )}

          {error && (
            <div role="alert" className={`p-3 rounded-lg text-xs font-medium ${PORTAL_ROLE.calloutDanger}`}>
              {error}
            </div>
          )}
          {message && (
            <div role="status" className={`p-3 rounded-lg text-xs font-medium ${PORTAL_ROLE.calloutTint}`}>
              {message}
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4 text-xs">
              <div>
                <h2 className={`font-serif text-xl font-medium ${PORTAL_ROLE.heading}`}>Dashboard Sign In</h2>
                <p className={`mt-0.5 text-left ${PORTAL_ROLE.secondary}`}>
                  Sign in with your approved university password or chairman-issued temporary first-login token.
                </p>
              </div>
              <div>
                <label htmlFor="portal-signin-email" className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                  Institutional Email
                </label>
                <input
                  id="portal-signin-email"
                  type="email"
                  inputMode="email"
                  enterKeyHint="next"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@pust.ac.bd"
                  className={`w-full min-h-[44px] sm:min-h-0 px-3.5 py-2.5 rounded-lg ${PORTAL_ROLE.input}`}
                />
              </div>
              <div>
                <label htmlFor="portal-signin-password" className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                  Password or Temporary Login Token
                </label>
                <div className="relative">
                  <input
                    id="portal-signin-password"
                    type={showLoginPassword ? 'text' : 'password'}
                    enterKeyHint="done"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password or temporary token"
                    className={`w-full min-h-[44px] sm:min-h-0 pl-3.5 pr-11 py-2.5 rounded-lg ${PORTAL_ROLE.input}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                    className={`absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] inline-flex items-center justify-center rounded-md cursor-pointer ${PORTAL_ROLE.secondary} hover:text-[var(--app-text)]`}
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className={`w-full py-2.5 min-h-[44px] rounded-lg font-semibold cursor-pointer ${PORTAL_ROLE.btnPrimary}`}
              >
                {submitting ? 'Signing In...' : 'Sign In to Dashboard'}
              </button>
            </form>
          )}

          {mode === 'register-student' && (
            <form onSubmit={handleStudentSignup} className="space-y-3.5 text-xs">
              <div>
                <h2 className={`font-serif text-xl font-medium ${PORTAL_ROLE.heading}`}>
                  Student Token Activation
                </h2>
                <p className={`mt-0.5 ${PORTAL_ROLE.secondary}`}>
                  Use the one-time signup token issued by Admin or your Department Chairman.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="portal-stu-token" className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                    Signup Token
                  </label>
                  <input
                    id="portal-stu-token"
                    type="text"
                    enterKeyHint="next"
                    autoCapitalize="characters"
                    autoComplete="off"
                    required
                    value={signupToken}
                    onChange={(e) => setSignupToken(e.target.value.toUpperCase())}
                    placeholder="PUST-CSE-..."
                    className={`w-full min-h-[44px] sm:min-h-0 px-3 py-2 font-mono rounded-lg ${PORTAL_ROLE.input}`}
                  />
                </div>
                <div>
                  <label htmlFor="portal-stu-name" className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                    Full Student Name
                  </label>
                  <input
                    id="portal-stu-name"
                    type="text"
                    enterKeyHint="next"
                    autoComplete="name"
                    required
                    value={stuName}
                    onChange={(e) => setStuName(e.target.value)}
                    placeholder="Full Student Name"
                    className={`w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                  />
                </div>
                <div>
                  <label htmlFor="portal-stu-email" className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                    Student Email
                  </label>
                  <input
                    id="portal-stu-email"
                    type="email"
                    inputMode="email"
                    enterKeyHint="next"
                    autoComplete="email"
                    required
                    value={stuEmail}
                    onChange={(e) => setStuEmail(e.target.value)}
                    placeholder="student@pust.ac.bd"
                    className={`w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                  />
                </div>
                <div>
                  <label htmlFor="portal-stu-password" className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                    Password (8+ chars)
                  </label>
                  <div className="relative">
                    <input
                      id="portal-stu-password"
                      type={showStuPassword ? 'text' : 'password'}
                      enterKeyHint="next"
                      autoComplete="new-password"
                      required
                      minLength={8}
                      value={stuPassword}
                      onChange={(e) => setStuPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className={`w-full min-h-[44px] sm:min-h-0 pl-3 pr-11 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowStuPassword((prev) => !prev)}
                      aria-label={showStuPassword ? 'Hide password' : 'Show password'}
                      className={`absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] inline-flex items-center justify-center rounded-md cursor-pointer ${PORTAL_ROLE.secondary} hover:text-[var(--app-text)]`}
                    >
                      {showStuPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>
              <div>
                <label htmlFor="portal-stu-docs" className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                  Admission Verification Documents
                </label>
                <input
                  id="portal-stu-docs"
                  type="text"
                  enterKeyHint="done"
                  required
                  value={stuDocs}
                  onChange={(e) => setStuDocs(e.target.value)}
                  placeholder="Admission documents (comma-separated)"
                  className={`w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className={`w-full py-2.5 min-h-[44px] rounded-lg font-semibold cursor-pointer ${PORTAL_ROLE.btnPrimary}`}
              >
                {submitting ? 'Submitting...' : 'Submit Student Activation'}
              </button>
            </form>
          )}

          {mode === 'register-officer' && (
            <form onSubmit={handleOfficerSignup} className="space-y-3.5 text-xs">
              <div>
                <h2 className={`font-serif text-xl font-medium ${PORTAL_ROLE.heading}`}>
                  Officer &amp; Faculty Account Request
                </h2>
                <p className={`mt-0.5 ${PORTAL_ROLE.secondary}`}>
                  Submitted accounts await verification from the approving authority.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="portal-off-name" className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                    Full Name
                  </label>
                  <input
                    id="portal-off-name"
                    type="text"
                    enterKeyHint="next"
                    autoComplete="name"
                    required
                    value={offName}
                    onChange={(e) => setOffName(e.target.value)}
                    placeholder="Full Name"
                    className={`w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                  />
                </div>
                <div>
                  <label htmlFor="portal-off-email" className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                    Institutional Email
                  </label>
                  <input
                    id="portal-off-email"
                    type="email"
                    inputMode="email"
                    enterKeyHint="next"
                    autoComplete="email"
                    required
                    value={offEmail}
                    onChange={(e) => setOffEmail(e.target.value)}
                    placeholder="officer@pust.ac.bd"
                    className={`w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="portal-off-role" className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                    Official Role / University Office
                  </label>
                  <select
                    id="portal-off-role"
                    value={offSelection}
                    onChange={(e) => handleOfficerSelectionChange(e.target.value)}
                    className={`w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                  >
                    <optgroup label="Academic Faculty & Leadership">
                      <option value="role:teacher">Faculty / Teacher</option>
                      <option value="role:chairman">Department Chairman</option>
                      <option value="role:dean">Dean of Faculty</option>
                      <option value="role:advisor">Student Advisor</option>
                    </optgroup>
                    {OFFICE_SIGNUP_CATEGORIES.map((category) => {
                      const items = UNIVERSITY_OFFICE_OPTIONS.filter(
                        (o) => o.category === category
                      );
                      if (items.length === 0) return null;
                      return (
                        <optgroup key={category} label={category}>
                          {items.map((opt) => (
                            <option key={opt.key} value={opt.key}>
                              {opt.name} ({opt.code})
                            </option>
                          ))}
                        </optgroup>
                      );
                    })}
                  </select>
                </div>

                {offSelection.startsWith('office:') ? (
                  <div className={`px-3 py-2 rounded-lg font-mono text-[11px] flex items-center justify-between gap-2 ${PORTAL_ROLE.cardSubtle}`}>
                    <span className={PORTAL_ROLE.secondary}>Assigned Office:</span>
                    <span className={`font-semibold truncate ${PORTAL_ROLE.heading}`}>
                      {offOfficeCode} · {offOfficeName}
                    </span>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="portal-off-dept" className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                      Department or Unit
                    </label>
                    <select
                      id="portal-off-dept"
                      value={offDept}
                      onChange={(e) => setOffDept(e.target.value)}
                      className={`w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                    >
                      <option value="REG">REG — Registrar / Central Office</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.code}>
                          {d.code} — {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label htmlFor="portal-off-id" className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                    Employee / Academic ID
                  </label>
                  <input
                    id="portal-off-id"
                    type="text"
                    enterKeyHint="next"
                    required
                    value={offId}
                    onChange={(e) => setOffId(e.target.value)}
                    placeholder="e.g. PUST-FAC-104"
                    className={`w-full min-h-[44px] sm:min-h-0 px-3 py-2 font-mono rounded-lg ${PORTAL_ROLE.input}`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="portal-off-hall" className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                    Building or Hall Affiliation
                  </label>
                  <select
                    id="portal-off-hall"
                    value={offHall}
                    onChange={(e) => setOffHall(e.target.value)}
                    className={`w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                  >
                    {!HALL_OPTIONS.includes(offHall) && offHall ? (
                      <option value={offHall}>{offHall}</option>
                    ) : null}
                    {HALL_OPTIONS.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="portal-off-password" className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                    Password (8+ chars)
                  </label>
                  <div className="relative">
                    <input
                      id="portal-off-password"
                      type={showOffPassword ? 'text' : 'password'}
                      enterKeyHint="done"
                      autoComplete="new-password"
                      required
                      minLength={8}
                      value={offPassword}
                      onChange={(e) => setOffPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className={`w-full min-h-[44px] sm:min-h-0 pl-3 pr-11 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowOffPassword((prev) => !prev)}
                      aria-label={showOffPassword ? 'Hide password' : 'Show password'}
                      className={`absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] inline-flex items-center justify-center rounded-md cursor-pointer ${PORTAL_ROLE.secondary} hover:text-[var(--app-text)]`}
                    >
                      {showOffPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className={`w-full py-2.5 min-h-[44px] rounded-lg font-semibold cursor-pointer ${PORTAL_ROLE.btnPrimary}`}
              >
                {submitting ? 'Submitting...' : 'Submit Account Request'}
              </button>
            </form>
          )}

          {mode === 'admin-bootstrap' && showAdminTab && (
            <form onSubmit={handleAdminBootstrap} className="space-y-3.5 text-xs">
              <div>
                <h2 className={`font-serif text-xl font-medium ${PORTAL_ROLE.heading}`}>
                  {bootstrapStatus.envAdminActive
                    ? 'Administrator Passcode Sign In'
                    : 'Claim Initial University Admin Account'}
                </h2>
                <p className={`mt-0.5 ${PORTAL_ROLE.secondary}`}>
                  {bootstrapStatus.envAdminActive
                    ? 'Enter your email and server administrator passcode.'
                    : 'Create the first Administrator account to manage the dashboard and User Directory.'}
                </p>
              </div>
              <div>
                <label htmlFor="portal-adm-name" className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                  Administrator Full Name
                </label>
                <input
                  id="portal-adm-name"
                  type="text"
                  enterKeyHint="next"
                  autoComplete="name"
                  required={!bootstrapStatus.envAdminActive}
                  value={admName}
                  onChange={(e) => setAdmName(e.target.value)}
                  placeholder="Administrator Full Name"
                  className={`w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                />
              </div>
              <div>
                <label htmlFor="portal-adm-email" className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                  Administrator Email
                </label>
                <input
                  id="portal-adm-email"
                  type="email"
                  inputMode="email"
                  enterKeyHint="next"
                  autoComplete="email"
                  required
                  value={admEmail}
                  onChange={(e) => setAdmEmail(e.target.value)}
                  placeholder="admin@pust.ac.bd"
                  className={`w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                />
              </div>
              <div>
                <label htmlFor="portal-adm-secret" className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                  {bootstrapStatus.envAdminActive ? 'Server Admin Passcode' : 'Password (8+ chars)'}
                </label>
                <div className="relative">
                  <input
                    id="portal-adm-secret"
                    type={showAdmSecret ? 'text' : 'password'}
                    enterKeyHint="done"
                    autoComplete="current-password"
                    required
                    minLength={bootstrapStatus.envAdminActive ? 1 : 8}
                    value={admSecret}
                    onChange={(e) => setAdmSecret(e.target.value)}
                    placeholder={
                      bootstrapStatus.envAdminActive ? 'Server Admin Passcode' : 'Password (8+ chars)'
                    }
                    className={`w-full min-h-[44px] sm:min-h-0 pl-3 pr-11 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdmSecret((prev) => !prev)}
                    aria-label={showAdmSecret ? 'Hide passcode' : 'Show passcode'}
                    className={`absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] inline-flex items-center justify-center rounded-md cursor-pointer ${PORTAL_ROLE.secondary} hover:text-[var(--app-text)]`}
                  >
                    {showAdmSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className={`w-full py-2.5 min-h-[44px] rounded-lg font-semibold cursor-pointer ${PORTAL_ROLE.btnPrimary}`}
              >
                {submitting
                  ? 'Authenticating...'
                  : bootstrapStatus.envAdminActive
                  ? 'Sign In with Admin Passcode'
                  : 'Create Admin Office Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
