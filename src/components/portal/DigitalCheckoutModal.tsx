'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  QrCode,
  Receipt,
  Smartphone,
  X,
} from 'lucide-react';
import { pustApi } from '../../lib/api';
import type {
  ClearanceOfficeKey,
  PaymentGatewayConfig,
  PaymentReceiptRecord,
} from '../../types/pust';
import { VerificationQrSvg } from './DigitalDocumentModal';
import { PORTAL_ROLE } from './portalTheme';

export interface CheckoutTarget {
  targetType: 'hall_due' | 'exam_application' | 'certificate';
  targetId?: string;
  certificateType?: 'Temporary Certificate' | 'Provisional Transcript';
  title: string;
  subtitle: string;
  amountBdt: number;
}

export interface CheckoutAutomationMeta {
  autoCleared?: boolean;
  autoIssued?: boolean;
  holdReason?: string;
  clearedOffices?: ClearanceOfficeKey[];
}

interface DigitalCheckoutModalProps {
  target: CheckoutTarget | null;
  gateways: PaymentGatewayConfig[];
  onClose: () => void;
  onSuccess: (
    receipt: PaymentReceiptRecord,
    updatedTarget: unknown,
    meta?: CheckoutAutomationMeta
  ) => Promise<void> | void;
}

export function DigitalCheckoutModal({
  target,
  gateways,
  onClose,
  onSuccess,
}: DigitalCheckoutModalProps) {
  const enabledGateways = gateways.filter((g) => g.enabled);
  const [selectedCode, setSelectedCode] = useState(enabledGateways[0]?.code || 'SSLCOMMERZ');
  const [accountMask, setAccountMask] = useState('');
  const [manualRef, setManualRef] = useState('');
  const [useManualRef, setUseManualRef] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PaymentReceiptRecord | null>(null);
  const [autoMeta, setAutoMeta] = useState<CheckoutAutomationMeta | null>(null);

  useEffect(() => {
    if (target) {
      setSelectedCode(enabledGateways[0]?.code || 'SSLCOMMERZ');
      setAccountMask('');
      setManualRef('');
      setUseManualRef(false);
      setError(null);
      setReceipt(null);
      setAutoMeta(null);
    }
  }, [target, gateways]);

  useEffect(() => {
    if (!target) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !processing) onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [target, processing, onClose]);

  if (!target) return null;

  const activeGateway =
    enabledGateways.find((g) => g.code === selectedCode) || enabledGateways[0] || null;

  function gatewayIcon(code: string) {
    if (code === 'BANGLA_QR') return QrCode;
    if (code === 'MFS') return Smartphone;
    return CreditCard;
  }

  async function handleConfirmPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!target || !activeGateway) return;
    if (useManualRef && manualRef.trim().length < 4) {
      setError('Enter a valid pre-paid bank or MFS transaction ID (min 4 characters).');
      return;
    }

    setProcessing(true);
    setError(null);
    try {
      const res = await pustApi.checkoutPayment({
        targetType: target.targetType,
        targetId: target.targetId,
        certificateType: target.certificateType,
        gatewayCode: activeGateway.code,
        accountMask:
          accountMask.trim() ||
          (activeGateway.code === 'BANGLA_QR'
            ? 'Bangla QR Scan'
            : activeGateway.code === 'MFS'
            ? 'Mobile Wallet'
            : 'Online Card / NetBank'),
        manualRef: useManualRef ? manualRef.trim() : undefined,
      });
      const meta: CheckoutAutomationMeta = {
        autoCleared: res.autoCleared,
        autoIssued: res.autoIssued,
        holdReason: res.holdReason,
        clearedOffices: res.clearedOffices,
      };
      setReceipt(res.receipt);
      setAutoMeta(meta);
      await onSuccess(res.receipt, res.updatedTarget, meta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to settle payment.');
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto overscroll-contain ${PORTAL_ROLE.modalBackdrop}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={() => {
        if (!processing) onClose();
      }}
    >
      <div
        className={`w-full max-w-lg rounded-t-3xl sm:rounded-xl shadow-2xl overflow-y-auto overscroll-contain max-h-[92dvh] sm:my-auto ${PORTAL_ROLE.modal}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`sm:hidden flex justify-center pt-2.5 pb-0.5 ${PORTAL_ROLE.banner}`} aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-[var(--app-border-strong)]" />
        </div>
        <div className={`px-4 sm:px-6 py-3 sm:py-4 border-b flex items-center justify-between gap-3 ${PORTAL_ROLE.banner}`}>
          <div className="flex items-center gap-2 min-w-0">
            <Lock className={`w-4 h-4 shrink-0 ${PORTAL_ROLE.iconWarning}`} />
            <span className={`text-xs font-semibold uppercase tracking-wider truncate ${PORTAL_ROLE.heading}`}>
              PUST Digital Payment Checkout
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className={`min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl shrink-0 active:scale-95 transition-transform cursor-pointer ${PORTAL_ROLE.chromeBtn}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-6 space-y-5">
          {receipt ? (
            <div className="space-y-4">
              <div className={`p-4 rounded-xl flex items-start gap-3 ${PORTAL_ROLE.calloutTint}`}>
                <CheckCircle2 className={`w-5 h-5 shrink-0 mt-0.5 ${PORTAL_ROLE.iconBrand}`} />
                <div className="space-y-1">
                  <h3 className={`font-semibold text-sm ${PORTAL_ROLE.heading}`}>
                    Payment Verified &amp; Settled
                  </h3>
                  <p className={`text-xs ${PORTAL_ROLE.body}`}>
                    Your digital receipt has been recorded in the PUST Finance ledger.
                  </p>
                  {autoMeta?.autoCleared && (
                    <p className={`text-xs font-medium ${PORTAL_ROLE.heading}`}>
                      Automated Hall Clearance issued — examination registration unlocked.
                    </p>
                  )}
                  {autoMeta?.autoIssued && (
                    <p className={`text-xs font-medium ${PORTAL_ROLE.heading}`}>
                      Digital credential auto-issued immediately after automated clearance checks.
                    </p>
                  )}
                  {autoMeta?.clearedOffices && autoMeta.clearedOffices.length > 0 && !autoMeta.autoIssued && (
                    <p className={`text-xs font-medium ${PORTAL_ROLE.heading}`}>
                      Auto-cleared offices: {autoMeta.clearedOffices.map((o) => o.toUpperCase()).join(', ')}.
                    </p>
                  )}
                  {autoMeta?.holdReason && (
                    <p className={`text-xs font-semibold px-2.5 py-1 rounded inline-block ${PORTAL_ROLE.badgeWarning}`}>
                      Automated issuance held: {autoMeta.holdReason}
                    </p>
                  )}
                </div>
              </div>

              <div className={`rounded-xl divide-y divide-[var(--color-border-default)] text-xs overflow-hidden ${PORTAL_ROLE.cardSubtle}`}>
                <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className={PORTAL_ROLE.secondary}>Receipt No.</span>
                  <span className={`font-mono font-semibold break-all ${PORTAL_ROLE.link}`}>
                    {receipt.receiptNo}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className={PORTAL_ROLE.secondary}>Transaction ID</span>
                  <span className={`font-mono break-all ${PORTAL_ROLE.heading}`}>
                    {receipt.transactionId}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className={PORTAL_ROLE.secondary}>Gateway</span>
                  <span className={PORTAL_ROLE.body}>{receipt.gatewayName}</span>
                </div>
                <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className={PORTAL_ROLE.secondary}>Amount Paid</span>
                  <span className={`font-semibold tabular-nums ${PORTAL_ROLE.heading}`}>
                    BDT {receipt.amountBdt.toLocaleString('en-US')}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className={`w-full py-2.5 min-h-[44px] rounded-lg text-xs font-semibold cursor-pointer ${PORTAL_ROLE.btnPrimary}`}
              >
                Done &amp; Return to Dashboard
              </button>
            </div>
          ) : (
            <form onSubmit={handleConfirmPayment} className="space-y-5">
              <div className={`p-4 rounded-xl flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4 ${PORTAL_ROLE.calloutWarning}`}>
                <div className="min-w-0">
                  <p className={`text-[11px] font-semibold uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                    Payment Item
                  </p>
                  <h2
                    id="checkout-modal-title"
                    className={`font-serif text-lg font-medium mt-0.5 ${PORTAL_ROLE.heading}`}
                  >
                    {target.title}
                  </h2>
                  <p className={`text-xs mt-0.5 ${PORTAL_ROLE.body}`}>{target.subtitle}</p>
                </div>
                <div className="sm:text-right shrink-0">
                  <p className={`text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>Payable</p>
                  <p className={`font-mono text-lg font-semibold tabular-nums ${PORTAL_ROLE.heading}`}>
                    ৳{target.amountBdt.toLocaleString('en-US')}
                  </p>
                </div>
              </div>

              {enabledGateways.length === 0 ? (
                <div className={`p-4 rounded-xl text-xs font-medium ${PORTAL_ROLE.calloutWarning}`}>
                  No digital payment gateways are currently enabled by the Admin Office.
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <p className={`block text-xs font-semibold ${PORTAL_ROLE.body}`}>
                      Select Payment Channel
                    </p>
                    <div role="radiogroup" aria-label="Select Payment Channel" className="grid grid-cols-1 gap-2">
                      {enabledGateways.map((gw) => {
                        const Icon = gatewayIcon(gw.code);
                        const active = gw.code === activeGateway?.code;
                        return (
                          <button
                            key={gw.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => setSelectedCode(gw.code)}
                            className={`text-left p-3 min-h-[52px] rounded-xl border transition-all flex items-start gap-3 active:scale-[0.99] cursor-pointer ${
                              active
                                ? `${PORTAL_ROLE.rowSelected} border-[var(--color-border-brand)]`
                                : `${PORTAL_ROLE.cardSubtle} ${PORTAL_ROLE.row}`
                            }`}
                          >
                            <Icon
                              className={`w-4 h-4 mt-0.5 shrink-0 ${
                                active ? PORTAL_ROLE.iconBrand : PORTAL_ROLE.secondary
                              }`}
                            />
                            <div className="min-w-0">
                              <p className={`text-xs font-semibold ${PORTAL_ROLE.heading}`}>{gw.name}</p>
                              <p className={`text-[11px] mt-0.5 ${PORTAL_ROLE.secondary}`}>{gw.instructions}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {activeGateway?.code === 'BANGLA_QR' && !useManualRef && (
                    <div className={`p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center gap-4 ${PORTAL_ROLE.calloutMetric}`}>
                      <VerificationQrSvg
                        seed={`PUST-BQR-${target.targetType}-${target.targetId || target.amountBdt}`}
                        size={76}
                      />
                      <div className="text-xs space-y-1 min-w-0">
                        <p className={`font-semibold ${PORTAL_ROLE.heading}`}>
                          Scan Merchant QR via Bangla QR
                        </p>
                        <p className={`break-all ${PORTAL_ROLE.body}`}>
                          Merchant ID: <span className="font-mono font-semibold">PUST.GOV.BD.FIN</span>
                        </p>
                        <p className={`text-[11px] ${PORTAL_ROLE.secondary}`}>
                          Click &ldquo;Pay &amp; Generate Receipt&rdquo; after confirming in your app.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor={useManualRef ? 'checkout-manual-ref' : 'checkout-account-mask'}
                        className={`text-xs font-medium ${PORTAL_ROLE.body}`}
                      >
                        {useManualRef
                          ? 'Pre-Paid Bank / MFS Transaction ID'
                          : 'Account / Wallet Reference (optional)'}
                      </label>
                      <button
                        type="button"
                        onClick={() => setUseManualRef(!useManualRef)}
                        className={`min-h-[44px] sm:min-h-0 inline-flex items-center px-2 -mr-2 sm:mr-0 sm:px-0 rounded-lg text-[11px] font-semibold cursor-pointer ${PORTAL_ROLE.link}`}
                      >
                        {useManualRef ? 'Use Instant Checkout' : 'Have Existing TXN Ref?'}
                      </button>
                    </div>

                    {useManualRef ? (
                      <input
                        id="checkout-manual-ref"
                        value={manualRef}
                        onChange={(e) => setManualRef(e.target.value)}
                        placeholder="e.g. TXN-902184 or Bank Scroll Ref"
                        required
                        className={`w-full px-3.5 py-2.5 text-sm font-mono rounded-lg ${PORTAL_ROLE.input}`}
                      />
                    ) : (
                      <input
                        id="checkout-account-mask"
                        value={accountMask}
                        onChange={(e) => setAccountMask(e.target.value)}
                        placeholder={
                          activeGateway?.code === 'MFS'
                            ? 'Wallet e.g. 017••••1234'
                            : 'Card / Account last 4 digits (optional)'
                        }
                        className={`w-full px-3.5 py-2.5 text-sm rounded-lg ${PORTAL_ROLE.input}`}
                      />
                    )}
                  </div>
                </>
              )}

              {error && (
                <p className={`text-xs rounded-lg px-3 py-2 font-medium ${PORTAL_ROLE.calloutDanger}`}>
                  {error}
                </p>
              )}

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center sm:justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className={`min-h-[44px] sm:min-h-[40px] px-4 py-2 text-xs font-medium rounded-xl sm:rounded-lg active:scale-95 transition-transform cursor-pointer ${PORTAL_ROLE.btnNeutral}`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing || enabledGateways.length === 0}
                  className={`min-h-[44px] sm:min-h-[40px] inline-flex items-center justify-center gap-2 px-5 py-2 text-xs font-semibold rounded-xl sm:rounded-lg active:scale-95 transition-transform cursor-pointer ${PORTAL_ROLE.btnPrimary}`}
                >
                  {processing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Receipt className="w-3.5 h-3.5" />
                  )}
                  {processing ? 'Processing...' : `Pay BDT ${target.amountBdt.toLocaleString('en-US')}`}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
