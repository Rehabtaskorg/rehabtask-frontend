"use client";

import { useCallback } from "react";
import { MdDescription, MdOpenInNew, MdSwapHoriz, MdUploadFile } from "react-icons/md";
import { FileRow } from "@/components/ui/FileRow";
import { BADGE_VARIANTS } from "@/components/ui/Badge";
import Alert from "@/components/ui/Alert";
import ConfirmModal from "@/components/ui/ConfirmModal";
import {
    DOCUMENT_MIME_TYPES,
    LICENSE_DOCUMENT_TYPES,
    INSURANCE_DOCUMENT_TYPES,
    THERAPIST_DOCUMENT_SLOTS,
    THERAPIST_DOCUMENT_TYPE_LABELS,
    PROFILE_GENERAL_DOCUMENT_TYPE,
} from "@/lib/constants";
import { formatShortDate } from "@/utils/dates";
import { useDocumentActions } from "@/hooks/useDocumentActions";
import { useProfileGeneralUpload } from "@/hooks/useProfileGeneralUpload";
import { therapistApi } from "@/services/therapist.api";
import { DocumentStatusFlags } from "../DocumentStatusFlags";

const ACTION_CLASS =
    "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-primary transition-colors hover:bg-primary/5 disabled:opacity-50";
const UPLOAD_BTN_CLASS =
    "inline-flex items-center gap-1.5 rounded-lg border border-border-light bg-white px-3 py-1.5 text-sm font-bold text-primary transition-colors hover:bg-primary/5 disabled:opacity-50";

/**
 * Resolves the verification pill for one document from the profile-level flag
 * that actually applies to its type. Returns `null` for document types with no
 * matching flag (identity, compliance, etc.) rather than borrowing an unrelated
 * one — a government ID has no license or insurance verification status.
 *
 * @param {string} documentType
 * @param {Object} profile
 * @param {boolean} [profile.licenseVerified]
 * @param {boolean} [profile.insuranceVerified]
 * @returns {{ label: string, variant: string }|null}
 */
function resolveVerificationStatus(documentType, profile) {
    if (LICENSE_DOCUMENT_TYPES.includes(documentType)) {
        return profile?.licenseVerified
            ? { label: "Verified", variant: BADGE_VARIANTS.SUCCESS }
            : { label: "Pending review", variant: BADGE_VARIANTS.WARNING };
    }

    if (INSURANCE_DOCUMENT_TYPES.includes(documentType)) {
        return profile?.insuranceVerified
            ? { label: "Verified", variant: BADGE_VARIANTS.SUCCESS }
            : { label: "Pending review", variant: BADGE_VARIANTS.WARNING };
    }

    return null;
}

function documentTitle(documentType) {
    return THERAPIST_DOCUMENT_TYPE_LABELS[documentType] || documentType;
}

/**
 * Therapist documents list with per-type titles, view, and replace actions.
 *
 * Renders known slots in display order (with their titles), then any extra
 * uploaded docs that are not in the slot list. The status pill reflects the
 * profile-level `licenseVerified`/`insuranceVerified` flags rather than
 * `doc.status`, which is provisioned but never written by the backend.
 *
 * @param {Object} props
 * @param {Object} props.profile - Therapist profile, supplies `licenseDocuments` and review timestamps.
 * @param {import('react').ReactNode} [props.footerAction] - Optional control rendered below the list.
 */
export function DocumentsCard({ profile, footerAction }) {
    const {
        fileInputRef,
        viewingDocId,
        replacingDocId,
        isConfirmOpen,
        error,
        handleViewDocument,
        startReplace,
        confirmReplace,
        cancelReplace,
        handleReplaceFileChange,
        clearError,
    } = useDocumentActions();

    const documents = profile?.licenseDocuments ?? [];
    const generalCount = documents.filter((d) => d.documentType === PROFILE_GENERAL_DOCUMENT_TYPE).length;
    const uploadGeneral = useCallback((file) => therapistApi.uploadProfileDocument(file), []);
    const {
        inputRef: generalInputRef,
        uploading: generalUploading,
        error: generalUploadError,
        clearError: clearGeneralUploadError,
        openPicker: openGeneralPicker,
        handleFileChange: handleGeneralFileChange,
        accept: generalAccept,
    } = useProfileGeneralUpload({
        uploadFn: uploadGeneral,
        invalidateKey: ["therapist-profile"],
        currentGeneralCount: generalCount,
    });

    const docsByType = documents.reduce((acc, doc) => {
        if (!acc[doc.documentType]) acc[doc.documentType] = [];
        acc[doc.documentType].push(doc);
        return acc;
    }, {});

    const slottedTypes = new Set(THERAPIST_DOCUMENT_SLOTS.map((s) => s.key));
    const extraDocs = documents.filter((doc) => !slottedTypes.has(doc.documentType));
    const displayError = error || generalUploadError;

    const renderDocRow = (doc, title) => {
        const verification = resolveVerificationStatus(doc.documentType, profile);
        const meta = [
            title,
            doc.uploadedAt ? `Uploaded ${formatShortDate(doc.uploadedAt)}` : null,
        ]
            .filter(Boolean)
            .join(" · ");

        return (
            <FileRow
                key={doc.id}
                fileName={doc.fileName}
                mimeType={doc.mimeType}
                meta={meta}
                statusLabel={verification?.label}
                statusVariant={verification?.variant}
                footer={
                    <DocumentStatusFlags
                        uploadedAt={doc.uploadedAt}
                        reviewStartedAt={profile?.reviewStartedAt}
                        supersedesId={doc.supersedesId}
                    />
                }
                actions={
                    <>
                        <button
                            type="button"
                            onClick={() => handleViewDocument(doc.id)}
                            disabled={viewingDocId === doc.id}
                            className={ACTION_CLASS}
                        >
                            <MdOpenInNew className="text-base" aria-hidden="true" />
                            {viewingDocId === doc.id ? "Opening..." : "View"}
                        </button>
                        <button
                            type="button"
                            onClick={() => startReplace(doc.id)}
                            disabled={replacingDocId === doc.id}
                            className={ACTION_CLASS}
                        >
                            <MdSwapHoriz className="text-base" aria-hidden="true" />
                            {replacingDocId === doc.id ? "Replacing..." : "Replace"}
                        </button>
                    </>
                }
            />
        );
    };

    const hasAnyDocument = documents.length > 0;

    return (
        <div className="rounded-xl border border-border-light bg-card-light p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                    <div className="rounded-lg bg-primary/10 p-2">
                        <MdDescription className="text-xl text-primary" />
                    </div>
                    <h3 className="text-lg font-bold text-text-main">Documents</h3>
                </div>
                <button
                    type="button"
                    onClick={openGeneralPicker}
                    disabled={generalUploading}
                    className={UPLOAD_BTN_CLASS}
                >
                    <MdUploadFile className="text-base" aria-hidden="true" />
                    {generalUploading ? "Uploading..." : "Upload"}
                </button>
            </div>

            {displayError && (
                <div className="mb-3">
                    <Alert
                        type="error"
                        message={displayError}
                        onClose={() => {
                            clearError();
                            clearGeneralUploadError();
                        }}
                    />
                </div>
            )}

            {hasAnyDocument ? (
                <div className="space-y-3">
                    {THERAPIST_DOCUMENT_SLOTS.map((slot) => {
                        const typedDocs = docsByType[slot.key] || [];
                        if (typedDocs.length === 0) return null;
                        return typedDocs.map((doc, i) =>
                            renderDocRow(
                                doc,
                                typedDocs.length > 1 ? `${slot.label} (${i + 1})` : slot.label
                            )
                        );
                    })}
                    {extraDocs.map((doc) => renderDocRow(doc, documentTitle(doc.documentType)))}
                </div>
            ) : (
                <p className="py-4 text-center text-sm text-text-muted">No documents uploaded</p>
            )}

            <input
                ref={fileInputRef}
                type="file"
                accept={DOCUMENT_MIME_TYPES.join(",")}
                onChange={handleReplaceFileChange}
                className="hidden"
                tabIndex={-1}
                aria-hidden="true"
            />
            <input
                ref={generalInputRef}
                type="file"
                accept={generalAccept}
                onChange={handleGeneralFileChange}
                className="hidden"
                tabIndex={-1}
                aria-hidden="true"
            />

            {footerAction}

            <ConfirmModal
                isOpen={isConfirmOpen}
                onClose={cancelReplace}
                onConfirm={confirmReplace}
                title="Replace this document?"
                message="You'll choose a new file next. The current document is archived and your profile is flagged for re-review, which does not affect your visibility or bookings."
                confirmLabel="Choose new file"
            />
        </div>
    );
}
