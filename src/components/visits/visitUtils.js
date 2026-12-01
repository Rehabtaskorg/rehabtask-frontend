import { VISIT_STATUS, VISIT_CORRECTION_REASONS } from "@/lib/constants";

/** Display metadata per verification status (both roles). */
export const VISIT_STATUS_META = {
    [VISIT_STATUS.PENDING]: {
        therapistLabel: "Awaiting Agency Verification",
        agencyLabel: "Pending Review",
        className: "bg-amber-50 text-amber-700 border-amber-200",
    },
    [VISIT_STATUS.NEEDS_CORRECTION]: {
        therapistLabel: "Correction Requested",
        agencyLabel: "Correction Requested",
        className: "bg-red-50 text-red-700 border-red-200",
    },
    [VISIT_STATUS.APPROVED]: {
        therapistLabel: "Approved · Paid",
        agencyLabel: "Approved",
        className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    [VISIT_STATUS.AUTO_RELEASED]: {
        therapistLabel: "Auto-released · Paid",
        agencyLabel: "Auto-released",
        className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    [VISIT_STATUS.CANCELLED]: {
        therapistLabel: "Cancelled",
        agencyLabel: "Cancelled",
        className: "bg-slate-100 text-slate-600 border-slate-200",
    },
};

export const correctionReasonLabel = (value) =>
    VISIT_CORRECTION_REASONS.find((r) => r.value === value)?.label ?? value ?? "";

export const formatVisitDate = (value) =>
    value ? new Date(value).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : "—";

export const formatVisitDateTime = (value) =>
    value ? new Date(value).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) : "—";

/** Whole-day difference between actual and expected visit dates (local calendar). */
export const dayDifference = (actual, expected) => {
    if (!actual || !expected) return null;
    const a = new Date(actual);
    const e = new Date(expected);
    const toDay = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    return Math.round((toDay(a) - toDay(e)) / 86400000);
};

/** Urgency tone for the remaining-time badge. */
export const remainingTone = (remainingMs) => {
    if (remainingMs == null) return "neutral";
    if (remainingMs <= 0) return "overdue";
    if (remainingMs <= 24 * 3600 * 1000) return "urgent";
    return "ok";
};

/** Best human-readable message from an API error. */
export const apiErrorMessage = (err, fallback) => {
    const data = err?.response?.data;
    if (data?.errors?.length) return data.errors.map((e) => e.message).join(" · ");
    return data?.message || fallback;
};

/** Visits indexed by session id, used to hide legacy session controls. */
export const visitsBySession = (visits) => new Map(visits.map((v) => [v.sessionId, v]));
