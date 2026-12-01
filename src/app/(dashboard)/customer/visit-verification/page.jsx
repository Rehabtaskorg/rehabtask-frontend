"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { MdFileDownload, MdRefresh, MdChevronLeft, MdChevronRight, MdFactCheck } from "react-icons/md";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useAgencyVisits } from "@/hooks/useVisits";
import { visitsApi } from "@/services/visit.api";
import { VISIT_STATUS } from "@/lib/constants";
import { showToast } from "@/lib/toast";
import AgencyVisitList from "@/components/visits/AgencyVisitList";
import { apiErrorMessage } from "@/components/visits/visitUtils";

const PAGE_SIZE = 10;

const TABS = [
    { key: VISIT_STATUS.PENDING, label: "Pending Review" },
    { key: VISIT_STATUS.NEEDS_CORRECTION, label: "Needs Correction" },
    { key: VISIT_STATUS.APPROVED, label: "Approved" },
    { key: VISIT_STATUS.AUTO_RELEASED, label: "Auto-released" },
    { key: "", label: "All" },
];

function ExportCsvControls() {
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [exporting, setExporting] = useState(false);

    const handleExport = async () => {
        setExporting(true);
        try {
            const params = {
                ...(from && { from: new Date(`${from}T00:00:00`).toISOString() }),
                ...(to && { to: new Date(`${to}T23:59:59`).toISOString() }),
            };
            const res = await visitsApi.exportReconciliation(params);
            const url = URL.createObjectURL(new Blob([res.data], { type: "text/csv" }));
            const a = document.createElement("a");
            a.href = url;
            a.download = `visit-reconciliation-${new Date().toISOString().slice(0, 10)}.csv`;
            a.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            showToast.error(apiErrorMessage(err, "Couldn't export the CSV."));
        } finally {
            setExporting(false);
        }
    };

    const dateField = "text-sm rounded-lg bg-white border border-border-light px-2 py-1.5 text-text-main";
    return (
        <div className="flex flex-wrap items-end gap-2">
            <label className="text-[11px] font-bold text-text-muted uppercase">
                From
                <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={`${dateField} block mt-0.5`} />
            </label>
            <label className="text-[11px] font-bold text-text-muted uppercase">
                To
                <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={`${dateField} block mt-0.5`} />
            </label>
            <button
                onClick={handleExport}
                disabled={exporting}
                className="flex items-center gap-1.5 border border-border-light bg-white hover:bg-muted-light px-3 py-2 rounded-lg text-sm font-bold text-text-main disabled:opacity-50"
            >
                <MdFileDownload className="text-lg" /> {exporting ? "Exporting..." : "Export CSV"}
            </button>
        </div>
    );
}

/** Visit opened from a notification deep link (?visit=<id>). */
function LinkedVisit({ visitId }) {
    const { data: visit } = useQuery({
        queryKey: ["booking-visits", "single", visitId],
        queryFn: async () => (await visitsApi.getVisit(visitId)).data.data,
        enabled: !!visitId,
    });
    if (!visit) return null;
    return (
        <section className="space-y-2">
            <h3 className="text-sm font-bold text-text-muted uppercase tracking-wide">Linked visit</h3>
            <AgencyVisitList visits={[visit]} highlightedId={visit.id} />
        </section>
    );
}

function VisitVerificationContent() {
    const searchParams = useSearchParams();
    const linkedVisitId = searchParams.get("visit");
    const [status, setStatus] = useState(VISIT_STATUS.PENDING);
    const [page, setPage] = useState(1);
    const { visits, total, counts, loading, error, refetch } = useAgencyVisits({ status, page, limit: PAGE_SIZE });
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const allCount = Object.values(counts).reduce((a, b) => a + b, 0);
    const listed = linkedVisitId ? visits.filter((v) => v.id !== linkedVisitId) : visits;

    return (
        <div className="flex-1 flex flex-col">
            <header className="min-h-16 border-b border-slate-200 bg-white/80 backdrop-blur-md sticky top-14 lg:top-0 z-10 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-8 py-2 shrink-0">
                <div>
                    <h2 className="text-xl sm:text-2xl font-black tracking-tight text-text-main">Visit Verification</h2>
                    <p className="text-xs text-text-muted hidden sm:block">Review visit details and confirm to release payment</p>
                </div>
                <ExportCsvControls />
            </header>

            <div className="p-4 sm:p-6 space-y-5 max-w-5xl w-full mx-auto">
                {linkedVisitId && <LinkedVisit visitId={linkedVisitId} />}

                <div className="flex gap-1 overflow-x-auto border-b border-border-light" role="tablist">
                    {TABS.map((t) => {
                        const count = t.key ? counts[t.key] ?? 0 : allCount;
                        const active = status === t.key;
                        return (
                            <button
                                key={t.label}
                                role="tab"
                                aria-selected={active}
                                onClick={() => { setStatus(t.key); setPage(1); }}
                                className={`px-3 py-2 text-sm font-bold whitespace-nowrap border-b-2 -mb-px ${active ? "border-primary text-primary" : "border-transparent text-text-muted hover:text-text-main"}`}
                            >
                                {t.label}
                                <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${active ? "bg-primary text-white" : "bg-slate-100 text-slate-600"}`}>{count}</span>
                            </button>
                        );
                    })}
                </div>

                {loading ? (
                    <div className="space-y-3">
                        {[1, 2].map((i) => <div key={i} className="h-64 bg-card-light border border-border-light rounded-2xl animate-pulse" />)}
                    </div>
                ) : error ? (
                    <div className="text-center py-12 space-y-2">
                        <p className="text-sm text-text-muted">Failed to load visits.</p>
                        <button onClick={refetch} className="text-primary hover:underline text-sm font-bold inline-flex items-center gap-1">
                            <MdRefresh /> Retry
                        </button>
                    </div>
                ) : listed.length === 0 ? (
                    <div className="text-center py-16">
                        <MdFactCheck className="text-5xl text-slate-300 mx-auto" />
                        <p className="mt-2 text-sm text-text-muted">
                            {status === VISIT_STATUS.PENDING ? "You're all caught up — no visits waiting for review." : "No visits here yet."}
                        </p>
                    </div>
                ) : (
                    <AgencyVisitList visits={listed} highlightedId={linkedVisitId} />
                )}

                {totalPages > 1 && (
                    <div className="flex items-center justify-center gap-3">
                        <button onClick={() => setPage((p) => p - 1)} disabled={page <= 1} className="p-2 rounded-lg border border-border-light disabled:opacity-40" aria-label="Previous page">
                            <MdChevronLeft />
                        </button>
                        <span className="text-sm text-text-muted">Page {page} of {totalPages}</span>
                        <button onClick={() => setPage((p) => p + 1)} disabled={page >= totalPages} className="p-2 rounded-lg border border-border-light disabled:opacity-40" aria-label="Next page">
                            <MdChevronRight />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function VisitVerificationPage() {
    usePageTitle("Visit Verification");
    return (
        <Suspense fallback={null}>
            <VisitVerificationContent />
        </Suspense>
    );
}
