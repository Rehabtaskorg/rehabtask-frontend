import { SESSION_STATUS, BOOKING_STATUS, PAYMENT_STATUS } from "@/lib/constants";
import { resolveVisitPlan, computeTotalVisits } from "@/lib/visitPlan";

const num = (v) => (v == null ? null : parseFloat(v));
const round2 = (n) => Math.round(n * 100) / 100;

/**
 * Single source of truth for payment display figures. Every component renders
 * from this object and never recomputes money itself.
 *
 * All therapist-side ratios divide by `therapistGross` (rate × visits), NEVER
 * `amount` (which includes the customer's service fee charged on top).
 *
 * @param {object} booking - Booking with `rate`, `sessions[]`, `offer`/`request`, and `payment`.
 * @returns {{
 *   hasPayment: boolean, isEstimate: boolean, status: string, effectiveStatus: string,
 *   isFinalized: boolean, isPartiallyReleased: boolean, isReleasable: boolean, isRefundable: boolean,
 *   perVisitRate: number, visits: { total: number, confirmed: number, missedOrCancelled: number, attempted: number, deliverable: number },
 *   subtotal: number, serviceFee: number|null, serviceFeeRatePercent: number|null, total: number,
 *   commission: number|null, therapistPayout: number|null, commissionRatePercent: number|null,
 *   perVisitValue: number, hasReducedScope: boolean,
 *   effectiveSubtotal: number, effectiveCommission: number|null, effectivePayout: number|null,
 *   released: number, releasedCommission: number, grossReleased: number, inEscrow: number, refunded: number,
 *   maxReleasable: number, remainderToRelease: number,
 * }}
 */
export function computePaymentView(booking) {
    const payment = booking?.payment ?? null;
    const sessions = booking?.sessions ?? [];
    const perVisitRate = num(booking?.rate) ?? 0;

    const plan = resolveVisitPlan({ booking, offer: booking?.offer, request: booking?.offer?.request });
    const totalVisits = sessions.length > 1 ? sessions.length : (computeTotalVisits(plan) ?? 1);

    const countBy = (...statuses) => sessions.filter((s) => statuses.includes(s.status)).length;
    const confirmed = countBy(SESSION_STATUS.CONFIRMED_BY_CUSTOMER);
    const missedOrCancelled = countBy(SESSION_STATUS.MISSED, SESSION_STATUS.CANCELLED);
    const attemptedSessions = sessions.filter((s) => s.status === SESSION_STATUS.ATTEMPTED);
    const attempted = attemptedSessions.length;
    const attemptedRevenue = attemptedSessions.reduce((sum, s) => sum + (num(s.attemptedRateCharged) ?? 0), 0);
    const deliverable = Math.max(0, totalVisits - missedOrCancelled);

    // Therapist gross = rate × visits. Snapshot wins; legacy rows (no snapshot) fall back to rate × visits.
    const subtotal = num(payment?.therapistGross) ?? (perVisitRate * totalVisits);
    const serviceFee = num(payment?.serviceFee);
    const total = num(payment?.amount) ?? subtotal;
    const commission = num(payment?.platformFee);
    const therapistPayout = num(payment?.therapistPayout);
    const serviceFeeRatePercent = payment?.serviceFeeRate != null ? Math.round(parseFloat(payment.serviceFeeRate) * 1000) / 10 : null;
    const commissionRatePercent = subtotal > 0 && commission != null ? Math.round((commission / subtotal) * 1000) / 10 : null;

    const isFinalized = booking?.status === BOOKING_STATUS.FINALIZED || booking?.status === BOOKING_STATUS.CANCELLED;
    const isPartiallyReleased = payment?.status === PAYMENT_STATUS.PARTIALLY_RELEASED;
    const refunded = num(payment?.refundedAmount) ?? 0;

    const refundedWhileEscrowed = isFinalized && payment?.status === PAYMENT_STATUS.ESCROWED;
    const effectiveStatus = refundedWhileEscrowed ? PAYMENT_STATUS.REFUNDED : payment?.status;
    const released = refundedWhileEscrowed ? 0 : (num(payment?.releasedAmount) ?? 0);

    // Scope reduction: missed/cancelled lose a full visit; attempted lose (gross value − partial revenue).
    const perVisitValue = totalVisits > 0 ? subtotal / totalVisits : 0;
    const lossFromAttempted = Math.max(0, attempted * perVisitValue - attemptedRevenue);
    const totalDiscount = round2(missedOrCancelled * perVisitValue + lossFromAttempted);
    const hasReducedScope = totalDiscount > 0 && payment != null && totalVisits > 1;

    // Reduced-scope figures hold commission at the original ratio so the therapist's net split stays fair.
    const commissionRatio = subtotal > 0 && commission != null ? commission / subtotal : 0;
    const effectiveSubtotal = hasReducedScope ? round2(subtotal - totalDiscount) : subtotal;
    const effectiveCommission = commission == null ? null : (hasReducedScope ? round2(effectiveSubtotal * commissionRatio) : commission);
    const effectivePayout = therapistPayout == null ? null
        : hasReducedScope ? round2(effectiveSubtotal - effectiveCommission) : therapistPayout;

    // Gross value already released (backed out of the net released amount), and what's still held.
    const grossReleased = commissionRatio < 1 ? round2(released / (1 - commissionRatio)) : released;
    const inEscrow = Math.max(0, round2(subtotal - grossReleased - refunded));

    const releasedCommission = therapistPayout > 0 && commission != null
        ? round2(commission * (released / therapistPayout))
        : 0;

    const maxReleasable = effectivePayout ?? 0;

    return {
        hasPayment: payment != null,
        isEstimate: payment == null,
        status: payment?.status ?? null,
        effectiveStatus,
        isFinalized,
        isPartiallyReleased,
        isReleasable: effectiveStatus === PAYMENT_STATUS.ESCROWED && !isFinalized,
        isRefundable: [PAYMENT_STATUS.ESCROWED, PAYMENT_STATUS.INTENT_CREATED].includes(effectiveStatus) && !isFinalized,

        perVisitRate,
        visits: { total: totalVisits, confirmed, missedOrCancelled, attempted, deliverable },

        subtotal,
        serviceFee,
        serviceFeeRatePercent,
        total,
        commission,
        commissionRatePercent,
        therapistPayout,

        perVisitValue,
        hasReducedScope,
        effectiveSubtotal,
        effectiveCommission,
        effectivePayout,

        released,
        releasedCommission,
        grossReleased,
        inEscrow,
        refunded,

        maxReleasable,
        remainderToRelease: isPartiallyReleased ? round2(maxReleasable - released) : 0,
    };
}
