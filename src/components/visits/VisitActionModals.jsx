"use client";

import { useCallback, useEffect, useState } from "react";
import { MdEditNote, MdMoreTime, MdAttachFile, MdOpenInNew } from "react-icons/md";
import { Modal } from "@/components/ui/Modal";
import { DocumentDropzone, DEFAULT_ACCEPTED_TYPES } from "@/components/features/onboarding/DocumentDropzone";
import { VISIT_CORRECTION_REASONS, VISIT_EXTENSION_DAYS, VISIT_MAX_EXTENSIONS, VISIT_DOCUMENT_MAX_BYTES } from "@/lib/constants";
import { visitsApi } from "@/services/visit.api";
import { showToast } from "@/lib/toast";
import { apiErrorMessage } from "./visitUtils";

const FIELD = "w-full text-sm rounded-lg bg-white border border-border-light px-3 py-2.5 text-text-main focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none";
const LABEL = "block text-xs font-bold text-text-main uppercase tracking-wide mb-1.5";

function ModalFooter({ onCancel, submitLabel, disabled, submitting, formId }) {
    return (
        <div className="flex justify-end gap-2">
            <button type="button" onClick={onCancel} disabled={submitting} className="text-sm font-bold text-text-muted px-4 py-2">
                Cancel
            </button>
            <button type="submit" form={formId} disabled={disabled || submitting} className="bg-primary hover:bg-primary/90 text-white px-5 py-2 rounded-lg text-sm font-bold disabled:opacity-50">
                {submitting ? "Sending..." : submitLabel}
            </button>
        </div>
    );
}

function AgencySupportingDocumentField({ document, uploading, uploadError, onDrop, onRemoveDocument, onDropRejected, disabled }) {
    return (
        <DocumentDropzone
            label="Supporting Document"
            helperText="Optional: attach an EMR screenshot, signed note, or other reference for the therapist."
            document={document ? { fileName: document.fileName } : null}
            uploading={uploading}
            disabled={disabled}
            error={uploadError}
            acceptedTypes={DEFAULT_ACCEPTED_TYPES}
            formatHint="PDF, JPG or PNG (max. 25MB)"
            onDrop={onDrop}
            onDropRejected={onDropRejected}
            onRemove={onRemoveDocument}
        />
    );
}

function useAgencySupportingUpload(visitId) {
    const [document, setDocument] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState("");

    useEffect(() => {
        setDocument(null);
        setUploadError("");
        setUploading(false);
    }, [visitId]);

    const onDrop = useCallback(async (files) => {
        const file = files?.[0];
        if (!file || !visitId) return;
        if (file.size > VISIT_DOCUMENT_MAX_BYTES) {
            setUploadError("File too large. Maximum size is 25MB.");
            return;
        }
        setUploading(true);
        setUploadError("");
        try {
            const res = await visitsApi.uploadAgencySupportingDocument(visitId, file);
            setDocument(res.data.data);
        } catch (err) {
            setUploadError(apiErrorMessage(err, "Couldn't upload the document. Please try again."));
        } finally {
            setUploading(false);
        }
    }, [visitId]);

    const onRemoveDocument = useCallback(() => {
        setDocument(null);
        setUploadError("");
    }, []);

    const onDropRejected = useCallback(() => {
        setUploadError("Invalid file type. Only PDF, JPG, or PNG are allowed.");
    }, []);

    return { document, uploading, uploadError, onDrop, onRemoveDocument, onDropRejected };
}

/** Therapist / agency: open the agency's supporting attachment if present. */
export function VisitAgencyAttachmentLink({ visit, className = "" }) {
    const [opening, setOpening] = useState(false);
    const meta = visit?.agencySupportingDocument;
    if (!meta?.fileName) return null;

    const open = async () => {
        setOpening(true);
        try {
            const res = await visitsApi.getVisitSupportingDocument(visit.id);
            window.open(res.data.data.url, "_blank", "noopener,noreferrer");
        } catch (err) {
            showToast.error(apiErrorMessage(err, "Couldn't open the agency attachment."));
        } finally {
            setOpening(false);
        }
    };

    return (
        <button
            type="button"
            onClick={open}
            disabled={opening}
            className={`inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline disabled:opacity-50 ${className}`}
        >
            <MdAttachFile className="text-sm" />
            {meta.fileName}
            <MdOpenInNew className="text-sm" />
        </button>
    );
}

/**
 * Agency: send a visit back to the therapist with a reason + notes.
 *
 * @param {{ visit: object|null, onClose: () => void, onDone: (visit: object) => void }} props
 */
export function RequestCorrectionModal({ visit, onClose, onDone }) {
    const [reason, setReason] = useState("");
    const [notes, setNotes] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const { document, uploading, uploadError, onDrop, onRemoveDocument, onDropRejected } = useAgencySupportingUpload(visit?.id);

    useEffect(() => {
        if (visit) {
            setReason("");
            setNotes("");
            setError("");
        }
    }, [visit]);

    const needsNotes = reason === "OTHER";
    const canSubmit = !!reason && (!needsNotes || notes.trim().length > 0) && !uploading;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!canSubmit) return;
        setSubmitting(true);
        setError("");
        try {
            const res = await visitsApi.requestCorrection(visit.id, {
                reason,
                notes: notes.trim() || null,
                ...(document && { document }),
            });
            onDone(res.data.data);
        } catch (err) {
            setError(apiErrorMessage(err, "Couldn't send the correction request."));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal
            isOpen={!!visit}
            onClose={onClose}
            title="Request Correction"
            icon={<MdEditNote className="text-amber-600 text-xl" />}
            isDismissDisabled={submitting || uploading}
            footer={<ModalFooter formId="correction-form" onCancel={onClose} submitLabel="Send to Therapist" disabled={!canSubmit} submitting={submitting} />}
        >
            <form id="correction-form" onSubmit={handleSubmit} className="space-y-4">
                <p className="text-sm text-text-muted">
                    The therapist will be asked to fix the visit and resubmit. Payment stays on hold until then.
                </p>
                <div>
                    <label className={LABEL} htmlFor="correction-reason">Reason <span className="text-red-500">*</span></label>
                    <select id="correction-reason" value={reason} onChange={(e) => setReason(e.target.value)} className={FIELD}>
                        <option value="" disabled>Select a reason</option>
                        {VISIT_CORRECTION_REASONS.map((r) => (
                            <option key={r.value} value={r.value}>{r.label}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className={LABEL} htmlFor="correction-notes">
                        Notes {needsNotes ? <span className="text-red-500">*</span> : <span className="font-normal normal-case text-text-muted">(optional)</span>}
                    </label>
                    <textarea id="correction-notes" rows={3} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} className={`${FIELD} resize-none`} placeholder="What should the therapist change?" />
                </div>
                <AgencySupportingDocumentField
                    document={document}
                    uploading={uploading}
                    uploadError={uploadError}
                    onDrop={onDrop}
                    onRemoveDocument={onRemoveDocument}
                    onDropRejected={onDropRejected}
                    disabled={submitting}
                />
                {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            </form>
        </Modal>
    );
}

/**
 * Agency: ask the therapist for VISIT_EXTENSION_DAYS more review time.
 *
 * @param {{ visit: object|null, onClose: () => void, onDone: (visit: object) => void }} props
 */
export function RequestVisitExtensionModal({ visit, onClose, onDone }) {
    const [reason, setReason] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const { document, uploading, uploadError, onDrop, onRemoveDocument, onDropRejected } = useAgencySupportingUpload(visit?.id);

    useEffect(() => {
        if (visit) {
            setReason("");
            setError("");
        }
    }, [visit]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (uploading) return;
        setSubmitting(true);
        setError("");
        try {
            const res = await visitsApi.requestExtension(visit.id, {
                reason: reason.trim() || null,
                ...(document && { document }),
            });
            onDone(res.data.data);
        } catch (err) {
            setError(apiErrorMessage(err, "Couldn't request an extension."));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal
            isOpen={!!visit}
            onClose={onClose}
            title={`Request +${VISIT_EXTENSION_DAYS} Day Extension`}
            icon={<MdMoreTime className="text-primary text-xl" />}
            isDismissDisabled={submitting || uploading}
            footer={<ModalFooter formId="extension-form" onCancel={onClose} submitLabel="Request Extension" disabled={uploading} submitting={submitting} />}
        >
            <form id="extension-form" onSubmit={handleSubmit} className="space-y-4">
                <p className="text-sm text-text-muted">
                    The therapist must approve before the deadline moves. Each visit can be extended up to {VISIT_MAX_EXTENSIONS} times.
                    {visit?.extensionCount > 0 && ` This visit has been extended ${visit.extensionCount} time${visit.extensionCount === 1 ? "" : "s"}.`}
                </p>
                <div>
                    <label className={LABEL} htmlFor="extension-reason">Reason <span className="font-normal normal-case text-text-muted">(optional)</span></label>
                    <textarea id="extension-reason" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} className={`${FIELD} resize-none`} placeholder="e.g. Waiting for the EMR note to be signed" />
                </div>
                <AgencySupportingDocumentField
                    document={document}
                    uploading={uploading}
                    uploadError={uploadError}
                    onDrop={onDrop}
                    onRemoveDocument={onRemoveDocument}
                    onDropRejected={onDropRejected}
                    disabled={submitting}
                />
                {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            </form>
        </Modal>
    );
}