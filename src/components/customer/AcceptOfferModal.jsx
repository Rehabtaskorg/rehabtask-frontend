"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MdClose, MdCheckCircle, MdWarning } from "react-icons/md";
import { api } from "@/lib/api";
import { formatCurrency } from "@/utils/messages";
import { usePlans, useSubscription } from "@/hooks/useSubscription";
import { resolveVisitPlan, computeTotalVisits } from "@/lib/visitPlan";
import { PriceBreakdown } from "@/components/ui/PriceBreakdown";
import InlinePaymentSection from "@/components/bookings/InlinePaymentSection";
import { TherapistDisplayName } from "@/components/ui/TherapistDisplayName";

/** @typedef {"idle"|"accepting"|"pay"|"success"|"error"} ModalStep */

/**
 * Modal that accepts a therapist offer and immediately presents payment.
 * The booking is created in the background on confirmation; payment is optional
 * at this point — the user can dismiss and pay from the booking detail page.
 *
 * @param {Object}   props
 * @param {boolean}  props.isOpen
 * @param {Function} props.onClose     - called on dismiss / after success navigation
 * @param {Object}   props.offer       - the offer being accepted
 * @param {Function} props.onAccepted  - called with booking after offer is accepted
 */
export default function AcceptOfferModal({ isOpen, onClose, offer, request, onAccepted }) {
    const router = useRouter();
    /** @type {[ModalStep, Function]} */
    const [step, setStep] = useState("idle");
    const [booking, setBooking] = useState(null);
    const [errorMsg, setErrorMsg] = useState("");
    const [isLimitError, setIsLimitError] = useState(false);
    const { plans } = usePlans();
    const { subscription } = useSubscription();

    if (!isOpen || !offer) return null;

    const therapistNameNode = (
        <TherapistDisplayName
            fullName={offer.therapist?.fullName}
            licenseType={offer.therapist?.primaryLicenseType}
        />
    );
    const rate = formatCurrency(parseFloat(offer.rate));

    const estPlan = resolveVisitPlan({ offer, request: request ?? offer.request });
    const estSessions = computeTotalVisits(estPlan) ?? 1;
    const estSubtotal = parseFloat(offer.rate) * estSessions;
    const currentTier = subscription?.planType;
    const tierRate = plans.find((p) => p.planType === currentTier)?.serviceFeeRate;
    const estServiceFee = tierRate != null ? Math.round(estSubtotal * tierRate * 100) / 100 : null;
    const estTotal = estServiceFee != null ? estSubtotal + estServiceFee : null;
    const estFeePercent = tierRate != null ? Math.round(tierRate * 1000) / 10 : null;

    const handleConfirm = async () => {
        setStep("accepting");
        setErrorMsg("");
        setIsLimitError(false);
        try {
            const res = await api.post(`/offers/${offer.id}/accept`);
            const newBooking = res.data.data.booking;
            setBooking(newBooking);
            onAccepted(newBooking);
            setStep("pay");
        } catch (err) {
            const code = err.response?.data?.code;
            if (code === "VISIT_LIMIT_REACHED" || code === "THERAPIST_LIMIT_REACHED" || code === "REQUEST_LIMIT_REACHED") {
                setIsLimitError(true);
                setErrorMsg(err.response.data.message);
            } else {
                setErrorMsg(err.response?.data?.message || "Failed to accept offer. Please try again.");
            }
            setStep("error");
        }
    };

    const handlePaymentSuccess = () => {
        setStep("success");
    };

    const handleClose = () => {
        setStep("idle");
        setBooking(null);
        setErrorMsg("");
        setIsLimitError(false);
        onClose();
    };

    const handleViewBooking = () => {
        const id = booking?.id;
        handleClose();
        if (id) router.push(`/customer/bookings/${id}`);
    };

    const handleUpgradePlan = () => {
        handleClose();
        router.push("/customer/subscription");
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={step === "accepting" ? undefined : handleClose} />

            <div className="relative w-full max-w-lg bg-card-light  rounded-2xl shadow-2xl border border-border-light  flex flex-col max-h-[90vh] overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-border-light  shrink-0">
                    <h2 className="text-base font-bold text-text-main ">
                        {step === "success" ? "Payment Confirmed" : step === "pay" ? "Complete Payment" : "Accept & Fund Offer"}
                    </h2>
                    {step !== "accepting" && (
                        <button
                            onClick={handleClose}
                            className="p-1.5 text-text-muted  hover:text-text-main  rounded-lg hover:bg-muted-light  transition-colors"
                        >
                            <MdClose className="text-xl" />
                        </button>
                    )}
                </div>

                {/* Body */}
                <div className="overflow-y-auto panel-scroll flex-1">
                    {/* ── idle: confirmation screen ── */}
                    {step === "idle" && (
                        <div className="p-6 space-y-5">
                            <div className="bg-muted-light  rounded-xl p-4 space-y-2 border border-border-light ">
                                <div className="flex justify-between text-sm">
                                    <span className="text-text-muted ">Therapist</span>
                                    <span className="font-bold text-text-main ">{therapistNameNode}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-text-muted ">Rate</span>
                                    <span className="font-bold text-primary">{rate}/session</span>
                                </div>
                                {offer.proposedDate && (
                                    <div className="flex justify-between text-sm">
                                        <span className="text-text-muted ">Proposed date</span>
                                        <span className="font-medium text-text-main ">
                                            {new Date(offer.proposedDate).toLocaleDateString([], {
                                                month: "short", day: "numeric", year: "numeric",
                                            })}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {estServiceFee != null && (
                                <PriceBreakdown
                                    subtotal={estSubtotal}
                                    serviceFee={estServiceFee}
                                    feeRatePercent={estFeePercent}
                                    total={estTotal}
                                    perSessionRate={parseFloat(offer.rate)}
                                    sessionCount={estSessions}
                                    isEstimate
                                />
                            )}

                            <p className="text-xs text-text-muted  leading-relaxed">
                                Accepting this offer will create a booking and decline all other pending offers for this request.
                                You can complete payment now or from the booking page at any time.
                            </p>

                            <div className="flex gap-3 pt-1">
                                <button
                                    onClick={handleClose}
                                    className="flex-1 px-4 py-2.5 rounded-xl border border-border-light  text-sm font-bold text-text-muted  hover:text-text-main  transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleConfirm}
                                    className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold transition-colors shadow-lg shadow-emerald-500/20"
                                >
                                    Accept & Fund Offer
                                </button>
                            </div>
                        </div>
                    )}

                    {/* ── accepting: spinner while API call runs ── */}
                    {step === "accepting" && (
                        <div className="p-10 flex flex-col items-center gap-4">
                            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                            <p className="text-sm font-medium text-text-muted ">Creating your booking…</p>
                        </div>
                    )}

                    {/* ── pay: inline payment section ── */}
                    {step === "pay" && booking && (
                        <div className="p-6 space-y-4">
                            <InlinePaymentSection booking={booking} onPaymentSuccess={handlePaymentSuccess} />
                            <button
                                onClick={handleViewBooking}
                                className="w-full text-xs text-text-muted  hover:text-primary transition-colors py-1"
                            >
                                Skip — I&apos;ll pay from the booking page
                            </button>
                        </div>
                    )}

                    {/* ── success: payment confirmed ── */}
                    {step === "success" && booking && (
                        <div className="p-6 flex flex-col items-center gap-4 text-center">
                            <MdCheckCircle className="text-5xl text-emerald-500" />
                            <div>
                                <p className="text-base font-bold text-text-main ">Payment confirmed!</p>
                                <p className="text-xs text-text-muted  mt-1">
                                    Your session with {therapistNameNode} is booked and paid.
                                </p>
                            </div>
                            <button
                                onClick={handleViewBooking}
                                className="px-6 py-2.5 bg-primary hover:bg-primary/90 text-white text-sm font-bold rounded-xl transition-colors"
                            >
                                View Booking →
                            </button>
                        </div>
                    )}

                    {/* ── error: accept failed ── */}
                    {step === "error" && (
                        <div className="p-6 space-y-5">
                            <div className="flex items-start gap-3 bg-red-50  border border-red-200  rounded-xl px-4 py-3">
                                <MdWarning className="text-red-500 text-lg shrink-0 mt-0.5" />
                                <p className="text-sm text-red-700 ">{errorMsg}</p>
                            </div>
                            <div className="flex gap-3">
                                <button
                                    onClick={handleClose}
                                    className="flex-1 px-4 py-2.5 rounded-xl border border-border-light  text-sm font-bold text-text-muted  hover:text-text-main  transition-colors"
                                >
                                    Close
                                </button>
                                {isLimitError ? (
                                    <button
                                        onClick={handleUpgradePlan}
                                        className="flex-1 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-bold transition-colors"
                                    >
                                        Upgrade Plan
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => setStep("idle")}
                                        className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold transition-colors"
                                    >
                                        Try Again
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
