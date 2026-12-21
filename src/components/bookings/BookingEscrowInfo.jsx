"use client";

import { MdInfo, MdCheckCircle } from "react-icons/md";
import { formatCurrency } from "@/utils/messages";
import { computePaymentView } from "@/lib/paymentView";
import { BOOKING_STATUS, PAYMENT_STATUS } from "@/lib/constants";

export default function BookingEscrowInfo({ booking, payment }) {
    if (!payment) return null;

    const v = computePaymentView(booking);

    if (payment.status === PAYMENT_STATUS.ESCROWED && !v.isFinalized) {
        return (
            <div className="bg-blue-50  border border-blue-200  rounded-xl p-4">
                <div className="flex items-start gap-2">
                    <MdInfo className="text-blue-600  text-sm mt-0.5 shrink-0" />
                    <p className="text-xs text-blue-700 ">
                        Your payment is held securely in escrow. The therapist receives their share as you confirm each visit.
                    </p>
                </div>
            </div>
        );
    }

    if (payment.status === PAYMENT_STATUS.PARTIALLY_RELEASED) {
        return (
            <div className="bg-blue-50  border border-blue-200  rounded-xl p-4">
                <div className="flex items-start gap-2">
                    <MdInfo className="text-blue-600  text-sm mt-0.5 shrink-0" />
                    <div className="text-xs text-blue-700  space-y-0.5">
                        <p>{formatCurrency(v.grossReleased)} paid for confirmed visits.</p>
                        {v.refunded > 0 && (
                            <p>{formatCurrency(v.refunded)} credited to your account for missed/undelivered visits.</p>
                        )}
                        {v.inEscrow > 0 && (
                            <p>{formatCurrency(v.inEscrow)} held in escrow for upcoming visits.</p>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    if (booking.status === BOOKING_STATUS.FINALIZED && payment.refundedAmount) {
        return (
            <div className="bg-emerald-50  border border-emerald-200  rounded-xl p-4">
                <div className="flex items-start gap-2">
                    <MdCheckCircle className="text-emerald-600  text-sm mt-0.5 shrink-0" />
                    <p className="text-xs text-emerald-700 ">
                        Series finalized. {formatCurrency(v.refunded)} has been credited to your account for undelivered visits.
                    </p>
                </div>
            </div>
        );
    }

    return null;
}
