"use client";

import { useEffect, useMemo, useState } from "react";
import { MdAssignmentTurnedIn, MdMyLocation, MdCheckCircle } from "react-icons/md";
import { Modal, MODAL_SIZES } from "@/components/ui/Modal";
import { useVisitTypes } from "@/hooks/useVisitTypes";
import { visitsApi } from "@/services/visit.api";
import { localDateStr } from "@/utils/dates";
import { VISIT_MIN_NOTES_LENGTH } from "@/lib/constants";
import { apiErrorMessage, correctionReasonLabel } from "./visitUtils";

const OTHER = "__other__";
const DURATION_PRESETS = [30, 45, 60];
const FIELD = "w-full text-sm rounded-lg bg-white border border-border-light px-3 py-2.5 text-text-main focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none";
const LABEL = "block text-xs font-bold text-text-main uppercase tracking-wide mb-1.5";

/** Today → now (so it's never "in the future"); past days → local noon. */
const dateInputToIso = (dateStr) => {
    if (dateStr === localDateStr()) return new Date().toISOString();
    return new Date(`${dateStr}T12:00:00`).toISOString();
};

const isoToDateInput = (iso) => {
    const d = new Date(iso);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const initialForm = (visit, defaultVisitType, defaultSessionId) => ({
    sessionId: defaultSessionId ?? "",
    visitTypeChoice: visit?.visitTypeId ?? "",
    visitTypeOther: visit && !visit.visitTypeId ? visit.visitType : "",
    defaultVisitType: visit?.visitType ?? defaultVisitType ?? "",
    date: visit ? isoToDateInput(visit.actualVisitDate) : localDateStr(),
    durationMinutes: visit?.durationMinutes ?? 45,
    emrReferenceId: visit?.emrReferenceId ?? "",
    notes: visit?.notes ?? "",
    checkIn: null,
});

/**
 * Mobile-first "Log Visit" form. Creates a visit (POST /bookings/:id/visits)
 * or, when `visit` is passed, edits one sent back for correction (PUT /visits/:id).
 *
 * @param {{ isOpen: boolean, onClose: () => void, bookingId: string,
 *           openSessions?: Array<{ id: string, sessionNumber?: number, visitTitle?: string, scheduledDate?: string }>,
 *           defaultSessionId?: string, defaultVisitType?: string, visit?: object|null,
 *           onSaved: (visit: object) => void }} props
 */
export function LogVisitModal({ isOpen, onClose, bookingId, openSessions = [], defaultSessionId, defaultVisitType, visit = null, onSaved }) {
    const isEdit = !!visit;
    const [form, setForm] = useState(() => initialForm(visit, defaultVisitType, defaultSessionId));
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [locating, setLocating] = useState(false);
    const { data: visitTypes = [], isLoading: typesLoading } = useVisitTypes({ useOwnDiscipline: true, enabled: isOpen });

    useEffect(() => {
        if (isOpen) {
            setForm(initialForm(visit, defaultVisitType, defaultSessionId ?? openSessions[0]?.id));
            setError("");
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, visit?.id, defaultSessionId]);

    // Pre-select the booking's visit type from the catalog when it matches by name.
    useEffect(() => {
        if (!form.visitTypeChoice && form.defaultVisitType && visitTypes.length) {
            const match = visitTypes.find((t) => t.name.toLowerCase() === form.defaultVisitType.toLowerCase());
            setForm((f) => ({ ...f, visitTypeChoice: match ? match.id : OTHER, visitTypeOther: match ? "" : f.defaultVisitType }));
        }
    }, [visitTypes, form.visitTypeChoice, form.defaultVisitType]);

    const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

    const resolvedVisitType = useMemo(() => {
        if (form.visitTypeChoice === OTHER || (!form.visitTypeChoice && !visitTypes.length)) {
            return { visitType: (form.visitTypeOther || form.defaultVisitType).trim() };
        }
        const t = visitTypes.find((v) => v.id === form.visitTypeChoice);
        return t ? { visitTypeId: t.id, visitType: t.name } : { visitType: "" };
    }, [form.visitTypeChoice, form.visitTypeOther, form.defaultVisitType, visitTypes]);

    const notesTooShort = form.notes.trim().length < VISIT_MIN_NOTES_LENGTH;
    const canSubmit = !!resolvedVisitType.visitType && !!form.date && Number(form.durationMinutes) > 0 && form.emrReferenceId.trim().length > 0 && !notesTooShort && (isEdit || form.sessionId);

    const captureLocation = () => {
        if (!navigator.geolocation) {
            setError("Location isn't available on this device.");
            return;
        }
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setForm((f) => ({ ...f, checkIn: { latitude: pos.coords.latitude, longitude: pos.coords.longitude, at: new Date().toISOString() } }));
                setLocating(false);
            },
            () => {
                setError("Couldn't get your location. You can still submit without a check-in.");
                setLocating(false);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!canSubmit || submitting) return;
        setSubmitting(true);
        setError("");
        const payload = {
            ...resolvedVisitType,
            actualVisitDate: dateInputToIso(form.date),
            durationMinutes: Number(form.durationMinutes),
            emrReferenceId: form.emrReferenceId.trim(),
            notes: form.notes.trim(),
            ...(form.checkIn && { checkIn: form.checkIn }),
        };
        try {
            const res = isEdit
                ? await visitsApi.resubmitVisit(visit.id, payload)
                : await visitsApi.submitVisit(bookingId, { ...payload, sessionId: form.sessionId });
            onSaved(res.data.data);
        } catch (err) {
            if (err.response?.data?.code === "STRIPE_NOT_CONNECTED") {
                setError("Finish setting up your payout account (Account Settings) before logging a visit.");
            } else {
                setError(apiErrorMessage(err, "Couldn't submit the visit. Please try again."));
            }
        } finally {
            setSubmitting(false);
        }
    };

    const footer = (
        <button
            type="submit"
            form="log-visit-form"
            disabled={!canSubmit || submitting}
            className="w-full bg-primary hover:bg-primary/90 text-white py-3 rounded-xl text-base font-bold disabled:opacity-50 transition-colors"
        >
            {submitting ? "Submitting..." : isEdit ? "Resubmit Visit" : "Submit Visit"}
        </button>
    );

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={isEdit ? "Edit Visit" : "Log Visit"}
            icon={<MdAssignmentTurnedIn className="text-primary text-xl" />}
            size={MODAL_SIZES.LG}
            isDismissDisabled={submitting}
            footer={footer}
        >
            <form id="log-visit-form" onSubmit={handleSubmit} className="space-y-4">
                {isEdit && visit.correctionReason && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-800">
                        <p className="font-bold">Agency requested: {correctionReasonLabel(visit.correctionReason)}</p>
                        {visit.correctionNotes && <p className="mt-0.5 text-red-700">{visit.correctionNotes}</p>}
                    </div>
                )}

                {!isEdit && openSessions.length > 1 && (
                    <div>
                        <label className={LABEL} htmlFor="visit-session">Visit</label>
                        <select id="visit-session" value={form.sessionId} onChange={set("sessionId")} className={FIELD}>
                            {openSessions.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.visitTitle || `Visit ${s.sessionNumber ?? ""}`}
                                    {s.scheduledDate ? ` · ${new Date(s.scheduledDate).toLocaleDateString()}` : ""}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                <div>
                    <label className={LABEL} htmlFor="visit-type">Visit Type <span className="text-red-500">*</span></label>
                    <select id="visit-type" value={form.visitTypeChoice} onChange={set("visitTypeChoice")} className={FIELD} disabled={typesLoading}>
                        <option value="" disabled>{typesLoading ? "Loading visit types..." : "Select visit type"}</option>
                        {visitTypes.map((t) => (
                            <option key={t.id} value={t.id}>{t.name}{t.code ? ` (${t.code})` : ""}</option>
                        ))}
                        <option value={OTHER}>Other…</option>
                    </select>
                    {form.visitTypeChoice === OTHER && (
                        <input
                            value={form.visitTypeOther}
                            onChange={set("visitTypeOther")}
                            placeholder="e.g. PT Re-evaluation"
                            maxLength={100}
                            className={`${FIELD} mt-2`}
                        />
                    )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className={LABEL} htmlFor="visit-date">Actual Visit Date <span className="text-red-500">*</span></label>
                        <input id="visit-date" type="date" value={form.date} max={localDateStr()} onChange={set("date")} className={FIELD} required />
                    </div>
                    <div>
                        <label className={LABEL} htmlFor="visit-duration">Duration (min) <span className="text-red-500">*</span></label>
                        <div className="flex gap-1.5">
                            <input
                                id="visit-duration"
                                type="number"
                                inputMode="numeric"
                                min={5}
                                max={480}
                                value={form.durationMinutes}
                                onChange={set("durationMinutes")}
                                className={`${FIELD} min-w-0`}
                            />
                            {DURATION_PRESETS.map((m) => (
                                <button
                                    key={m}
                                    type="button"
                                    onClick={() => setForm((f) => ({ ...f, durationMinutes: m }))}
                                    className={`px-2.5 rounded-lg border text-xs font-bold shrink-0 ${Number(form.durationMinutes) === m ? "bg-primary text-white border-primary" : "border-border-light text-text-muted"}`}
                                >
                                    {m}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div>
                    <label className={LABEL} htmlFor="visit-emr">EMR Reference ID <span className="text-red-500">*</span></label>
                    <input id="visit-emr" value={form.emrReferenceId} onChange={set("emrReferenceId")} placeholder="e.g. EMR-2026-05120" maxLength={100} className={FIELD} required />
                </div>

                <div>
                    <label className={LABEL} htmlFor="visit-notes">Visit Notes <span className="text-red-500">*</span></label>
                    <textarea
                        id="visit-notes"
                        rows={3}
                        value={form.notes}
                        onChange={set("notes")}
                        maxLength={2000}
                        placeholder="Interventions performed, patient response…"
                        className={`${FIELD} resize-none`}
                    />
                    {form.notes.length > 0 && notesTooShort && (
                        <p className="text-xs text-amber-700 mt-1">At least {VISIT_MIN_NOTES_LENGTH} characters so the agency has something to review.</p>
                    )}
                </div>

                <div className="flex items-center justify-between gap-3 bg-muted-light rounded-lg px-3 py-2.5">
                    <div className="text-xs text-text-muted">
                        <p className="font-bold text-text-main">Proof of presence <span className="font-normal">(optional)</span></p>
                        {form.checkIn ? "GPS check-in captured." : "Attach a GPS check-in for EVV-style compliance."}
                    </div>
                    {form.checkIn ? (
                        <MdCheckCircle className="text-emerald-600 text-2xl shrink-0" aria-label="Check-in captured" />
                    ) : (
                        <button type="button" onClick={captureLocation} disabled={locating} className="flex items-center gap-1 text-xs font-bold text-primary border border-primary/30 px-3 py-1.5 rounded-lg disabled:opacity-50 shrink-0">
                            <MdMyLocation /> {locating ? "Locating..." : "Check in"}
                        </button>
                    )}
                </div>

                {error && <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}

                <p className="text-xs text-text-muted">
                    By submitting you confirm this visit took place as documented. The agency will be notified to verify it; payment releases automatically if they don&apos;t respond before the review deadline.
                </p>
            </form>
        </Modal>
    );
}
