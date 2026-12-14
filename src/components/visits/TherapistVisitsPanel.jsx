"use client";

import { useState } from "react";
import { MdAdd, MdEditNote, MdWarning, MdMoreTime, MdAssignmentTurnedIn } from "react-icons/md";
import { BOOKING_STATUS, SESSION_STATUS, VISIT_STATUS, VISIT_EXTENSION_STATUS, VISIT_EXTENSION_DAYS } from "@/lib/constants";
import { visitsApi } from "@/services/visit.api";
import { useBookingVisits, useInvalidateVisits } from "@/hooks/useVisits";
import { showToast } from "@/lib/toast";
import { LogVisitModal } from "./LogVisitModal";
import { VisitAgencyAttachmentLink } from "./VisitActionModals";
import { VisitStatusBadge, RemainingTimeBadge } from "./VisitStatusBadge";
import { VisitProgress } from "./VisitProgress";
import { apiErrorMessage, correctionReasonLabel, formatVisitDate, formatVisitDateTime } from "./visitUtils";

const LOGGABLE_BOOKING_STATUSES = [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.IN_PROGRESS];
const LOGGABLE_SESSION_STATUSES = [SESSION_STATUS.SCHEDULED, SESSION_STATUS.PENDING_SCHEDULE];

function ExtensionRequestBanner({ visit, onRespond, responding }) {
    return (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="flex items-start gap-2">
                <MdMoreTime className="text-blue-600 text-lg shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-blue-900">Agency requested +{VISIT_EXTENSION_DAYS} days to review</p>
                    {visit.extensionReason && <p className="text-xs text-blue-800 mt-0.5">&ldquo;{visit.extensionReason}&rdquo;</p>}
                    <VisitAgencyAttachmentLink visit={visit} className="mt-1 text-blue-800" />
                    <p className="text-xs text-blue-700 mt-0.5">If you approve, payment releases up to {VISIT_EXTENSION_DAYS} days later.</p>
                </div>
            </div>
            <div className="flex gap-2 mt-2 ml-7">
                <button onClick={() => onRespond("APPROVE")} disabled={responding} className="text-xs font-bold text-white bg-primary px-3 py-1.5 rounded-lg disabled:opacity-50">
                    Approve
                </button>
                <button onClick={() => onRespond("DENY")} disabled={responding} className="text-xs font-bold text-text-main border border-border-light px-3 py-1.5 rounded-lg disabled:opacity-50">
                    Deny
                </button>
            </div>
        </div>
    );
}

function TherapistVisitCard({ visit, onEdit, onRespondExtension, responding }) {
    const needsCorrection = visit.verificationStatus === VISIT_STATUS.NEEDS_CORRECTION;
    const isPending = visit.verificationStatus === VISIT_STATUS.PENDING;
    return (
        <div className={`rounded-xl border p-4 space-y-3 ${needsCorrection ? "border-red-200" : "border-border-light"}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                    <p className="text-sm font-bold text-text-main">
                        {visit.session?.sessionNumber ? `Visit ${visit.session.sessionNumber} · ` : ""}{visit.visitType}
                    </p>
                    <p className="text-xs text-text-muted mt-0.5">
                        {formatVisitDate(visit.actualVisitDate)} · {visit.durationMinutes} min
                        {visit.emrReferenceId && <> · EMR {visit.emrReferenceId}</>}
                        {visit.document?.fileName && <> · {visit.document.fileName}</>}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                    {isPending && <RemainingTimeBadge remainingMs={visit.remainingMs} remainingLabel={visit.remainingLabel} />}
                    <VisitStatusBadge status={visit.verificationStatus} role="therapist" />
                </div>
            </div>

            <VisitProgress status={visit.verificationStatus} />

            {needsCorrection && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                    <div className="flex items-start gap-2">
                        <MdWarning className="text-red-600 text-lg shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-red-900">Correction requested: {correctionReasonLabel(visit.correctionReason)}</p>
                            {visit.correctionNotes && <p className="text-xs text-red-800 mt-0.5">{visit.correctionNotes}</p>}
                            <VisitAgencyAttachmentLink visit={visit} className="mt-1 text-red-800" />
                            <p className="text-xs text-red-700 mt-0.5">Payment is on hold until you update and resubmit this visit.</p>
                        </div>
                    </div>
                    <button onClick={() => onEdit(visit)} className="mt-2 ml-7 flex items-center gap-1 text-xs font-bold text-white bg-red-600 hover:bg-red-700 px-3 py-1.5 rounded-lg">
                        <MdEditNote className="text-base" /> Edit Visit
                    </button>
                </div>
            )}

            {isPending && visit.extensionStatus === VISIT_EXTENSION_STATUS.PENDING && (
                <ExtensionRequestBanner visit={visit} responding={responding} onRespond={(r) => onRespondExtension(visit, r)} />
            )}

            {isPending && (
                <p className="text-xs text-text-muted">
                    Payment releases when the agency approves, or automatically on {formatVisitDateTime(visit.reviewDeadline)}.
                </p>
            )}
        </div>
    );
}

/**
 * Therapist-side "Visit Logs" section on the booking detail page. Replaces the
 * old "Mark Session as Complete" action: lists every visit log on the booking
 * and opens the Log Visit form (also for "Add another visit" and corrections).
 *
 * `logSessionId` / `onLogSessionIdChange` let the page open the form for a
 * specific session (e.g. from the multi-session list).
 *
 * @param {{ booking: object, logSessionId: string|null, onLogSessionIdChange: (id: string|null) => void,
 *           onVisitSaved?: () => Promise<void>|void }} props
 */
export default function TherapistVisitsPanel({ booking, logSessionId, onLogSessionIdChange, onVisitSaved }) {
    const { visits, loading } = useBookingVisits(booking.id);
    const invalidate = useInvalidateVisits();
    const [editVisit, setEditVisit] = useState(null);
    const [responding, setResponding] = useState(false);

    const loggedSessionIds = new Set(visits.map((v) => v.sessionId));
    const openSessions = (booking.sessions ?? []).filter(
        (s) => LOGGABLE_SESSION_STATUSES.includes(s.status) && !loggedSessionIds.has(s.id)
    );
    const canLog = LOGGABLE_BOOKING_STATUSES.includes(booking.status) && openSessions.length > 0;
    const isModalOpen = !!logSessionId || !!editVisit;

    if (!loading && visits.length === 0 && !canLog) return null;

    const closeModal = () => {
        setEditVisit(null);
        onLogSessionIdChange(null);
    };

    const handleSaved = async (saved) => {
        const wasEdit = !!editVisit;
        closeModal();
        showToast.success(
            wasEdit
                ? `Visit resubmitted. The agency has ${saved.remainingLabel ?? "a few days"} to review.`
                : `Visit submitted for agency verification. Review time remaining: ${saved.remainingLabel ?? "3 business days"}.`
        );
        await invalidate(booking.id);
        await onVisitSaved?.();
    };

    const handleRespondExtension = async (visit, response) => {
        setResponding(true);
        try {
            await visitsApi.respondToExtension(visit.id, response);
            showToast.success(response === "APPROVE" ? `Extension approved — deadline moved ${VISIT_EXTENSION_DAYS} days.` : "Extension denied. The original deadline stands.");
            await invalidate(booking.id);
        } catch (err) {
            showToast.error(apiErrorMessage(err, "Couldn't respond to the extension request."));
        } finally {
            setResponding(false);
        }
    };

    return (
        <section className="bg-card-light border border-border-light rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <MdAssignmentTurnedIn className="text-primary text-xl" />
                    <h3 className="text-base font-bold text-text-main">Visit Logs</h3>
                </div>
                {canLog && (
                    <button
                        onClick={() => onLogSessionIdChange(openSessions[0].id)}
                        className="flex items-center gap-1 bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg text-sm font-bold transition-colors"
                    >
                        <MdAdd className="text-lg" /> {visits.length ? "Add another visit" : "Log Visit"}
                    </button>
                )}
            </div>

            {loading ? (
                <p className="text-sm text-text-muted">Loading visits…</p>
            ) : visits.length === 0 ? (
                <p className="text-sm text-text-muted">
                    After each appointment, log the visit here. The agency verifies it against their EMR and your payment is released.
                </p>
            ) : (
                <div className="space-y-3">
                    {visits.map((v) => (
                        <TherapistVisitCard key={v.id} visit={v} onEdit={setEditVisit} onRespondExtension={handleRespondExtension} responding={responding} />
                    ))}
                </div>
            )}

            <LogVisitModal
                isOpen={isModalOpen}
                onClose={closeModal}
                bookingId={booking.id}
                openSessions={openSessions}
                defaultSessionId={logSessionId}
                defaultVisitType={booking.visitType ?? booking.visitTypeRef?.name}
                visit={editVisit}
                onSaved={handleSaved}
            />
        </section>
    );
}
