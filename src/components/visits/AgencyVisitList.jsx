"use client";

import { useState } from "react";
import { visitsApi } from "@/services/visit.api";
import { useInvalidateVisits } from "@/hooks/useVisits";
import { showToast } from "@/lib/toast";
import AgencyVisitCard from "./AgencyVisitCard";
import { RequestCorrectionModal, RequestVisitExtensionModal } from "./VisitActionModals";
import { apiErrorMessage } from "./visitUtils";

/**
 * Renders agency verification cards and owns their actions + modals.
 * Used by the Visit Verification page and the booking detail page.
 *
 * @param {{ visits: object[], highlightedId?: string|null, onChanged?: (bookingId: string) => Promise<void>|void }} props
 */
export default function AgencyVisitList({ visits, highlightedId = null, onChanged }) {
    const invalidate = useInvalidateVisits();
    const [busyId, setBusyId] = useState(null);
    const [correctionVisit, setCorrectionVisit] = useState(null);
    const [extensionVisit, setExtensionVisit] = useState(null);

    const refresh = async (bookingId) => {
        await invalidate(bookingId);
        await onChanged?.(bookingId);
    };

    const handleApprove = async (visit) => {
        setBusyId(visit.id);
        try {
            await visitsApi.approveVisit(visit.id);
            showToast.success("Visit approved — payment released to the therapist.");
            await refresh(visit.bookingId);
        } catch (err) {
            showToast.error(apiErrorMessage(err, "Couldn't approve the visit."));
            await refresh(visit.bookingId);
        } finally {
            setBusyId(null);
        }
    };

    return (
        <>
            <div className="space-y-4">
                {visits.map((v) => (
                    <AgencyVisitCard
                        key={v.id}
                        visit={v}
                        highlighted={v.id === highlightedId}
                        busy={busyId === v.id}
                        onApprove={handleApprove}
                        onRequestCorrection={setCorrectionVisit}
                        onRequestExtension={setExtensionVisit}
                    />
                ))}
            </div>

            <RequestCorrectionModal
                visit={correctionVisit}
                onClose={() => setCorrectionVisit(null)}
                onDone={async (v) => {
                    setCorrectionVisit(null);
                    showToast.success("Correction requested. The therapist has been notified.");
                    await refresh(v.bookingId);
                }}
            />
            <RequestVisitExtensionModal
                visit={extensionVisit}
                onClose={() => setExtensionVisit(null)}
                onDone={async (v) => {
                    setExtensionVisit(null);
                    showToast.success("Extension requested. The therapist has been asked to approve.");
                    await refresh(v.bookingId);
                }}
            />
        </>
    );
}
