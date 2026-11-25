"use client";

import { useState } from "react";
import { MdDescription, MdOpenInNew, MdVerified } from "react-icons/md";
import { FileRow } from "@/components/ui/FileRow";
import { BADGE_VARIANTS } from "@/components/ui/Badge";
import {
    LICENSE_DOCUMENT_TYPES,
    INSURANCE_DOCUMENT_TYPES,
    THERAPIST_PUBLIC_DOCUMENT_TYPES,
} from "@/lib/constants";
import { formatShortDate } from "@/utils/dates";
import { therapistsPublicApi } from "@/services/therapist.public.api";
import { logger } from "@/lib/logger";

const ACTION_CLASS =
    "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-primary transition-colors hover:bg-primary/5 disabled:opacity-50";

function resolveVerificationStatus(documentType, profile) {
    if (LICENSE_DOCUMENT_TYPES.includes(documentType)) {
        return profile?.licenseVerified
            ? { label: "Verified", variant: BADGE_VARIANTS.SUCCESS }
            : { label: "On file", variant: BADGE_VARIANTS.NEUTRAL };
    }
    if (INSURANCE_DOCUMENT_TYPES.includes(documentType)) {
        return profile?.insuranceVerified
            ? { label: "Verified", variant: BADGE_VARIANTS.SUCCESS }
            : { label: "On file", variant: BADGE_VARIANTS.NEUTRAL };
    }
    return { label: "On file", variant: BADGE_VARIANTS.NEUTRAL };
}

/**
 * Credential documents visible to therapist profile visitors.
 * Shows document titles and opens a short-lived signed URL on View.
 *
 * @param {Object} props
 * @param {string} props.therapistId
 * @param {Array<{id: string, documentType: string, title: string, fileName: string, mimeType?: string, uploadedAt?: string}>} [props.documents]
 * @param {boolean} [props.licenseVerified]
 * @param {boolean} [props.insuranceVerified]
 * @param {"public"|"dashboard"} [props.variant]
 */
export function TherapistPublicDocuments({
    therapistId,
    documents = [],
    licenseVerified = false,
    insuranceVerified = false,
    variant = "public",
}) {
    const [viewingDocId, setViewingDocId] = useState(null);
    const [error, setError] = useState(null);

    const visibleDocs = documents.filter((doc) =>
        THERAPIST_PUBLIC_DOCUMENT_TYPES.includes(doc.documentType)
    );

    if (visibleDocs.length === 0) return null;

    const handleView = async (documentId) => {
        setError(null);
        setViewingDocId(documentId);
        try {
            const res = await therapistsPublicApi.getDocumentUrl(therapistId, documentId);
            const url = res?.data?.data?.signedUrl || res?.data?.signedUrl;
            if (url) window.open(url, "_blank", "noopener,noreferrer");
            else setError("Could not open that document. Please try again.");
        } catch (err) {
            logger.error("Error fetching public document URL:", err);
            setError("Could not open that document. Please try again.");
        } finally {
            setViewingDocId(null);
        }
    };

    const shellClass =
        variant === "dashboard"
            ? "bg-card-light border border-border-light rounded-xl p-6 shadow-sm"
            : "bg-gray-50 rounded-2xl p-6";

    const titleClass =
        variant === "dashboard"
            ? "text-lg font-bold text-text-main"
            : "text-xl font-bold text-gray-900";

    return (
        <section className="space-y-3">
            <div className="flex items-center gap-2">
                <h2 className={titleClass}>Credentials & Documents</h2>
                {(licenseVerified || insuranceVerified) && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <MdVerified className="text-sm" aria-hidden="true" />
                        Verified
                    </span>
                )}
            </div>

            <div className={shellClass}>
                {error && (
                    <p className="mb-3 text-sm text-red-500">{error}</p>
                )}
                <div className="space-y-3">
                    {visibleDocs.map((doc) => {
                        const verification = resolveVerificationStatus(doc.documentType, {
                            licenseVerified,
                            insuranceVerified,
                        });
                        const meta = [
                            doc.title,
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
                                statusLabel={verification.label}
                                statusVariant={verification.variant}
                                actions={
                                    <button
                                        type="button"
                                        onClick={() => handleView(doc.id)}
                                        disabled={viewingDocId === doc.id}
                                        className={ACTION_CLASS}
                                    >
                                        <MdOpenInNew className="text-base" aria-hidden="true" />
                                        {viewingDocId === doc.id ? "Opening..." : "View"}
                                    </button>
                                }
                            />
                        );
                    })}
                </div>
                <p className="mt-4 flex items-start gap-2 text-xs text-text-muted">
                    <MdDescription className="mt-0.5 shrink-0 text-base" aria-hidden="true" />
                    License and insurance documents on file. Identity and tax forms are kept private.
                </p>
            </div>
        </section>
    );
}
