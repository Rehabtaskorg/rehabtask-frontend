import { SESSION_STATUS } from "@/lib/constants";

export const TERMS = Object.freeze({
    visit: "Visit",
    visits: "Visits",
    markComplete: "Mark Visit Complete",
    confirmVisit: "Confirm Visit & Release Payment",
});

/**
 * Display labels for a visit's status, keyed by SESSION_STATUS values.
 */
export const VISIT_STATUS_LABELS = Object.freeze({
    [SESSION_STATUS.PENDING_SCHEDULE]: "Pending Schedule",
    [SESSION_STATUS.SCHEDULED]: "Scheduled",
    [SESSION_STATUS.IN_PROGRESS]: "In Progress",
    [SESSION_STATUS.COMPLETED_BY_THERAPIST]: "Completed – Pending Review",
    [SESSION_STATUS.IN_REVISION]: "In Revision",
    [SESSION_STATUS.CONFIRMED_BY_CUSTOMER]: "Confirmed",
    [SESSION_STATUS.MISSED]: "Missed",
    [SESSION_STATUS.ATTEMPTED]: "Attempted",
    [SESSION_STATUS.CANCELLED]: "Cancelled",
    [SESSION_STATUS.CANCELLATION_REQUESTED]: "Cancellation Requested",
});
