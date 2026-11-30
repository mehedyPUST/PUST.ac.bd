'use client';

import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { pustApi } from '../../lib/api';
import type { AuthUser } from '../../types/pust';
import { PORTAL_ROLE } from './portalTheme';

interface AccountSecurityPasswordCardProps {
  user: AuthUser;
  onUserChange?: (user: AuthUser) => void;
}

export function AccountSecurityPasswordCard({
  user,
  onUserChange,
}: AccountSecurityPasswordCardProps) {
  const mustChange = Boolean(user.mustChangePassword);
  const [expanded, setExpanded] = useState(mustChange);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const isEnvAdmin = user.id === 'env-admin-office';
  const showForm = mustChange || expanded;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!currentPassword) {
      setError(
        mustChange
          ? 'Enter the temporary password or login token provided for your first login.'
          : 'Enter your current password.'
      );
      return;
    }
    if (newPassword.length < 8) {
      setError('New personal password must be at least 8 characters long.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('New password must be different from your temporary password or token.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await pustApi.changePassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowCurrent(false);
      setShowNew(false);
      setExpanded(false);
      setSuccess(
        mustChange
          ? 'Personal password saved. Full campus dashboard access is now unlocked.'
          : 'Account password updated successfully.'
      );
      onUserChange?.(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className={`rounded-lg overflow-hidden ${
        mustChange ? PORTAL_ROLE.calloutWarning : PORTAL_ROLE.card
      }`}
    >
      <div
        className={`px-4 sm:px-6 py-3.5 border-b flex flex-wrap items-center justify-between gap-3 ${PORTAL_ROLE.cardSubtle} ${PORTAL_ROLE.dividerSubtle}`}
      >
        <div className="flex items-start gap-2.5 min-w-0">
          {mustChange ? (
            <Lock className={`w-4 h-4 shrink-0 mt-0.5 ${PORTAL_ROLE.iconWarning}`} />
          ) : (
            <ShieldCheck className={`w-4 h-4 shrink-0 mt-0.5 ${PORTAL_ROLE.iconBrand}`} />
          )}
          <div className="min-w-0">
            <h3 className={`font-serif text-base sm:text-lg font-medium leading-tight ${PORTAL_ROLE.heading}`}>
              {mustChange
                ? 'First-Login Password Update Required'
                : 'Account Security & Password'}
            </h3>
            <p className={`text-xs mt-0.5 break-words ${PORTAL_ROLE.secondary}`}>
              {mustChange
                ? 'Replace your chairman-issued temporary password or login token with a personal password to unlock all dashboard modules.'
                : `Manage sign-in credentials for ${user.email}.`}
            </p>
          </div>
        </div>

        {!mustChange && !isEnvAdmin && (
          <button
            type="button"
            onClick={() => {
              setExpanded((prev) => !prev);
              setError(null);
              setSuccess(null);
            }}
            className={`min-h-[36px] px-3 py-1.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${PORTAL_ROLE.btnOutline}`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{expanded ? 'Hide Password Form' : 'Change Password'}</span>
          </button>
        )}
      </div>

      {success && (
        <div
          role="status"
          className={`mx-4 sm:mx-6 mt-4 px-4 py-3 rounded-lg text-xs font-medium flex items-center gap-2 ${PORTAL_ROLE.calloutTint}`}
        >
          <CheckCircle2 className={`w-4 h-4 shrink-0 ${PORTAL_ROLE.iconBrand}`} />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className={`mx-4 sm:mx-6 mt-4 px-4 py-3 rounded-lg text-xs font-medium flex items-center gap-2 ${PORTAL_ROLE.calloutDanger}`}
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isEnvAdmin ? (
        <div className={`p-4 sm:p-6 text-xs ${PORTAL_ROLE.body}`}>
          This session uses the server environment administrator passcode and cannot be rotated here.
        </div>
      ) : showForm ? (
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="sec-current-password" className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                {mustChange ? 'Temporary Password / Token' : 'Current Password'}
              </label>
              <div className="relative">
                <input
                  id="sec-current-password"
                  type={showCurrent ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder={mustChange ? 'Enter temporary password or token' : 'Current password'}
                  className={`w-full pr-10 pl-3 py-2 font-mono rounded-lg ${PORTAL_ROLE.input}`}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((v) => !v)}
                  aria-label="Toggle current password visibility"
                  className={`absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-md cursor-pointer ${PORTAL_ROLE.secondary}`}
                >
                  {showCurrent ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="sec-new-password" className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                New Personal Password
              </label>
              <div className="relative">
                <input
                  id="sec-new-password"
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className={`w-full pr-10 pl-3 py-2 font-mono rounded-lg ${
                    newPassword.length > 0 && newPassword.length < 8
                      ? PORTAL_ROLE.inputError
                      : newPassword.length >= 8
                      ? PORTAL_ROLE.inputSuccess
                      : PORTAL_ROLE.input
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  aria-label="Toggle new password visibility"
                  className={`absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-md cursor-pointer ${PORTAL_ROLE.secondary}`}
                >
                  {showNew ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="sec-confirm-password" className={`block font-medium mb-1 ${PORTAL_ROLE.body}`}>
                Confirm New Password
              </label>
              <input
                id="sec-confirm-password"
                type={showNew ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className={`w-full px-3 py-2 font-mono rounded-lg ${
                  confirmPassword.length > 0 && confirmPassword !== newPassword
                    ? PORTAL_ROLE.inputError
                    : confirmPassword.length >= 8 && confirmPassword === newPassword
                    ? PORTAL_ROLE.inputSuccess
                    : PORTAL_ROLE.input
                }`}
              />
            </div>
          </div>

          <div className={`pt-2 flex flex-wrap items-center justify-between gap-3 border-t ${PORTAL_ROLE.dividerSubtle}`}>
            <p className={`text-[11px] ${PORTAL_ROLE.secondary}`}>
              Passwords are stored salted and hashed server-side; your temporary token stops working once updated.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {!mustChange && (
                <button
                  type="button"
                  onClick={() => {
                    setExpanded(false);
                    setError(null);
                  }}
                  className={`min-h-[38px] px-3.5 py-2 rounded-lg font-medium cursor-pointer ${PORTAL_ROLE.btnNeutral}`}
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={submitting}
                className={`min-h-[38px] px-4 py-2 rounded-lg font-semibold cursor-pointer sm:whitespace-nowrap text-center ${PORTAL_ROLE.btnPrimary}`}
              >
                {submitting
                  ? 'Updating Password...'
                  : mustChange
                  ? 'Save Password & Unlock Dashboard'
                  : 'Update Password'}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className={`px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs ${PORTAL_ROLE.body}`}>
          <span>Your personal sign-in password is active.</span>
          <span className={`font-mono text-[11px] ${PORTAL_ROLE.secondary}`}>
            Use &ldquo;Change Password&rdquo; anytime to rotate credentials
          </span>
        </div>
      )}
    </div>
  );
}
