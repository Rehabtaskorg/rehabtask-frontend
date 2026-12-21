export const DEFAULT_WORK_AREA_RADIUS_MILES = 25;

export const MAX_SEARCH_RADIUS_MILES = 100;
export const RADIUS_FILTER_STEP_MILES = 25;
export const MAX_VISIT_TITLE_LENGTH = 100;
export const PRODUCT_DESCRIPTION_MIN_LENGTH = 10;
export const PRODUCT_DESCRIPTION_MAX_LENGTH = 500;

export const USER_ROLES = {
    CUSTOMER: "customer",
    THERAPIST: "therapist",
    ADMIN: "admin",
    SUB_ADMIN: "sub_admin",
};

export const ROLE_DASHBOARDS = {
    [USER_ROLES.CUSTOMER]: "/customer/dashboard",
    [USER_ROLES.THERAPIST]: "/therapist/dashboard",
    [USER_ROLES.ADMIN]: "/admin/dashboard",
    [USER_ROLES.SUB_ADMIN]: "/admin/dashboard",
};

export const CUSTOMER_TYPES = {
    AGENCY: "agency",
    INDIVIDUAL: "individual",
};

export const CUSTOMER_TYPE_OPTIONS = Object.freeze([
    { value: CUSTOMER_TYPES.INDIVIDUAL, label: "Individual Patient", icon: "MdPerson" },
    { value: CUSTOMER_TYPES.AGENCY, label: "Home Health Agency", icon: "MdBusiness" },
]);

export const APPROVAL_STATUS = {
    PENDING: "pending",
    REVIEW: "review",
    APPROVED: "approved",
    REJECTED: "rejected",
};

export const MESSAGE_GATE_ERROR_CODES = new Set([
    "FORBIDDEN",
    "ONBOARDING_INCOMPLETE",
    "NOT_APPROVED",
]);

export const LICENSE_TYPE_TO_SERVICE_TYPE = Object.freeze({
    "Physical Therapist": "Physical Therapy",
    "Physical Therapist Assistant": "Physical Therapy",
    "Occupational Therapist": "Occupational Therapy",
    "Occupational Therapist Assistant": "Occupational Therapy",
    "Speech-Language Pathologist": "Speech Language Pathology (SLP)",
});

export const LICENSE_TYPE_TO_DISCIPLINE = Object.freeze({
    "Physical Therapist": "PT",
    "Physical Therapist Assistant": "PTA",
    "Occupational Therapist": "OT",
    "Occupational Therapist Assistant": "COTA",
    "Speech-Language Pathologist": "SLP",
});

export const DISCIPLINE_PILLS = Object.freeze([
    { key: "all", label: "All", licenseTypes: [] },
    { key: "pt", label: "PT", licenseTypes: ["Physical Therapist", "Physical Therapist Assistant"] },
    { key: "ot", label: "OT", licenseTypes: ["Occupational Therapist", "Occupational Therapist Assistant"] },
    { key: "slp", label: "SLP", licenseTypes: ["Speech-Language Pathologist"] },
    { key: "pta", label: "PTA", licenseTypes: ["Physical Therapist Assistant"] },
    { key: "ota", label: "OTA", licenseTypes: ["Occupational Therapist Assistant"] },
]);

/**
 * Short credential title for a license type (e.g. "Physical Therapist" → "PT").
 * @param {string|null|undefined} licenseType
 * @returns {string|null}
 */
export function getTherapistTitleAcronym(licenseType) {
    if (!licenseType) return null;
    return LICENSE_TYPE_TO_DISCIPLINE[licenseType] ?? null;
}

/**
 * Plain-text display name with credential title, e.g. "Sarah Chen, PT".
 * Prefer `TherapistDisplayName` in UI so the abbreviation can be colored.
 * @param {string|null|undefined} fullName
 * @param {string|null|undefined} licenseType
 * @returns {string}
 */
export function formatTherapistDisplayName(fullName, licenseType) {
    const name = (fullName || "").trim() || "Therapist";
    const acronym = getTherapistTitleAcronym(licenseType);
    return acronym ? `${name}, ${acronym}` : name;
}

/**
 * Maps a license type string (as stored in the DB) to its matching DISCIPLINE_PILLS key.
 * Checks single-type pills first so "Physical Therapist Assistant" resolves to "pta", not "pt".
 * @param {string} licenseType
 * @returns {string} pill key — "all" if no match
 */
export function getDisciplineKeyForLicenseType(licenseType) {
    if (!licenseType) return "all";
    const exact = DISCIPLINE_PILLS.find(
        (p) => p.licenseTypes.length === 1 && p.licenseTypes[0].toLowerCase() === licenseType.toLowerCase()
    );
    if (exact) return exact.key;
    const grouped = DISCIPLINE_PILLS.find(
        (p) => p.licenseTypes.length > 1 && p.licenseTypes.some((lt) => lt.toLowerCase() === licenseType.toLowerCase())
    );
    return grouped ? grouped.key : "all";
}

export const REQUEST_STATUS = {
    CREATED: "created",
    OFFERS_RECEIVED: "offers_received",
    OFFERS_ACCEPTED: "offers_accepted",
    COMPLETED: "completed",
    CANCELLED: "cancelled",
};

export const REQUEST_TYPE = {
    PUBLIC: "PUBLIC",
    DIRECT: "DIRECT",
};

export const MESSAGE_CONTEXT = {
    OFFER: "offer",
    BOOKING: "booking",
    DIRECT: "direct",
};

export const LOGOUT_REASON = {
    SESSION_EXPIRED: "session_expired",
    IDLE_TIMEOUT: "idle_timeout",
    DEACTIVATED: "deactivated",
    INVITED: "invited",
    EMAIL_VERIFIED: "verified",
    LOGGED_OUT: "logged_out",
};

export const AUTH_REDIRECT_PARAM = "redirect";
export const AUTH_REDIRECT_STORAGE_KEY = "pending_auth_redirect";

export const AUTH_GATE_TRIGGERS = Object.freeze({
    MESSAGE: "message",
    CONTACT: "contact",
    PROFILE: "profile",
    REQUEST: "request",
    OFFER: "offer",
    REFERRAL: "referral",
    DEFAULT: "default",
});

export const PUBLIC_SEARCH_RADIUS_MILES = 50;

export const SESSION_STATUS = {
    PENDING_SCHEDULE: "pending_schedule",
    SCHEDULED: "scheduled",
    IN_PROGRESS: "in_progress",
    COMPLETED_BY_THERAPIST: "completed_by_therapist",
    IN_REVISION: "in_revision",
    CONFIRMED_BY_CUSTOMER: "confirmed_by_customer",
    MISSED: "missed",
    ATTEMPTED: "attempted",
    CANCELLED: "cancelled",
    CANCELLATION_REQUESTED: "cancellation_requested",
};

export const PAYMENT_STATUS = {
    INTENT_CREATED: "intent_created",
    ESCROWED: "escrowed",
    PARTIALLY_RELEASED: "partially_released",
    RELEASED: "released",
    REFUNDED: "refunded",
    FAILED: "failed",
};

export const PLAN_TYPES = {
    FREE: "free",
    PRO: "pro",
    ENTERPRISE: "enterprise",
    UNLIMITED: "unlimited",
};

export const BOOKING_STATUS = {
    PENDING: "pending",
    PENDING_PAYMENT: "pending_payment",
    ACCEPTED: "accepted",
    CONFIRMED: "confirmed",
    IN_PROGRESS: "in_progress",
    RESCHEDULE_REQUESTED: "reschedule_requested",
    FINALIZED: "finalized",
    COMPLETED: "completed",
    CANCELLED: "cancelled",
    CANCELLATION_REQUESTED: "cancellation_requested",
};

export const THERAPIST_VERIFICATION_FIELDS = Object.freeze({
    LICENSE: "licenseVerified",
    INSURANCE: "insuranceVerified",
});

export const IDENTITY_DOCUMENT_TYPES = Object.freeze({
    GOVERNMENT_ID_FRONT: "government_id_front",
    GOVERNMENT_ID_BACK: "government_id_back",
    DRIVERS_LICENSE: "drivers_license",
});

export const PHOTO_ONLY_DOCUMENT_TYPES = Object.freeze([
    IDENTITY_DOCUMENT_TYPES.GOVERNMENT_ID_FRONT,
    IDENTITY_DOCUMENT_TYPES.GOVERNMENT_ID_BACK,
    IDENTITY_DOCUMENT_TYPES.DRIVERS_LICENSE,
]);

export const PHOTO_MIME_TYPES = Object.freeze(["image/jpeg", "image/jpg", "image/png"]);
export const DOCUMENT_MIME_TYPES = Object.freeze(["application/pdf", ...PHOTO_MIME_TYPES]);

/**
 * documentType values that a profile-level verification flag actually applies
 * to. Mirrors `DOCUMENT_CATEGORIES.license`/`.insurance` in the backend's
 * `utils/constants.js` — kept narrow to just these two, since identity and
 * compliance documents have no matching verification flag on the profile.
 */
export const LICENSE_DOCUMENT_TYPES = Object.freeze(["license"]);
export const INSURANCE_DOCUMENT_TYPES = Object.freeze([
    "general_liability",
    "professional_liability",
    "auto_insurance",
]);

export const COMPLIANCE_DOCUMENT_TYPES = Object.freeze({
    W9: "w9",
    HIPAA_CERTIFICATE: "hipaa_certificate",
});

export const THERAPIST_DOCUMENT_TYPE_LABELS = Object.freeze({
    license: "Professional License Certificate",
    general_liability: "General Liability Insurance",
    professional_liability: "Professional Liability Insurance",
    auto_insurance: "Auto Insurance Certificate",
    [COMPLIANCE_DOCUMENT_TYPES.W9]: "W-9 Tax Form",
    [COMPLIANCE_DOCUMENT_TYPES.HIPAA_CERTIFICATE]: "HIPAA Training Certificate",
    [IDENTITY_DOCUMENT_TYPES.DRIVERS_LICENSE]: "Driver's License",
    [IDENTITY_DOCUMENT_TYPES.GOVERNMENT_ID_FRONT]: "Government ID — Front",
    [IDENTITY_DOCUMENT_TYPES.GOVERNMENT_ID_BACK]: "Government ID — Back",
    general: "General Document",
});

/** Misc profile uploads (not onboarding credential slots). */
export const PROFILE_GENERAL_DOCUMENT_TYPE = "general";
export const PROFILE_GENERAL_DOCUMENT_MAX = 10;

/** documentType values safe on public therapist profiles (no identity / W-9). */
export const THERAPIST_PUBLIC_DOCUMENT_TYPES = Object.freeze([
    "license",
    "general_liability",
    "professional_liability",
    "auto_insurance",
    COMPLIANCE_DOCUMENT_TYPES.HIPAA_CERTIFICATE,
]);

export const THERAPIST_DOCUMENT_SLOTS = Object.freeze([
    { key: "license", label: THERAPIST_DOCUMENT_TYPE_LABELS.license },
    { key: "general_liability", label: THERAPIST_DOCUMENT_TYPE_LABELS.general_liability },
    { key: "professional_liability", label: THERAPIST_DOCUMENT_TYPE_LABELS.professional_liability },
    { key: "auto_insurance", label: THERAPIST_DOCUMENT_TYPE_LABELS.auto_insurance },
    { key: "hipaa_certificate", label: THERAPIST_DOCUMENT_TYPE_LABELS.hipaa_certificate },
    { key: "w9", label: THERAPIST_DOCUMENT_TYPE_LABELS.w9 },
    { key: "drivers_license", label: THERAPIST_DOCUMENT_TYPE_LABELS.drivers_license },
    { key: "government_id_front", label: THERAPIST_DOCUMENT_TYPE_LABELS.government_id_front },
    { key: "government_id_back", label: THERAPIST_DOCUMENT_TYPE_LABELS.government_id_back },
]);

/**
 * Document slots shown on a customer's profile, in display order.
 *
 * The agency list carries five entries while the backend's
 * `DOCUMENT_CATEGORIES.agency` lists four — W-9 is filed under the separate
 * `compliance` category internally, but the rejected-customer screen already
 * surfaces it, so omitting it here would be a visible regression.
 */
export const AGENCY_DOCUMENT_SLOTS = Object.freeze([
    { key: "home_health_license", label: "State Home Health License", required: true },
    { key: "medicare_medicaid_cert", label: "Medicare / Medicaid Certification", required: false },
    { key: "general_liability", label: "General Liability Insurance", required: true },
    { key: "professional_liability", label: "Professional Liability Insurance", required: true },
    { key: "w9", label: "W-9 Tax Form", required: false },
]);

export const INDIVIDUAL_DOCUMENT_SLOTS = Object.freeze([
    { key: "therapy_order", label: "Therapy Order", required: true },
]);

export const STRIPE_BUSINESS_STRUCTURE = {
    INDIVIDUAL: "individual",
    SOLE_PROPRIETORSHIP: "sole_proprietorship",
    SINGLE_MEMBER_LLC: "single_member_llc",
    MULTI_MEMBER_LLC: "multi_member_llc",
    PRIVATE_CORPORATION: "private_corporation",
};

export const STRIPE_COMPANY_STRUCTURES = new Set([
    STRIPE_BUSINESS_STRUCTURE.SOLE_PROPRIETORSHIP,
    STRIPE_BUSINESS_STRUCTURE.SINGLE_MEMBER_LLC,
    STRIPE_BUSINESS_STRUCTURE.MULTI_MEMBER_LLC,
    STRIPE_BUSINESS_STRUCTURE.PRIVATE_CORPORATION,
]);

// TODO: [BUG] refunded_to_card is unreachable — no stripe.refunds.create() call exists in the
// backend and nothing ever writes this status. It survives only in the Prisma enum and dead read
// paths. Removing it needs a Postgres enum recreate migration; tracked separately, not Phase 1.
export const CUSTOMER_REFUND_STATUS = {
    PENDING_CONNECT: "pending_connect",
    TRANSFERRED: "transferred",
    REFUNDED_TO_CARD: "refunded_to_card",
    PAYOUT_FAILED: "payout_failed",
};

export const ANALYTICS_EVENTS = {
    PAYOUT_REPAIR_STARTED: "payout_account_repair_started",
    PAYOUT_REPAIR_COMPLETED: "payout_account_repair_completed",
};

export const REVIEW_CATEGORIES = [
    {
        field: "communicationRating",
        label: "Communication",
        description: "Clarity of instructions, responsiveness, and respectful communication",
    },
    {
        field: "documentationRating",
        label: "Timely Documentation",
        description: "Same-day or next-day notes, accurate and complete",
    },
    {
        field: "professionalismRating",
        label: "Professionalism",
        description: "Punctuality, conduct, and maintaining patient safety",
    },
];

// ─── EMR Visit Verification (mirrors backend VISIT_STATUS) ────────────────
export const VISIT_STATUS = Object.freeze({
    PENDING: "PENDING_AGENCY_VERIFICATION",
    NEEDS_CORRECTION: "NEEDS_CORRECTION",
    APPROVED: "APPROVED",
    AUTO_RELEASED: "AUTO_RELEASED",
    CANCELLED: "CANCELLED",
});

export const VISIT_EXTENSION_STATUS = Object.freeze({
    NONE: "NONE",
    PENDING: "PENDING",
    APPROVED: "APPROVED",
    DENIED: "DENIED",
});

export const VISIT_CORRECTION_REASONS = Object.freeze([
    { value: "WRONG_VISIT_DATE", label: "Visit date doesn't match EMR" },
    { value: "WRONG_VISIT_TYPE", label: "Wrong visit type" },
    { value: "MISSING_EMR_REFERENCE", label: "Missing EMR reference ID" },
    { value: "EMR_NOTE_NOT_FOUND", label: "EMR note not found" },
    { value: "DURATION_MISMATCH", label: "Duration doesn't match EMR" },
    { value: "INCOMPLETE_NOTES", label: "Visit document missing or incomplete" },
    { value: "OTHER", label: "Other" },
]);

export const VISIT_EXTENSION_DAYS = 3;
export const VISIT_MAX_EXTENSIONS = 2;
/** @deprecated Replaced by required visit document upload. */
export const VISIT_MIN_NOTES_LENGTH = 10;
export const VISIT_DOCUMENT_MAX_BYTES = 25 * 1024 * 1024;
