'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Download,
  MonitorSmartphone,
  PlusSquare,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PwaRegistrar() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    if (process.env.NODE_ENV !== 'production') {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((r) => r.unregister())))
        .catch(() => {});
      if ('caches' in window) {
        caches
          .keys()
          .then((keys) =>
            Promise.all(
              keys.filter((key) => key.startsWith('pust-')).map((key) => caches.delete(key))
            )
          )
          .catch(() => {});
      }
      return;
    }

    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              installing.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });
      })
      .catch(() => {
        // Silent fail if browser blocks service workers in restricted preview contexts
      });
  }, []);

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (isOnline) {
      setDismissed(false);
    }
  }, [isOnline]);

  if (isOnline || dismissed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] left-3 right-3 sm:left-auto sm:right-20 sm:max-w-sm lg:bottom-5 z-50 rounded-2xl border border-amber-300/80 bg-amber-950/95 backdrop-blur-md text-amber-50 pl-3.5 pr-1.5 py-2.5 shadow-xl flex items-center gap-2.5 text-xs print:hidden"
    >
      <WifiOff className="w-4 h-4 text-amber-300 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-tight">Offline Mode</p>
        <p className="text-amber-200/90 text-[11px] leading-snug mt-0.5">
          Viewing cached pages. Reconnect to sync dashboard updates.
        </p>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss offline notice"
        className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-amber-200/80 hover:text-white hover:bg-white/10 active:scale-95 transition-all shrink-0 cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

interface PwaInstallButtonProps {
  variant?: 'drawer' | 'footer' | 'portal' | 'compact';
  allowGuideFallback?: boolean;
  className?: string;
}

export function PwaInstallButton({
  variant = 'footer',
  allowGuideFallback = false,
  className = '',
}: PwaInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [justInstalled, setJustInstalled] = useState(false);

  useEffect(() => {
    if (!showGuideModal) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setShowGuideModal(false);
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [showGuideModal]);

  if (isInstalled) return null;

  const canRender = isInstallable || isIOS || allowGuideFallback;
  if (!canRender) return null;

  async function handleClick() {
    if (isInstallable) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        setJustInstalled(true);
      } else if (outcome === 'unavailable') {
        setShowGuideModal(true);
      }
      return;
    }
    setShowGuideModal(true);
  }

  const label = justInstalled
    ? 'PUST App Installed'
    : isInstallable
    ? 'Install PUST App'
    : isIOS
    ? 'Add to Home Screen'
    : 'Install Web App (PWA)';

  const buttonClasses =
    variant === 'drawer'
      ? 'w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border border-[var(--app-accent-border)] bg-[var(--app-accent-dim)] text-[var(--app-accent-text)] hover:bg-[var(--app-accent)] hover:text-[var(--app-accent-ink)] hover:border-[var(--app-accent)] active:scale-[0.99] transition-all cursor-pointer'
      : variant === 'portal'
      ? 'w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border border-[var(--app-accent-border)] bg-[var(--app-accent-dim)] text-[var(--app-accent-text)] hover:bg-[var(--app-accent)] hover:text-[var(--app-accent-ink)] hover:border-[var(--app-accent)] active:scale-[0.99] transition-all cursor-pointer'
      : variant === 'compact'
      ? 'min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-white/25 bg-white/10 text-white hover:bg-white/20 active:scale-95 transition-all cursor-pointer whitespace-nowrap'
      : 'min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-white/25 bg-white/10 text-white hover:bg-white hover:text-slate-950 transition-colors cursor-pointer';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`${buttonClasses} ${className}`}
      >
        {justInstalled ? (
          <CheckCircle2 className="w-4 h-4 shrink-0" />
        ) : (
          <Download className="w-4 h-4 shrink-0" />
        )}
        <span>{label}</span>
      </button>

      {showGuideModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-[2px] p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-guide-title"
            onClick={() => setShowGuideModal(false)}
          >
            <div
              className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border-strong)] shadow-2xl max-h-[90dvh] overflow-y-auto text-[var(--app-text)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 bg-[var(--app-surface-2)]">
                <span aria-hidden="true" className="w-10 h-1 rounded-full bg-[var(--app-border-strong)]" />
              </div>
              <div className="px-4 sm:px-5 pt-2.5 pb-4 sm:py-4 border-b border-[var(--app-border)] bg-[var(--app-surface-2)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[var(--app-accent)] text-[var(--app-accent-ink)] flex items-center justify-center shrink-0">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-widest text-[var(--app-accent-text)] font-semibold">
                      Progressive Web App
                    </p>
                    <h3 id="pwa-guide-title" className="font-serif text-lg font-medium text-[var(--app-text)] truncate">
                      Install PUST on Your Device
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  aria-label="Close install instructions"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[var(--app-text-muted)] hover:bg-[var(--app-surface-3)] hover:text-[var(--app-text)] active:scale-95 cursor-pointer transition-all shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-5 space-y-4 text-sm text-[var(--app-text-secondary)]">
                {isIOS ? (
                  <div className="space-y-3">
                    <p className="text-xs text-[var(--app-text-muted)] leading-relaxed">
                      Install the PUST Campus App directly to your iPhone or iPad Home Screen for
                      instant launch and offline notice access:
                    </p>
                    <ol className="space-y-2.5">
                      <li className="flex items-start gap-3 p-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)]">
                        <span className="w-7 h-7 rounded-lg bg-[var(--app-accent)] text-[var(--app-accent-ink)] font-mono text-xs font-semibold flex items-center justify-center shrink-0">
                          1
                        </span>
                        <div className="text-xs space-y-1">
                          <p className="font-semibold text-[var(--app-text)] flex items-center gap-1.5">
                            <Share className="w-3.5 h-3.5 text-[var(--app-accent-text)]" />
                            Tap the Share button in Safari
                          </p>
                          <p className="text-[var(--app-text-muted)]">
                            Located at the bottom toolbar on iPhone or top-right on iPad.
                          </p>
                        </div>
                      </li>
                      <li className="flex items-start gap-3 p-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)]">
                        <span className="w-7 h-7 rounded-lg bg-[var(--app-accent)] text-[var(--app-accent-ink)] font-mono text-xs font-semibold flex items-center justify-center shrink-0">
                          2
                        </span>
                        <div className="text-xs space-y-1">
                          <p className="font-semibold text-[var(--app-text)] flex items-center gap-1.5">
                            <PlusSquare className="w-3.5 h-3.5 text-[var(--app-accent-text)]" />
                            Select &ldquo;Add to Home Screen&rdquo;
                          </p>
                          <p className="text-[var(--app-text-muted)]">
                            Scroll down the share sheet, tap Add to Home Screen, then confirm Add.
                          </p>
                        </div>
                      </li>
                    </ol>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-[var(--app-text-muted)] leading-relaxed">
                      Add PUST to your device for full-screen standalone access, quick shortcuts to
                      Notices &amp; Portal, and offline support:
                    </p>
                    <div className="space-y-2.5 text-xs">
                      <div className="flex items-start gap-3 p-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)]">
                        <MonitorSmartphone className="w-4 h-4 text-[var(--app-accent-text)] shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-[var(--app-text)]">Android (Chrome / Edge)</p>
                          <p className="text-[var(--app-text-muted)] mt-0.5">
                            Open your browser menu (⋮) and choose &ldquo;Install app&rdquo; or
                            &ldquo;Add to Home screen&rdquo;.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3 p-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)]">
                        <Share className="w-4 h-4 text-[var(--app-accent-text)] shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-[var(--app-text)]">iOS / iPadOS Safari</p>
                          <p className="text-[var(--app-text-muted)] mt-0.5">
                            Tap Share → &ldquo;Add to Home Screen&rdquo;.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3 p-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)]">
                        <Download className="w-4 h-4 text-[var(--app-accent-text)] shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-[var(--app-text)]">Desktop (Chrome / Edge)</p>
                          <p className="text-[var(--app-text-muted)] mt-0.5">
                            Click the Install App icon in the right side of the browser address bar.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  className="w-full min-h-[44px] py-2.5 text-xs font-semibold rounded-xl bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-ink)] active:scale-[0.99] cursor-pointer transition-all"
                >
                  Got It
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
