"use client";

import { MdPayments, MdLock, MdCheckCircle, MdError, MdRefresh, MdArrowForward } from "react-icons/md";
import { formatCurrency } from "@/utils/messages";
import { computePaymentView } from "@/lib/paymentView";
import { PAYMENT_STATUS } from "@/lib/constants";
import { PAYABLE_BOOKING_STATUSES, isPendingPaymentExpired } from "@/lib/bookingPayment";

// Labels are role-aware. Therapists see accounting terms (they map to the
// earnings dashboard); customers see plain-language status of their money.
const PAYMENT_STATUS_CONFIG = {
    intent_created: {
        icon: MdRefresh,
        color: "text-amber-600 ",
        bg: "bg-amber-50 ",
        label: { therapist: "Processing", customer: "Processing" },
    },
    escrowed: {
        icon: MdLock,
        color: "text-blue-600 ",
        bg: "bg-blue-50 ",
        label: { therapist: "Held in Escrow", customer: "Payment Secured" },
    },
    partially_released: {
        icon: MdLock,
        color: "text-orange-600 ",
        bg: "bg-orange-50 ",
        label: { therapist: "Partially Released", customer: "Payment Active" },
    },
    released: {
        icon: MdCheckCircle,
        color: "text-emerald-600 ",
        bg: "bg-emerald-50 ",
        label: { therapist: "Released", customer: "Payment Complete" },
    },
    refunded: {
        icon: MdRefresh,
        color: "text-slate-600 ",
        bg: "bg-slate-50 ",
        label: { therapist: "Credited", customer: "Credited" },
    },
    failed: {
        icon: MdError,
        color: "text-red-600 ",
        bg: "bg-red-50 ",
        label: { therapist: "Failed", customer: "Payment Failed" },
    },
}

export default function PaymentSummaryCard({ booking, role, onAction }) {
    if (!booking) return null;

    const payment = booking.payment;
    const sessions = booking.sessions || [];
    const isCustomer = role === "customer";
    const isTherapist = role === "therapist";

    const v = computePaymentView(booking);
    const isMultiSession = v.visits.total > 1;
    const scopeDiscount = v.subtotal - v.effectiveSubtotal;

    // For finalized bookings show what actually released, not the full plan payout.
    const platformFee = v.isFinalized && v.hasPayment ? v.releasedCommission : v.effectiveCommission;
    const payout = v.isFinalized && v.hasPayment ? v.released : v.effectivePayout;

    const paymentConfig = payment ? PAYMENT_STATUS_CONFIG[v.effectiveStatus] : null;
    const PaymentIcon = paymentConfig?.icon || MdPayments;

    const scopeLabel = () => {
        const parts = [];
        if (v.visits.missedOrCancelled > 0) {
            parts.push(`${v.visits.missedOrCancelled} ${sessions.some(s => s.status === "missed") ? "missed" : "cancelled"}`);
        }
        if (v.visits.attempted > 0) parts.push(`${v.visits.attempted} attempted`);
        const count = v.visits.missedOrCancelled + v.visits.attempted;
        return `${parts.join(" + ")} visit${count > 1 ? "s" : ""}`;
    };

    // Determine CTA — only "Pay Now" lives here. Mark Complete and Confirm Completion
    // are in the main content area where their confirmation dialogs appear.
    let ctaLabel = null;
    let ctaAction = null;
    let ctaColor = "bg-primary hover:bg-primary/90";

    if (
        isCustomer &&
        PAYABLE_BOOKING_STATUSES.includes(booking.status) &&
        !isPendingPaymentExpired(booking) &&
        (!payment || payment.status === PAYMENT_STATUS.FAILED)
    ) {
        ctaLabel = payment?.status === PAYMENT_STATUS.FAILED ? "Retry Payment" : "Pay Now";
        ctaAction = "proceed_payment";
        if (payment?.status === PAYMENT_STATUS.FAILED) ctaColor = "bg-red-600 hover:bg-red-700";
    }

    return (
        <div className="bg-card-light  border border-border-light  rounded-xl shadow-sm overflow-hidden">
            {/* Header */}
            <div className="px-5 py-4 border-b border-border-light ">
                <div className="flex items-center gap-2">
                    <MdPayments className="text-primary text-lg" />
                    <h3 className="text-sm font-bold text-text-main ">
                        Payment Summary
                    </h3>
                </div>
            </div>

            {/* Body */}
            <div className="p-5 space-y-3">
                {/* Rate */}
                {isMultiSession ? (
                    <>
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-text-muted ">Rate per Visit</span>
                            <span className="text-sm font-medium text-text-main ">
                                {formatCurrency(v.perVisitRate)} × {v.visits.total} visits
                            </span>
                        </div>
                        {isCustomer && v.serviceFee != null && (
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-text-muted ">
                                    Platform service fee{v.serviceFeeRatePercent != null ? ` (${v.serviceFeeRatePercent}%)` : ""}
                                </span>
                                <span className="text-sm font-medium text-text-main ">
                                    {formatCurrency(v.serviceFee)}
                                </span>
                            </div>
                        )}
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-text-main ">Total Amount</span>
                            <span className="text-sm font-bold text-text-main ">
                                {formatCurrency(v.total)}
                            </span>
                        </div>
                        {v.hasReducedScope && (
                            <div className="flex items-center justify-between text-xs text-text-muted ">
                                <span>{scopeLabel()}</span>
                                <span>-{formatCurrency(scopeDiscount)}</span>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="flex items-center justify-between">
                        <span className="text-sm text-text-muted ">Visit Rate</span>
                        <span className="text-sm font-semibold text-text-main ">
                            {formatCurrency(v.perVisitRate)}
                        </span>
                    </div>
                )}

                {/* Therapist view: show fee breakdown */}
                {isTherapist && payment && (
                    <>
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-text-muted ">Platform Fee</span>
                            <span className="text-sm font-medium text-red-500 ">
                                -{formatCurrency(platformFee)}
                            </span>
                        </div>
                        <div className="border-t border-border-light  pt-3">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-semibold text-text-main ">
                                    {v.hasReducedScope ? "Max Earnings" : "Your Earnings"}
                                </span>
                                <span className="text-lg font-bold text-emerald-600 ">
                                    {formatCurrency(payout)}
                                </span>
                            </div>
                            {v.hasReducedScope && (
                                <p className="text-[11px] text-text-muted  mt-0.5">
                                    Adjusted for {scopeLabel()}
                                </p>
                            )}
                            {v.isPartiallyReleased && (
                                <div className="mt-2 bg-orange-50  border border-orange-200  rounded-lg px-3 py-2">
                                    <p className="text-xs font-medium text-orange-700 ">
                                        Released so far: {formatCurrency(v.released)} of {formatCurrency(payout)}
                                    </p>
                                    <p className="text-xs text-orange-600  mt-0.5">
                                        Remaining {formatCurrency(Math.max(0, payout - v.released))} held in escrow
                                    </p>
                                </div>
                            )}
                        </div>
                    </>
                )}
                {isTherapist && !payment && (
                    <div className="border-t border-border-light  pt-3">
                        <p className="text-xs text-text-muted ">
                            Commission applied at payment
                        </p>
                    </div>
                )}

                {/* Customer view: total */}
                {isCustomer && !isMultiSession && (
                    <div className="border-t border-border-light  pt-3 space-y-2">
                        {v.serviceFee != null && (
                            <>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-text-muted ">Therapist rate</span>
                                    <span className="text-sm font-medium text-text-main ">
                                        {formatCurrency(v.subtotal)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-text-muted ">
                                        Platform service fee{v.serviceFeeRatePercent != null ? ` (${v.serviceFeeRatePercent}%)` : ""}
                                    </span>
                                    <span className="text-sm font-medium text-text-main ">
                                        {formatCurrency(v.serviceFee)}
                                    </span>
                                </div>
                            </>
                        )}
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-text-main ">Total</span>
                            <span className="text-lg font-bold text-primary ">
                                {formatCurrency(v.total)}
                            </span>
                        </div>
                    </div>
                )}

                {/* Payment status */}
                {paymentConfig && (
                    <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${paymentConfig.bg}`}>
                        <PaymentIcon className={`text-base ${paymentConfig.color}`} />
                        <span className={`text-xs font-semibold ${paymentConfig.color}`}>
                            {paymentConfig.label?.[role] || paymentConfig.label?.therapist || "—"}
                        </span>
                    </div>
                )}
            </div>

            {/* CTA */}
            {ctaLabel && onAction && (
                <div className="px-5 pb-5">
                    <button
                        onClick={() => onAction(ctaAction)}
                        className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold text-white transition-colors ${ctaColor}`}
                    >
                        <MdArrowForward className="text-base" />
                        {ctaLabel}
                    </button>
                </div>
            )}
        </div>
    );
}