"use client";

import { MdVerified, MdScience, MdGroups, MdAttachMoney, MdBarChart, MdStar, MdEdit } from "react-icons/md";
import Button from "@/components/ui/Button";
import { formatShortDate } from "@/utils/dates";

/**
 * @param {string[]} items
 * @param {string} emptyText
 */
const BadgeList = ({ items, emptyText }) => {
    if (!items?.length) return <span className="text-sm text-text-muted">{emptyText}</span>;
    return (
        <div className="flex flex-wrap gap-2">
            {items.map((item) => (
                <span
                    key={item}
                    className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-semibold"
                >
                    {item}
                </span>
            ))}
        </div>
    );
};

/**
 * @param {string} label
 * @param {React.ReactNode} children
 */
const DetailRow = ({ label, children }) => (
    <div className="py-2">
        <p className="text-sm text-text-muted mb-1">{label}</p>
        <div className="text-base text-text-main font-medium">{children}</div>
    </div>
);

/**
 * @param {string} label
 * @param {React.ReactNode} icon
 * @param {React.ReactNode} children
 */
const SectionCard = ({ label, icon, action, children }) => (
    <div className="bg-card-light border border-border-light rounded-xl shadow-sm p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">{icon}</div>
                <h3 className="text-lg font-bold text-text-main">{label}</h3>
            </div>
            {action}
        </div>
        {children}
    </div>
);

/**
 * Displays all new Phase-5 profile fields: clinical skills, clinical background,
 * expanded rates, availability extras, and HIPAA compliance status.
 *
 * @param {Object} props
 * @param {Object} props.profile - Therapist profile.
 * @param {boolean} [props.isOnboardingComplete] - Whether onboarding has been submitted.
 * @param {() => void} [props.onEdit] - Opens the clinical profile editor. When omitted, no edit button is shown.
 */
export function ClinicalProfileSection({ profile, isOnboardingComplete, onEdit }) {
    const hasRates =
        profile?.evaluationRate != null || profile?.travelFee != null;

    const editButton = onEdit ? (
        <Button variant="outline" size="sm" onClick={onEdit} disabled={!isOnboardingComplete}>
            <MdEdit className="text-base" />
            Edit
        </Button>
    ) : null;

    return (
        <div className="space-y-6">
            <SectionCard
                label="Clinical Skills"
                icon={<MdScience className="text-primary text-xl" />}
                action={editButton}
            >
                <div className="space-y-4">
                    <DetailRow label="Specialties">
                        <BadgeList items={profile?.specialties} emptyText="Not specified" />
                    </DetailRow>
                    <DetailRow label="Languages Spoken">
                        <BadgeList items={profile?.languages} emptyText="Not specified" />
                    </DetailRow>
                    <DetailRow label="Certifications">
                        <BadgeList items={profile?.certifications} emptyText="None listed" />
                    </DetailRow>
                </div>
            </SectionCard>

            <SectionCard
                label="Clinical Background"
                icon={<MdGroups className="text-primary text-xl" />}
                action={editButton}
            >
                <div className="space-y-4">
                    <DetailRow label="Past Clinical Settings">
                        <BadgeList items={profile?.pastSettings} emptyText="Not specified" />
                    </DetailRow>
                    <DetailRow label="Patient Population Experience">
                        <BadgeList items={profile?.populationExperience} emptyText="Not specified" />
                    </DetailRow>
                </div>
            </SectionCard>

            {hasRates && (
                <SectionCard label="Additional Rates" icon={<MdAttachMoney className="text-primary text-xl" />}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
                        {profile?.evaluationRate != null && (
                            <DetailRow label="Evaluation Rate">
                                ${parseFloat(profile.evaluationRate).toFixed(2)}
                            </DetailRow>
                        )}
                        {profile?.travelFee != null && (
                            <DetailRow label="Travel Fee">
                                ${parseFloat(profile.travelFee).toFixed(2)}
                            </DetailRow>
                        )}
                    </div>
                </SectionCard>
            )}

            <SectionCard label="Compliance" icon={<MdVerified className="text-primary text-xl" />}>
                <DetailRow label="Account Status">
                    {profile?.approvalStatus === "approved" ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-600 font-semibold">
                            <MdVerified className="text-base" />
                            Verified
                            {profile.approvedAt && (
                                <span className="text-text-muted font-normal text-sm">
                                    — {formatShortDate(profile.approvedAt)}
                                </span>
                            )}
                        </span>
                    ) : (
                        <span className="text-text-muted">Pending verification</span>
                    )}
                </DetailRow>
                <DetailRow label="License Verification">
                    {profile?.licenseVerified ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-600 font-semibold">
                            <MdVerified className="text-base" />
                            Verified
                        </span>
                    ) : (
                        <span className="text-amber-600 font-medium">Pending Review</span>
                    )}
                </DetailRow>
                <DetailRow label="Insurance Verification">
                    {profile?.insuranceVerified ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-600 font-semibold">
                            <MdVerified className="text-base" />
                            Verified
                        </span>
                    ) : (
                        <span className="text-amber-600 font-medium">Pending Review</span>
                    )}
                </DetailRow>
            </SectionCard>

            <SectionCard label="Performance" icon={<MdBarChart className="text-primary text-xl" />}>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6">
                    <DetailRow label="Completed Visits">
                        {profile?.stats?.completedVisits ?? 0}
                    </DetailRow>
                    <DetailRow label="Member Since">
                        {formatShortDate(profile?.stats?.memberSince)}
                    </DetailRow>
                    {profile?.stats?.reviewCount > 0 && (
                        <DetailRow label="Average Rating">
                            <span className="inline-flex items-center gap-1">
                                <MdStar className="text-yellow-400 text-base" />
                                {profile.stats.averageRating} / 5
                                <span className="text-text-muted text-sm font-normal">
                                    ({profile.stats.reviewCount} {profile.stats.reviewCount === 1 ? "review" : "reviews"})
                                </span>
                            </span>
                        </DetailRow>
                    )}
                </div>
            </SectionCard>
        </div>
    );
}
