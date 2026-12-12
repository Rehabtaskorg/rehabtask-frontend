import { MdSchedule } from "react-icons/md";
import { VISIT_STATUS_META, remainingTone } from "./visitUtils";

/**
 * @param {{ status: string, role: "therapist"|"agency" }} props
 */
export function VisitStatusBadge({ status, role }) {
    const meta = VISIT_STATUS_META[status];
    if (!meta) return null;
    return (
        <span className={`inline-flex items-center text-[11px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap ${meta.className}`}>
            {role === "therapist" ? meta.therapistLabel : meta.agencyLabel}
        </span>
    );
}

const TONE_CLASSES = {
    ok: "bg-emerald-50 text-emerald-700 border-emerald-200",
    urgent: "bg-amber-50 text-amber-800 border-amber-300",
    overdue: "bg-red-50 text-red-700 border-red-200",
    neutral: "bg-slate-50 text-slate-600 border-slate-200",
};

/**
 * Remaining review time pill ("2 days 4 hours left").
 *
 * @param {{ remainingMs: number|null, remainingLabel: string|null }} props
 */
export function RemainingTimeBadge({ remainingMs, remainingLabel }) {
    if (!remainingLabel) return null;
    const tone = remainingTone(remainingMs);
    return (
        <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap ${TONE_CLASSES[tone]}`}>
            <MdSchedule className="text-sm" />
            {tone === "overdue" ? "Releasing now" : `${remainingLabel} left`}
        </span>
    );
}
