import { MdCheck } from "react-icons/md";
import { VISIT_STATUS } from "@/lib/constants";

const STEPS = ["Submitted", "Agency Review", "Confirmed", "Payment Released"];

const activeStep = (status) => {
    switch (status) {
        case VISIT_STATUS.APPROVED:
        case VISIT_STATUS.AUTO_RELEASED:
            return 4;
        case VISIT_STATUS.PENDING:
        case VISIT_STATUS.NEEDS_CORRECTION:
            return 1;
        default:
            return 0;
    }
};

/**
 * Compact status progression shown on both the therapist and agency side:
 * Submitted → Agency Review → Confirmed → Payment Released.
 *
 * @param {{ status: string }} props
 */
export function VisitProgress({ status }) {
    if (status === VISIT_STATUS.CANCELLED) return null;
    const done = activeStep(status);
    const isCorrection = status === VISIT_STATUS.NEEDS_CORRECTION;
    return (
        <ol className="flex items-center gap-1 w-full" aria-label="Visit verification progress">
            {STEPS.map((label, i) => {
                const complete = i < done;
                const current = i === done && done < STEPS.length;
                const warn = current && isCorrection;
                return (
                    <li key={label} className="flex-1 min-w-0">
                        <div
                            className={`h-1.5 rounded-full ${complete ? "bg-emerald-500" : warn ? "bg-red-400" : current ? "bg-amber-400" : "bg-slate-200"}`}
                        />
                        <p className={`mt-1 text-[10px] font-semibold truncate flex items-center gap-0.5 ${complete ? "text-emerald-700" : current ? "text-text-main" : "text-text-muted"}`}>
                            {complete && <MdCheck className="shrink-0" />}
                            {warn ? "Correction" : label}
                        </p>
                    </li>
                );
            })}
        </ol>
    );
}
