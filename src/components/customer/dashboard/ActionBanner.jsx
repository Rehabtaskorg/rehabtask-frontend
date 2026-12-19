"use client";

import Link from "next/link";
import { MdFactCheck, MdArrowForward } from "react-icons/md";
import { useCustomerUser } from "@/contexts/CustomerUserContext";
import { useAgencyVisits } from "@/hooks/useVisits";
import { CUSTOMER_TYPES, VISIT_STATUS } from "@/lib/constants";

/**
 * Dashboard call-to-action banner for visits awaiting the agency's verification.
 * Renders nothing when there are no pending visits.
 *
 * @param {Object} props
 * @param {number} props.pendingCount - Visits awaiting verification.
 * @param {string} [props.href="/customer/visit-verification"] - Verification page link.
 */
export function ActionBanner({ pendingCount, href = "/customer/visit-verification" }) {
    if (!pendingCount) return null;

    return (
        <div className="flex items-center justify-between gap-3 p-4 border border-primary/30 bg-primary/5 rounded-xl">
            <div className="flex items-center gap-3">
                <MdFactCheck className="text-primary text-xl shrink-0" />
                <div className="text-sm">
                    <span className="font-bold text-text-main">
                        {pendingCount} visit{pendingCount !== 1 ? "s" : ""} waiting for your verification
                    </span>
                    <span className="text-text-muted ml-1">Review and verify to release payment.</span>
                </div>
            </div>
            <Link
                href={href}
                className="inline-flex items-center gap-1 text-primary text-sm font-bold hover:gap-2 transition-all shrink-0"
            >
                Go to Verification <MdArrowForward className="text-sm" />
            </Link>
        </div>
    );
}

/**
 * Agency-only: pulls the pending-verification count and renders the ActionBanner.
 * Renders nothing for non-agency customers (the agency visits query only fires here).
 */
export function AgencyVerificationBanner() {
    const { customerType } = useCustomerUser();
    const isAgency = customerType === CUSTOMER_TYPES.AGENCY;

    if (!isAgency) return null;
    return <AgencyVerificationBannerInner />;
}

function AgencyVerificationBannerInner() {
    const { counts } = useAgencyVisits();
    return <ActionBanner pendingCount={counts[VISIT_STATUS.PENDING] ?? 0} />;
}
