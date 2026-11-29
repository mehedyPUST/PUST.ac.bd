'use client';

import { useState, type FormEvent } from 'react';
import { ArrowLeft, KeyRound, Lock, ShieldCheck, UserCheck, UserPlus } from 'lucide-react';
import { pustApi } from '../../lib/api';
import type {
  AuthUser,
  BootstrapStatus,
  DepartmentRecord,
  UserRole,
} from '../../types/pust';
import { PustCrest } from '../PustCrest';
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

const HALL_OPTIONS = [
  'July 06 Hall',
  'Male Hall-1',
  'Male Hall-2',
  'Female Hall-1',
  'Female Hall-2',
  'Administrative Building',
  'Academic Block',
];

export function PortalAuthGateway({
  departments,
  bootstrapStatus,
  initialAuthError = null,
  requestedTab = null,
  onAuthenticated,
  onNavigateVerify,
  onBackToSite,
}: PortalAuthGatewayProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [error, setError] = useState<string | null>(initialAuthError);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Sign In
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Student Registration (Token)
  const [signupToken, setSignupToken] = useState('');
  const [stuName, setStuName] = useState('');
  const [stuEmail, setStuEmail] = useState('');
  const [stuPassword, setStuPassword] = useState('');
  const [stuDocs, setStuDocs] = useState('SSC & HSC Marksheets, GST Admit Card');

  // Officer / Teacher Registration
  const [offName, setOffName] = useState('');
  const [offEmail, setOffEmail] = useState('');
  const [offPassword, setOffPassword] = useState('');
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

  const showAdminTab = !bootstrapStatus.adminConfigured || bootstrapStatus.envAdminActive;

  const requestedTabLabel =
    requestedTab === 'profile'
      ? 'Member Profile'
      : requestedTab
      ? requestedTab.charAt(0).toUpperCase() + requestedTab.slice(1)
      : null;

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Institutional Context Column (Brand-950 Hero Card) */}
        <div
          className={`lg:col-span-5 rounded-lg p-7 sm:p-8 flex flex-col justify-between gap-6 ${PORTAL_ROLE.heroCard}`}
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <PustCrest variant="light" size={38} />
              <div>
                <p className={`text-[11px] font-mono uppercase tracking-widest ${PORTAL_ROLE.onDarkMuted}`}>
                  Digital Campus Portal
                </p>
                <h1 className="font-serif text-2xl font-medium text-white leading-tight">
                  Pabna University of Science &amp; Technology
                </h1>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
              Unified role-based portal for Students, Faculty Members, Department Chairmen, Hall Provosts, Library Officers, Proctor Office, Registrar, Vice-Chancellor, and University Administration.
            </p>
          </div>

          <div className="space-y-3 pt-4 border-t border-white/15 text-xs">
            <button
              type="button"
              onClick={onNavigateVerify}
              className={`w-full px-4 py-2.5 rounded-lg font-medium text-left flex items-center justify-between cursor-pointer ${PORTAL_ROLE.chromeBtn}`}
            >
              <span>Public Document &amp; Receipt Verification</span>
              <ShieldCheck className={`w-4 h-4 ${PORTAL_ROLE.iconWarning}`} />
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className={`w-full px-4 py-2.5 rounded-lg font-medium flex items-center gap-2 cursor-pointer ${PORTAL_ROLE.chromeBtn}`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to University Website</span>
            </button>
          </div>
        </div>

        {/* Right Interactive Auth Forms (Raised Card) */}
        <div className={`lg:col-span-7 rounded-lg p-6 sm:p-8 space-y-5 shadow-2xs ${PORTAL_ROLE.card}`}>
          <div className={`flex flex-wrap gap-1.5 p-1 rounded-lg ${PORTAL_ROLE.tabBar}`}>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 min-w-[100px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold cursor-pointer ${
                mode === 'login' ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register-student');
                setError(null);
              }}
              className={`flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold cursor-pointer ${
                mode === 'register-student' ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Student Signup</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register-officer');
                setError(null);
              }}
              className={`flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold cursor-pointer ${
                mode === 'register-officer' ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Officer / Faculty</span>
            </button>
            {showAdminTab && (
              <button
                type="button"
                onClick={() => {
                  setMode('admin-bootstrap');
                  setError(null);
                }}
                className={`flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold cursor-pointer ${
                  mode === 'admin-bootstrap' ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{bootstrapStatus.envAdminActive ? 'Admin Passcode' : 'Setup Admin'}</span>
              </button>
            )}
          </div>

          {requestedTabLabel && (
            <div className={`rounded-lg px-4 py-2.5 flex items-center justify-between gap-3 text-xs ${PORTAL_ROLE.calloutWarning}`}>
              <span className={PORTAL_ROLE.body}>
                Sign in with your institutional account to open{' '}
                <strong className={PORTAL_ROLE.heading}>{requestedTabLabel}</strong>.
              </span>
              <span className={`font-mono text-[11px] shrink-0 px-2 py-0.5 rounded font-semibold ${PORTAL_ROLE.badgeWarning}`}>
                ?tab={requestedTab}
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
                <h2 className={`font-serif text-xl font-medium ${PORTAL_ROLE.heading}`}>Portal Sign In</h2>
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
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@pust.ac.bd"
                  className={`w-full px-3.5 py-2.5 rounded-lg ${PORTAL_ROLE.input}`}
                />
              </div>
              <div>
                <label className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                  Password or Temporary Login Token
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password or temporary token"
                  className={`w-full px-3.5 py-2.5 rounded-lg ${PORTAL_ROLE.input}`}
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className={`w-full py-2.5 rounded-lg font-semibold cursor-pointer ${PORTAL_ROLE.btnPrimary}`}
              >
                {submitting ? 'Signing In...' : 'Sign In to Portal'}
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
                <input
                  type="text"
                  required
                  value={signupToken}
                  onChange={(e) => setSignupToken(e.target.value.toUpperCase())}
                  placeholder="Signup Token (PUST-CSE-...)"
                  className={`px-3 py-2 font-mono rounded-lg ${PORTAL_ROLE.input}`}
                />
                <input
                  type="text"
                  required
                  value={stuName}
                  onChange={(e) => setStuName(e.target.value)}
                  placeholder="Full Student Name"
                  className={`px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                />
                <input
                  type="email"
                  required
                  value={stuEmail}
                  onChange={(e) => setStuEmail(e.target.value)}
                  placeholder="Student Email"
                  className={`px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={stuPassword}
                  onChange={(e) => setStuPassword(e.target.value)}
                  placeholder="Password (8+ chars)"
                  className={`px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                />
              </div>
              <input
                type="text"
                required
                value={stuDocs}
                onChange={(e) => setStuDocs(e.target.value)}
                placeholder="Admission documents (comma-separated)"
                className={`w-full px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
              />
              <button
                type="submit"
                disabled={submitting}
                className={`w-full py-2.5 rounded-lg font-semibold cursor-pointer ${PORTAL_ROLE.btnPrimary}`}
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
                <input
                  type="text"
                  required
                  value={offName}
                  onChange={(e) => setOffName(e.target.value)}
                  placeholder="Full Name"
                  className={`px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                />
                <input
                  type="email"
                  required
                  value={offEmail}
                  onChange={(e) => setOffEmail(e.target.value)}
                  placeholder="Institutional Email"
                  className={`px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                />
                <div className="sm:col-span-2">
                  <label className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                    Official Role / University Office
                  </label>
                  <select
                    value={offSelection}
                    onChange={(e) => handleOfficerSelectionChange(e.target.value)}
                    aria-label="Official Role or University Office"
                    className={`w-full px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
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
                  <select
                    value={offDept}
                    onChange={(e) => setOffDept(e.target.value)}
                    aria-label="Department or Unit"
                    className={`px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                  >
                    <option value="REG">REG — Registrar / Central Office</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.code}>
                        {d.code} — {d.name}
                      </option>
                    ))}
                  </select>
                )}

                <input
                  type="text"
                  required
                  value={offId}
                  onChange={(e) => setOffId(e.target.value)}
                  placeholder="Employee / Academic ID"
                  className={`px-3 py-2 font-mono rounded-lg ${PORTAL_ROLE.input}`}
                />
                <select
                  value={offHall}
                  onChange={(e) => setOffHall(e.target.value)}
                  aria-label="Building or Hall Affiliation"
                  className={`sm:col-span-2 px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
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
                <input
                  type="password"
                  required
                  minLength={8}
                  value={offPassword}
                  onChange={(e) => setOffPassword(e.target.value)}
                  placeholder="Password (8+ chars)"
                  className={`sm:col-span-2 px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className={`w-full py-2.5 rounded-lg font-semibold cursor-pointer ${PORTAL_ROLE.btnPrimary}`}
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
                    : 'Create the first Administrator account to manage the portal and User Directory.'}
                </p>
              </div>
              <input
                type="text"
                required={!bootstrapStatus.envAdminActive}
                value={admName}
                onChange={(e) => setAdmName(e.target.value)}
                placeholder="Administrator Full Name"
                className={`w-full px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
              />
              <input
                type="email"
                required
                value={admEmail}
                onChange={(e) => setAdmEmail(e.target.value)}
                placeholder="admin@pust.ac.bd"
                className={`w-full px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
              />
              <input
                type="password"
                required
                minLength={bootstrapStatus.envAdminActive ? 1 : 8}
                value={admSecret}
                onChange={(e) => setAdmSecret(e.target.value)}
                placeholder={
                  bootstrapStatus.envAdminActive ? 'Server Admin Passcode' : 'Password (8+ chars)'
                }
                className={`w-full px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
              />
              <button
                type="submit"
                disabled={submitting}
                className={`w-full py-2.5 rounded-lg font-semibold cursor-pointer ${PORTAL_ROLE.btnPrimary}`}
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
