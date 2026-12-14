"use client";

import { useState } from "react";
import Link from "next/link";
import {
    MdPerson, MdCalendarToday, MdDescription, MdCheck, MdEditNote, MdMoreTime,
    MdSchedule, MdVerifiedUser, MdHistory, MdLocationOn, MdExpandMore, MdExpandLess,
    MdAttachFile, MdOpenInNew, MdMedicalServices,
} from "react-icons/md";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { VISIT_STATUS, VISIT_EXTENSION_STATUS, VISIT_EXTENSION_DAYS, VISIT_MAX_EXTENSIONS } from "@/lib/constants";
import { visitsApi } from "@/services/visit.api";
import { showToast } from "@/lib/toast";
import { VisitAgencyAttachmentLink } from "./VisitActionModals";
import { VisitStatusBadge } from "./VisitStatusBadge";
import { VisitProgress } from "./VisitProgress";
import {
    apiErrorMessage, correctionReasonLabel, dayDifference, formatVisitDate, formatVisitDateTime, remainingTone,
} from "./visitUtils";

const AUDIT_LABELS = {
    VISIT_SUBMITTED: "Visit submitted",
    VISIT_RESUBMITTED: "Corrected visit resubmitted",
    VISIT_APPROVED: "Approved",
    CORRECTION_REQUESTED: "Correction requested",
    EXTENSION_REQUESTED: "Extension requested",
    EXTENSION_APPROVED: "Extension approved",
    EXTENSION_DENIED: "Extension denied",
    VISIT_AUTO_RELEASED: "Auto-released (deadline passed)",
    VISIT_CANCELLED: "Cancelled (booking cancelled)",
    PAYOUT_RELEASED: "Payment released to therapist",
    PAYOUT_FAILED: "Payout pending retry",
};

function InfoRow({ icon: Icon, label, children }) {
    return (
        <div className="flex items-start gap-3 py-2.5 border-b border-border-light">
            <div className="w-9 h-9 rounded-full bg-primary/5 flex items-center justify-center shrink-0">
                <Icon className="text-primary text-lg" />
            </div>
            <div className="min-w-0">
                <p className="text-xs text-text-muted">{label}</p>
                <div className="text-sm font-semibold text-text-main break-words">{children}</div>
            </div>
        </div>
    );
}

function ComparisonCard({ visit }) {
    const diff = dayDifference(visit.actualVisitDate, visit.expectedVisitDate);
    const bookedType = visit.booking?.visitType ?? visit.session?.visitTitle ?? null;
    const rows = [
        { label: "Visit date", expected: formatVisitDate(visit.expectedVisitDate), actual: formatVisitDate(visit.actualVisitDate), mismatch: diff !== null && diff !== 0 },
        { label: "Visit type", expected: bookedType ?? "—", actual: visit.visitType, mismatch: false },
        { label: "Duration", expected: "—", actual: `${visit.durationMinutes} min`, mismatch: false },
    ];
    return (
        <div className="rounded-xl border border-border-light overflow-hidden">
            <div className="grid grid-cols-3 bg-muted-light text-[11px] font-bold uppercase tracking-wide text-text-muted">
                <span className="px-3 py-2" />
                <span className="px-3 py-2">Expected</span>
                <span className="px-3 py-2">Logged</span>
            </div>
            {rows.map((r) => (
                <div key={r.label} className="grid grid-cols-3 text-sm border-t border-border-light">
                    <span className="px-3 py-2 text-text-muted">{r.label}</span>
                    <span className="px-3 py-2 text-text-main">{r.expected}</span>
                    <span className={`px-3 py-2 font-semibold ${r.mismatch ? "text-amber-700" : "text-text-main"}`}>{r.actual}</span>
                </div>
            ))}
            {diff !== null && diff !== 0 && (
                <p className="px-3 py-2 text-xs bg-amber-50 text-amber-800 border-t border-amber-200">
                    Logged {Math.abs(diff)} day{Math.abs(diff) === 1 ? "" : "s"} {diff > 0 ? "after" : "before"} the expected date.
                </p>
            )}
        </div>
    );
}

function DeadlineBox({ visit }) {
    const tone = remainingTone(visit.remainingMs);
    const cls = tone === "urgent" || tone === "overdue" ? "bg-amber-50 border-amber-300 text-amber-900" : "bg-emerald-50 border-emerald-200 text-emerald-900";
    return (
        <div className={`flex flex-wrap items-center gap-3 rounded-xl border p-4 ${cls}`}>
            <MdSchedule className="text-3xl shrink-0" />
            <div className="flex-1 min-w-[180px]">
                <p className="font-bold text-base">{tone === "overdue" ? "Deadline passed — releasing automatically" : `${visit.remainingLabel} left to confirm`}</p>
                <p className="text-xs opacity-80">Confirm by {formatVisitDateTime(visit.reviewDeadline)}. Payment auto-releases after that.</p>
            </div>
            {visit.extensionStatus === VISIT_EXTENSION_STATUS.PENDING && (
                <span className="text-xs font-bold bg-white/70 border border-current/20 px-2 py-1 rounded-full">Extension request pending</span>
            )}
        </div>
    );
}

function VisitDocumentLink({ visit }) {
    const [opening, setOpening] = useState(false);
    if (!visit.document?.fileName && !visit.notes) return null;

    const openDocument = async () => {
        setOpening(true);
        try {
            const res = await visitsApi.getVisitDocument(visit.id);
            const url = res.data.data.url;
            window.open(url, "_blank", "noopener,noreferrer");
        } catch (err) {
            showToast.error(apiErrorMessage(err, "Couldn't open the visit document."));
        } finally {
            setOpening(false);
        }
    };

    return (
        <div className="rounded-xl bg-muted-light p-3 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wide text-text-muted">Visit document</p>
            {visit.document?.fileName ? (
                <button
                    type="button"
                    onClick={openDocument}
                    disabled={opening}
                    className="flex items-center gap-2 text-sm font-semibold text-primary hover:underline disabled:opacity-50"
                >
                    <MdAttachFile className="text-lg shrink-0" />
                    <span className="truncate">{visit.document.fileName}</span>
                    <MdOpenInNew className="text-base shrink-0" />
                    {opening ? <span className="text-xs font-normal text-text-muted">Opening…</span> : null}
                </button>
            ) : (
                <p className="text-sm text-text-main whitespace-pre-wrap">{visit.notes}</p>
            )}
        </div>
    );
}

function History({ logs }) {
    const [open, setOpen] = useState(false);
    if (!logs?.length) return null;
    return (
        <div>
            <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-1 text-xs font-bold text-text-muted hover:text-text-main">
                <MdHistory /> History ({logs.length}) {open ? <MdExpandLess /> : <MdExpandMore />}
            </button>
            {open && (
                <ol className="mt-2 space-y-1.5 border-l-2 border-border-light pl-3">
                    {logs.map((log) => (
                        <li key={log.id} className="text-xs">
                            <span className="font-semibold text-text-main">{AUDIT_LABELS[log.action] ?? log.action}</span>
                            <span className="text-text-muted"> · {formatVisitDateTime(log.createdAt)} · {log.actorRole}</span>
                            {log.details?.reason && <span className="text-text-muted"> · {correctionReasonLabel(log.details.reason)}</span>}
                        </li>
                    ))}
                </ol>
            )}
        </div>
    );
}

/**
 * Agency verification card for one visit log: summary, expected-vs-logged
 * comparison, remaining time and the Approve / Correction / Extension actions.
 *
 * @param {{ visit: object, highlighted?: boolean, busy?: boolean,
 *           onApprove: (visit: object) => Promise<void>, onRequestCorrection: (visit: object) => void,
 *           onRequestExtension: (visit: object) => void }} props
 */
export default function AgencyVisitCard({ visit, highlighted = false, busy = false, onApprove, onRequestCorrection, onRequestExtension }) {
    const [confirmOpen, setConfirmOpen] = useState(false);
    const isPending = visit.verificationStatus === VISIT_STATUS.PENDING;
    const booking = visit.booking;
    const canExtend = isPending
        && visit.extensionStatus !== VISIT_EXTENSION_STATUS.PENDING
        && visit.extensionCount < VISIT_MAX_EXTENSIONS
        && (visit.remainingMs ?? 0) > 0;

    return (
        <article
            id={`visit-${visit.id}`}
            className={`bg-card-light border rounded-2xl p-5 space-y-4 scroll-mt-24 ${highlighted ? "border-primary ring-2 ring-primary/20" : "border-border-light"}`}
        >
            <header className="flex flex-wrap items-start justify-between gap-2">
                <div>
                    <h3 className="text-lg font-bold text-text-main">{visit.visitType}</h3>
                    <p className="text-xs text-text-muted">
                        <Link href={`/customer/bookings/${visit.bookingId}`} className="hover:underline">Booking #{visit.bookingId.slice(0, 8)}</Link>
                        {visit.session?.sessionNumber ? ` · Visit ${visit.session.sessionNumber}` : ""}
                    </p>
                </div>
                <VisitStatusBadge status={visit.verificationStatus} role="agency" />
            </header>

            <VisitProgress status={visit.verificationStatus} />

            <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 sm:gap-x-6">
                    <div>
                        <InfoRow icon={MdPerson} label="Therapist">{booking?.therapist?.fullName ?? "—"}</InfoRow>
                        <InfoRow icon={MdCalendarToday} label="Visit date & duration">
                            {formatVisitDate(visit.actualVisitDate)} · {visit.durationMinutes} min
                        </InfoRow>
                        {visit.checkInAt && (
                            <InfoRow icon={MdLocationOn} label="GPS check-in">
                                {formatVisitDateTime(visit.checkInAt)}
                                <a
                                    className="ml-2 text-xs font-normal text-primary underline"
                                    href={`https://www.google.com/maps?q=${visit.checkInLatitude},${visit.checkInLongitude}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    map
                                </a>
                            </InfoRow>
                        )}
                    </div>
                    <div>
                        <InfoRow icon={MdPerson} label="Patient">{booking?.patient?.fullName ?? "—"}</InfoRow>
                        <InfoRow icon={MdMedicalServices} label="EMR">
                            {booking?.offer?.request?.emr || <span className="font-normal text-text-muted">—</span>}
                        </InfoRow>
                        <InfoRow icon={MdDescription} label="EMR Visit ID">
                            {visit.emrReferenceId || <span className="font-normal text-amber-700">Not provided</span>}
                        </InfoRow>
                    </div>
                </div>
                <div className="space-y-3">
                    <ComparisonCard visit={visit} />
                    <VisitDocumentLink visit={visit} />
                </div>
            </div>

            {visit.verificationStatus === VISIT_STATUS.NEEDS_CORRECTION && (
                <div className="text-sm bg-red-50 border border-red-200 text-red-800 rounded-lg p-3 space-y-1">
                    <p>
                        Waiting for the therapist to correct: <strong>{correctionReasonLabel(visit.correctionReason)}</strong>
                        {visit.correctionNotes && <> — {visit.correctionNotes}</>}
                    </p>
                    <VisitAgencyAttachmentLink visit={visit} />
                </div>
            )}

            {(visit.verificationStatus === VISIT_STATUS.APPROVED || visit.verificationStatus === VISIT_STATUS.AUTO_RELEASED) && (
                <p className="text-sm bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg p-3">
                    {visit.verificationStatus === VISIT_STATUS.APPROVED ? "Approved" : "Auto-released"} on {formatVisitDateTime(visit.releasedAt ?? visit.verifiedAt)} — payment released to the therapist.
                </p>
            )}

            {isPending && (
                <>
                    <DeadlineBox visit={visit} />
                    <button
                        onClick={() => setConfirmOpen(true)}
                        disabled={busy}
                        className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-xl text-base font-bold disabled:opacity-50 transition-colors"
                    >
                        <MdCheck className="text-xl" /> Approve &amp; Release Payment
                    </button>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                            onClick={() => onRequestExtension(visit)}
                            disabled={busy || !canExtend}
                            title={canExtend ? undefined : "Extension unavailable (pending, limit reached or deadline passed)"}
                            className="flex items-center justify-center gap-2 border border-border-light py-2.5 rounded-xl text-sm font-bold text-text-main hover:bg-muted-light disabled:opacity-50"
                        >
                            <MdMoreTime className="text-lg" /> Request +{VISIT_EXTENSION_DAYS} Day Extension
                        </button>
                        <button
                            onClick={() => onRequestCorrection(visit)}
                            disabled={busy}
                            className="flex items-center justify-center gap-2 border border-border-light py-2.5 rounded-xl text-sm font-bold text-text-main hover:bg-muted-light disabled:opacity-50"
                        >
                            <MdEditNote className="text-lg" /> Request Correction
                        </button>
                    </div>
                    <p className="flex items-center gap-1.5 text-xs text-text-muted">
                        <MdVerifiedUser className="shrink-0" /> Your confirmation verifies the visit occurred as documented and is eligible for payment.
                    </p>
                </>
            )}

            <History logs={visit.verificationLogs} />

            <ConfirmModal
                isOpen={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                onConfirm={async () => {
                    await onApprove(visit);
                    setConfirmOpen(false);
                }}
                title="Approve visit & release payment?"
                message={`This confirms the ${visit.visitType} visit on ${formatVisitDate(visit.actualVisitDate)} and releases the therapist's payment from escrow. This can't be undone.`}
                confirmLabel="Approve & Release"
                confirmClassName="bg-emerald-600 hover:bg-emerald-700 text-white"
                loading={busy}
            />
        </article>
    );
}
