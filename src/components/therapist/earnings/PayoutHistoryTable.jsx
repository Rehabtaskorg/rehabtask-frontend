"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { MdChevronLeft, MdChevronRight, MdAccountBalanceWallet } from "react-icons/md";
import { formatCurrency } from "@/utils/messages";
import { PAYMENT_STATUS } from "@/lib/constants";
import { computePaymentView } from "@/lib/paymentView";

const ITEMS_PER_PAGE = 10;

const FILTER_TABS = [
    { key: "all", label: "All" },
    { key: PAYMENT_STATUS.RELEASED, label: "Paid Out", dotColor: "bg-emerald-500" },
    { key: PAYMENT_STATUS.ESCROWED, label: "In Escrow", dotColor: "bg-amber-500" },
    { key: PAYMENT_STATUS.PARTIALLY_RELEASED, label: "Partially Paid", dotColor: "bg-orange-500" },
];

const STATUS_STYLES = {
    [PAYMENT_STATUS.RELEASED]: "bg-emerald-100  text-emerald-700 ",
    [PAYMENT_STATUS.ESCROWED]: "bg-amber-100  text-amber-700 ",
    [PAYMENT_STATUS.PARTIALLY_RELEASED]: "bg-orange-100  text-orange-700 ",
    [PAYMENT_STATUS.REFUNDED]: "bg-slate-100  text-slate-600 ",
};

const STATUS_TEXT = {
    [PAYMENT_STATUS.RELEASED]: "Paid Out",
    [PAYMENT_STATUS.ESCROWED]: "In Escrow",
    [PAYMENT_STATUS.PARTIALLY_RELEASED]: "Partially Paid",
    [PAYMENT_STATUS.REFUNDED]: "Refunded",
};

function formatDate(dateStr) {
    if (!dateStr) return "—";
    return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function payoutFigures(payment) {
    const v = computePaymentView({ ...payment.booking, payment });
    const fee = v.effectiveCommission ?? 0;
    return {
        perVisitRate: v.perVisitRate,
        totalSessionCount: v.visits.total,
        confirmedCount: v.visits.confirmed,
        missedOrCancelledCount: v.visits.missedOrCancelled,
        attemptedCount: v.visits.attempted,
        deliverableCount: v.visits.deliverable,
        hasReducedScope: v.hasReducedScope,
        fee,
        feePercent: v.effectiveSubtotal > 0 ? Math.round((fee / v.effectiveSubtotal) * 100) : 0,
        totalPayout: v.effectivePayout ?? 0,
        released: v.released,
        effectiveStatus: v.effectiveStatus,
    };
}

function CustomerCell({ payment }) {
    const name = payment.booking?.customer?.fullName || "Customer";
    const service = payment.booking?.offer?.request?.serviceType || "";
    const initial = name.charAt(0).toUpperCase();

    return (
        <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                {initial}
            </div>
            <div className="min-w-0">
                <p className="text-sm font-semibold text-text-main  truncate">{name}</p>
                {service && <p className="text-[10px] text-text-muted  uppercase font-semibold tracking-tight">{service}</p>}
            </div>
        </div>
    );
}

function StatusBadge({ status }) {
    return (
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${STATUS_STYLES[status] || "bg-slate-100  text-slate-500"}`}>
            {STATUS_TEXT[status] || status}
        </span>
    );
}

/** Session progress bar — shows confirmed / deliverable with a mini bar */
function SessionProgress({ total, confirmed, deliverable }) {
    if (total <= 1) return null;

    const denominator = deliverable > 0 ? deliverable : total;
    const pct = denominator > 0 ? Math.round((confirmed / denominator) * 100) : 0;

    return (
        <div className="mt-1.5">
            <div className="flex items-center gap-1.5">
                <div className="flex-1 h-1.5 bg-slate-100  rounded-full overflow-hidden">
                    <div
                        className={`h-full rounded-full transition-all ${confirmed === denominator ? "bg-emerald-500" : "bg-primary"}`}
                        style={{ width: `${pct}%` }}
                    />
                </div>
                <span className="text-[10px] font-bold text-text-muted  whitespace-nowrap">
                    {confirmed}/{denominator}
                </span>
            </div>
        </div>
    );
}

export default function PayoutHistoryTable({ payments }) {
    const [activeFilter, setActiveFilter] = useState("all");
    const [currentPage, setCurrentPage] = useState(1);

    const filtered = useMemo(() => {
        if (activeFilter === "all") return payments;
        return payments.filter((p) => p.status === activeFilter);
    }, [payments, activeFilter]);

    const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
    const paginated = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

    const handleFilterChange = (key) => {
        setActiveFilter(key);
        setCurrentPage(1);
    };

    const router = useRouter();
    const handleRowClick = (bookingId) => {
        if (bookingId) router.push(`/therapist/bookings/${bookingId}`);
    };

    return (
        <div className="bg-card-light  border border-border-light  rounded-xl overflow-hidden">
            <div className="p-6 pb-0">
                <div className="flex items-center gap-3 mb-6">
                    <h2 className="text-lg font-bold text-text-main ">Payout History</h2>
                    <span className="bg-slate-100  text-text-muted  text-xs font-bold px-2.5 py-0.5 rounded-full">
                        {payments.length}
                    </span>
                </div>

                <div className="flex flex-wrap gap-2 mb-4 border-b border-border-light  pb-4">
                    {FILTER_TABS.map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => handleFilterChange(tab.key)}
                            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-colors ${activeFilter === tab.key
                                ? "bg-primary/10 text-primary"
                                : "text-text-muted  hover:text-text-main  hover:bg-slate-100 "
                                }`}
                        >
                            {tab.dotColor && <div className={`w-1.5 h-1.5 rounded-full ${tab.dotColor}`} />}
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {filtered.length === 0 ? (
                <div className="px-6 pb-8 pt-4 text-center">
                    <MdAccountBalanceWallet className="text-4xl text-text-muted  mx-auto mb-3" />
                    {payments.length === 0 ? (
                        <>
                            <p className="text-sm font-semibold text-text-main ">No earnings yet</p>
                            <p className="text-xs text-text-muted  mt-1">
                                Complete your first visit to start earning. Your payout history will appear here.
                            </p>
                        </>
                    ) : (
                        <>
                            <p className="text-sm font-semibold text-text-main ">
                                No {FILTER_TABS.find((t) => t.key === activeFilter)?.label?.toLowerCase() || ""} payments
                            </p>
                            <p className="text-xs text-text-muted  mt-1">
                                You don&apos;t have any payments with this status right now.
                            </p>
                        </>
                    )}
                </div>
            ) : (
                <>
                    {/* Desktop table */}
                    <div className="hidden lg:block overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-slate-50  text-text-muted  text-[10px] font-bold uppercase tracking-wider">
                                    <th className="px-6 py-3">Customer</th>
                                    <th className="px-4 py-3">Rate</th>
                                    <th className="px-4 py-3">Visits</th>
                                    <th className="px-4 py-3">Fee</th>
                                    <th className="px-4 py-3">Released</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-6 py-3">Date Paid</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border-light ">
                                {paginated.map((p) => {
                                    const figures = payoutFigures(p);
                                    const isMultiSession = figures.totalSessionCount > 1;

                                    return (
                                        <tr
                                            key={p.id}
                                            onClick={() => handleRowClick(p.bookingId)}
                                            className="hover:bg-slate-50  transition-colors cursor-pointer"
                                        >
                                            <td className="px-6 py-4"><CustomerCell payment={p} /></td>
                                            <td className="px-4 py-4">
                                                <span className="text-sm text-text-main ">
                                                    {formatCurrency(figures.perVisitRate)}
                                                </span>
                                                {isMultiSession && (
                                                    <span className="text-[10px] text-text-muted ">/visit</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-4">
                                                {isMultiSession ? (
                                                    <div>
                                                        <span className="text-sm text-text-main ">
                                                            {figures.confirmedCount} of {figures.deliverableCount}
                                                        </span>
                                                        {figures.hasReducedScope && (
                                                            <p className="text-[10px] text-text-muted  mt-0.5">
                                                                {[
                                                                    figures.missedOrCancelledCount > 0 && `${figures.missedOrCancelledCount} missed/cancelled`,
                                                                    figures.attemptedCount > 0 && `${figures.attemptedCount} attempted`,
                                                                ].filter(Boolean).join(" · ")}
                                                            </p>
                                                        )}
                                                        <SessionProgress total={figures.totalSessionCount} confirmed={figures.confirmedCount} deliverable={figures.deliverableCount} />
                                                    </div>
                                                ) : (
                                                    <span className="text-sm text-text-muted ">1</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-4 text-sm text-red-500">-{formatCurrency(figures.fee)} ({figures.feePercent}%)</td>
                                            <td className="px-4 py-4">
                                                <span className="text-sm font-bold text-emerald-600 ">
                                                    {formatCurrency(figures.effectiveStatus === PAYMENT_STATUS.ESCROWED ? figures.totalPayout : figures.released)}
                                                </span>
                                                {figures.effectiveStatus === PAYMENT_STATUS.PARTIALLY_RELEASED && (
                                                    <p className="text-[10px] text-text-muted  mt-0.5">
                                                        of {formatCurrency(figures.totalPayout)}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-4 py-4"><StatusBadge status={figures.effectiveStatus} /></td>
                                            <td className="px-6 py-4 text-sm text-text-muted ">
                                                {figures.effectiveStatus === PAYMENT_STATUS.RELEASED
                                                    ? formatDate(p.releasedAt)
                                                    : figures.effectiveStatus === PAYMENT_STATUS.PARTIALLY_RELEASED
                                                        ? <span className="text-orange-500 font-medium">In progress</span>
                                                        : figures.effectiveStatus === PAYMENT_STATUS.REFUNDED
                                                            ? <span className="text-slate-500">Refunded</span>
                                                            : <span className="italic text-text-muted ">Pending</span>
                                                }
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile cards */}
                    <div className="lg:hidden divide-y divide-border-light ">
                        {paginated.map((p) => {
                            const figures = payoutFigures(p);
                            const isMultiSession = figures.totalSessionCount > 1;

                            return (
                                <div
                                    key={p.id}
                                    onClick={() => handleRowClick(p.bookingId)}
                                    className="p-4 hover:bg-slate-50  transition-colors cursor-pointer"
                                >
                                    <div className="flex justify-between items-start mb-3">
                                        <CustomerCell payment={p} />
                                        <StatusBadge status={figures.effectiveStatus} />
                                    </div>
                                    <div className="grid grid-cols-3 gap-3 text-sm">
                                        <div>
                                            <p className="text-[10px] text-text-muted  uppercase font-bold">Rate</p>
                                            <p className="text-text-main ">
                                                {formatCurrency(figures.perVisitRate)}
                                                {isMultiSession && <span className="text-[10px] text-text-muted">/visit</span>}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] text-text-muted  uppercase font-bold">Fee ({figures.feePercent}%)</p>
                                            <p className="text-red-500">-{formatCurrency(figures.fee)}</p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] text-text-muted  uppercase font-bold">Released</p>
                                            <p className="font-bold text-emerald-600 ">
                                                {formatCurrency(figures.effectiveStatus === PAYMENT_STATUS.ESCROWED ? figures.totalPayout : figures.released)}
                                            </p>
                                            {figures.effectiveStatus === PAYMENT_STATUS.PARTIALLY_RELEASED && (
                                                <p className="text-[10px] text-text-muted mt-0.5">of {formatCurrency(figures.totalPayout)}</p>
                                            )}
                                        </div>
                                    </div>
                                    {isMultiSession && (
                                        <div className="mt-2">
                                            <p className="text-[10px] text-text-muted ">
                                                {figures.confirmedCount} of {figures.deliverableCount} visits confirmed
                                                {figures.hasReducedScope && ` (${[
                                                    figures.missedOrCancelledCount > 0 && `${figures.missedOrCancelledCount} missed/cancelled`,
                                                    figures.attemptedCount > 0 && `${figures.attemptedCount} attempted`,
                                                ].filter(Boolean).join(" · ")})`}
                                            </p>
                                            <SessionProgress total={figures.totalSessionCount} confirmed={figures.confirmedCount} deliverable={figures.deliverableCount} />
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="p-4 sm:p-6 border-t border-border-light  flex items-center justify-between">
                            <p className="text-xs text-text-muted ">
                                Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)} of {filtered.length}
                            </p>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                    className="p-1.5 rounded border border-border-light  text-text-muted  hover:bg-slate-100  disabled:opacity-30 transition-colors"
                                >
                                    <MdChevronLeft className="text-lg" />
                                </button>
                                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((page) => (
                                    <button
                                        key={page}
                                        onClick={() => setCurrentPage(page)}
                                        className={`px-3 py-1 rounded text-xs font-bold transition-colors ${currentPage === page
                                            ? "bg-primary text-white"
                                            : "border border-border-light  text-text-muted  hover:bg-slate-100 "
                                            }`}
                                    >
                                        {page}
                                    </button>
                                ))}
                                <button
                                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                    disabled={currentPage === totalPages}
                                    className="p-1.5 rounded border border-border-light  text-text-muted  hover:bg-slate-100  disabled:opacity-30 transition-colors"
                                >
                                    <MdChevronRight className="text-lg" />
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}