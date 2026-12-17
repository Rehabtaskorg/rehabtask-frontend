"use client";

import { useState } from "react";
import { MdInfoOutline } from "react-icons/md";
import { formatCurrency } from "@/utils/messages";

/**
 * @param {Object} props
 * @param {number} props.subtotal
 * @param {number} props.serviceFee
 * @param {number} props.feeRatePercent
 * @param {number} props.total
 * @param {number} [props.perSessionRate]
 * @param {number} [props.sessionCount]
 * @param {boolean} [props.isEstimate]
 */
export function PriceBreakdown({ subtotal, serviceFee, feeRatePercent, total, perSessionRate, sessionCount, isEstimate = false }) {
    const [showTip, setShowTip] = useState(false);
    const hasPerSession = perSessionRate != null && sessionCount != null && sessionCount > 1;

    return (
        <div className="rounded-xl border border-border-light bg-muted-light p-4 space-y-2">
            <div className="flex items-start justify-between text-sm">
                <span className="text-text-muted">
                    Therapist rate
                    {hasPerSession && (
                        <span className="block text-xs text-text-muted">
                            {formatCurrency(perSessionRate)}/session &times; {sessionCount} sessions
                        </span>
                    )}
                </span>
                <span className="font-semibold text-text-main tabular-nums">{formatCurrency(subtotal)}</span>
            </div>

            <div className="flex items-start justify-between text-sm">
                <span className="flex items-center gap-1 text-text-muted">
                    Platform service fee{feeRatePercent != null ? ` (${feeRatePercent}%)` : ""}
                    <span className="relative inline-flex">
                        <button
                            type="button"
                            aria-label="What is the platform service fee?"
                            onClick={() => setShowTip((v) => !v)}
                            onBlur={() => setShowTip(false)}
                            className="text-text-muted hover:text-text-main focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-full"
                        >
                            <MdInfoOutline className="text-sm" />
                        </button>
                        {showTip && (
                            <span role="tooltip" className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 w-56 rounded-md bg-slate-800 px-2.5 py-1.5 text-xs text-white z-10">
                                Supports secure escrow payments, verified therapists, and customer support. This is separate from your therapist&apos;s rate.
                            </span>
                        )}
                    </span>
                </span>
                <span className="font-semibold text-text-main tabular-nums">{formatCurrency(serviceFee)}</span>
            </div>

            <div className="flex items-center justify-between border-t border-border-light pt-2">
                <span className="text-sm font-bold text-text-main">{isEstimate ? "Estimated total" : "Total"}</span>
                <span className="text-lg font-black text-primary tabular-nums">{formatCurrency(total)}</span>
            </div>

            {isEstimate && (
                <p className="text-[11px] text-text-muted">Final amount is confirmed at payment.</p>
            )}
        </div>
    );
}
